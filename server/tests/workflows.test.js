import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Task from '../models/Task.js';
import { createApp } from '../app.js';
import { signToken } from '../utils/token.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_taskflow_verification_12345';

const app = createApp();

function createInMemoryWorkflowSuite() {
  const userIdA = new mongoose.Types.ObjectId();
  const userIdB = new mongoose.Types.ObjectId();
  const taskId1 = new mongoose.Types.ObjectId();
  const taskId2 = new mongoose.Types.ObjectId();

  const users = new Map();
  const tasks = new Map();

  let originalReadyStateDescriptor;

  test.before(async () => {
    const hashA = await User.hashPassword('Password@123');
    const hashB = await User.hashPassword('OtherPass@123');

    const makeUserDoc = (id, name, email, passwordHash) => ({
      _id: id,
      name,
      email,
      passwordHash,
      createdAt: new Date('2026-12-01T10:00:00Z'),
      comparePassword: function comparePassword(plain) {
        return User.schema.methods.comparePassword.call({ passwordHash: this.passwordHash }, plain);
      },
      toJSON: function toJSON() {
        return { _id: this._id, name: this.name, email: this.email, createdAt: '2026-12-01T10:00:00.000Z' };
      },
      save: async function save() {
        users.set(this.email, this);
        return this;
      },
    });

    const userA = makeUserDoc(userIdA, 'Alex Morgan', 'alex@example.com', hashA);
    const userB = makeUserDoc(userIdB, 'Jordan Lee', 'jordan@example.com', hashB);
    users.set(userA.email, userA);
    users.set(userB.email, userB);

    const makeTaskDoc = (doc) => ({
      ...doc,
      save: async function save() {
        if (this.status === 'Completed' && !this.completedAt) {
          this.completedAt = new Date();
        } else if (this.status !== 'Completed') {
          this.completedAt = null;
        }
        this.updatedAt = new Date();
        tasks.set(this._id.toString(), this);
        return this;
      },
      deleteOne: async function deleteOne() {
        tasks.delete(this._id.toString());
      },
      toJSON: function toJSON() {
        return { ...this, save: undefined, deleteOne: undefined, toJSON: undefined };
      },
    });

    tasks.set(
      taskId1.toString(),
      makeTaskDoc({
        _id: taskId1,
        user: userIdA,
        title: 'Build Express API',
        description: 'Implement auth and task endpoints [v1]',
        category: 'Development',
        priority: 'High',
        status: 'In Progress',
        dueDate: new Date('2026-12-10T00:00:00Z'),
        completedAt: null,
        createdAt: new Date('2026-12-05T10:00:00Z'),
        updatedAt: new Date('2026-12-05T10:00:00Z'),
      })
    );

    tasks.set(
      taskId2.toString(),
      makeTaskDoc({
        _id: taskId2,
        user: userIdB,
        title: 'Private Task B',
        description: 'Owned by Jordan only',
        category: 'Personal',
        priority: 'Low',
        status: 'Pending',
        dueDate: new Date('2026-12-30T00:00:00Z'),
        completedAt: null,
        createdAt: new Date('2026-12-06T10:00:00Z'),
        updatedAt: new Date('2026-12-06T10:00:00Z'),
      })
    );

    originalReadyStateDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => 1,
    });

    mock.method(User, 'findOne', (query) => {
      const found = users.get(query.email) || null;
      return {
        select: async () => found,
        then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
      };
    });

    mock.method(User, 'findById', (id) => {
      const found = [...users.values()].find((u) => u._id.toString() === id.toString()) || null;
      return {
        select: async () => found,
        then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
      };
    });

    mock.method(User, 'create', async ({ name, email, passwordHash }) => {
      const id = new mongoose.Types.ObjectId();
      const created = makeUserDoc(id, name, email, passwordHash);
      users.set(email, created);
      return created;
    });

    mock.method(Task, 'create', async (payload) => {
      const id = new mongoose.Types.ObjectId();
      const now = new Date();
      const created = makeTaskDoc({
        _id: id,
        description: '',
        category: 'General',
        priority: 'Medium',
        status: 'Pending',
        dueDate: null,
        ...payload,
        completedAt: payload.status === 'Completed' ? now : null,
        createdAt: now,
        updatedAt: now,
      });
      tasks.set(id.toString(), created);
      return created;
    });

    mock.method(Task, 'findById', async (id) => tasks.get(id.toString()) || null);

    mock.method(Task, 'find', (filter = {}) => {
      const matched = [...tasks.values()].filter((t) => {
        if (filter.user && t.user.toString() !== filter.user.toString()) return false;
        if (filter.priority && t.priority !== filter.priority) return false;
        if (filter.category && t.category !== filter.category) return false;
        if (filter.status) {
          if (typeof filter.status === 'string' && t.status !== filter.status) return false;
          if (filter.status.$ne && t.status === filter.status.$ne) return false;
        }
        if (filter.dueDate && filter.dueDate.$lt) {
          if (!t.dueDate || new Date(t.dueDate) >= filter.dueDate.$lt) return false;
        }
        if (filter.$or) {
          const hit = filter.$or.some((cond) => {
            const [k, rx] = Object.entries(cond)[0];
            return rx.test(t[k] || '');
          });
          if (!hit) return false;
        }
        return true;
      });

      const chain = {
        sort: () => chain,
        select: () => chain,
        lean: async () => matched.map((m) => m.toJSON()),
      };
      return chain;
    });
  });

  test.after(() => {
    mock.restoreAll();
    if (originalReadyStateDescriptor) {
      Object.defineProperty(mongoose.connection, 'readyState', originalReadyStateDescriptor);
    } else {
      delete mongoose.connection.readyState;
    }
  });

  test('Auth workflow: register, mixed-case duplicate rejection, login, and profile password change', async () => {
    const badReg = await request(app).post('/api/auth/register').send({
      name: 'X',
      email: 'bad-email',
      password: '123',
    });
    assert.equal(badReg.status, 400);
    assert.equal(users.has('bad-email'), false);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Sam Rivera',
      email: 'Sam@Example.COM',
      password: 'Password@123',
    });
    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token);
    assert.equal(regRes.body.user.email, 'sam@example.com');
    assert.equal(regRes.body.user.passwordHash, undefined);

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Sam Duplicate',
      email: 'SAM@example.com',
      password: 'Password@123',
    });
    assert.equal(dupRes.status, 409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'sam@example.com',
      password: 'WrongPassword',
    });
    assert.equal(badLogin.status, 401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'sam@example.com',
      password: 'Password@123',
    });
    assert.equal(loginRes.status, 200);
    const token = loginRes.body.token;

    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.passwordHash, undefined);

    // Profile password change edge cases
    const missingCurr = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ newPassword: 'NewPassword@456' });
    assert.equal(missingCurr.status, 400);

    const wrongCurr = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'WrongPassword', newPassword: 'NewPassword@456' });
    assert.equal(wrongCurr.status, 401);

    const validChange = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Sam Updated',
        currentPassword: 'Password@123',
        newPassword: 'NewPassword@456',
      });
    assert.equal(validChange.status, 200);
    assert.equal(validChange.body.user.name, 'Sam Updated');
    assert.equal(validChange.body.user.passwordHash, undefined);

    const oldPassLogin = await request(app).post('/api/auth/login').send({
      email: 'sam@example.com',
      password: 'Password@123',
    });
    assert.equal(oldPassLogin.status, 401);

    const newPassLogin = await request(app).post('/api/auth/login').send({
      email: 'sam@example.com',
      password: 'NewPassword@456',
    });
    assert.equal(newPassLogin.status, 200);
  });

  test('Security workflow: expired/deleted-user JWT, malformed auth headers, and cross-user isolation', async () => {
    const noAuth = await request(app).get('/api/tasks');
    assert.equal(noAuth.status, 401);

    const nonBearer = await request(app).get('/api/tasks').set('Authorization', 'Basic abc123');
    assert.equal(nonBearer.status, 401);

    const expiredToken = jwt.sign({ id: userIdA.toString() }, process.env.JWT_SECRET, { expiresIn: '-1s' });
    const expiredRes = await request(app).get('/api/tasks').set('Authorization', `Bearer ${expiredToken}`);
    assert.equal(expiredRes.status, 401);
    assert.equal(expiredRes.body.error.code, 'TOKEN_EXPIRED');

    const deletedUserToken = signToken(new mongoose.Types.ObjectId().toString());
    const deletedUserRes = await request(app).get('/api/tasks').set('Authorization', `Bearer ${deletedUserToken}`);
    assert.equal(deletedUserRes.status, 401);

    const tokenA = signToken(userIdA.toString());

    const invalidId = await request(app)
      .get('/api/tasks/not-a-valid-objectid')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(invalidId.status, 400);

    const forbiddenRead = await request(app).get(`/api/tasks/${taskId2}`).set('Authorization', `Bearer ${tokenA}`);
    assert.equal(forbiddenRead.status, 403);

    const forbiddenUpdate = await request(app)
      .put(`/api/tasks/${taskId2}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Completed' });
    assert.equal(forbiddenUpdate.status, 403);

    const forbiddenDelete = await request(app).delete(`/api/tasks/${taskId2}`).set('Authorization', `Bearer ${tokenA}`);
    assert.equal(forbiddenDelete.status, 403);
  });

  test('Task CRUD, filters, completedAt transitions, and edge-case error handling', async () => {
    const tokenA = signToken(userIdA.toString());

    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Write Postman verification docs',
        description: 'Document API workflows',
        category: 'Documentation',
        priority: 'Medium',
        status: 'Pending',
        dueDate: '2026-12-28',
      });
    assert.equal(createRes.status, 201);
    const createdId = createRes.body.task._id;

    // Search with regex metacharacters + category + overdue + invalid filter
    const regexSearch = await request(app)
      .get('/api/tasks?search=' + encodeURIComponent('[v1]'))
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(regexSearch.status, 200);
    assert.equal(regexSearch.body.tasks.length, 1);

    const overdueRes = await request(app)
      .get('/api/tasks?overdue=true&sortBy=priority&order=asc')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(overdueRes.status, 200);
    assert.equal(overdueRes.body.tasks.length, 1);
    assert.equal(overdueRes.body.stats.total, 2);

    const invalidFilter = await request(app)
      .get('/api/tasks?priority=Critical')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(invalidFilter.status, 400);

    // Update validation edge cases
    const emptyUpdate = await request(app)
      .put(`/api/tasks/${createdId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({});
    assert.equal(emptyUpdate.status, 400);

    const emptyCategoryUpdate = await request(app)
      .put(`/api/tasks/${createdId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ category: '' });
    assert.equal(emptyCategoryUpdate.status, 400);

    // completedAt transitions: Pending -> Completed -> Completed (preserved) -> Pending (cleared)
    const complete1 = await request(app)
      .put(`/api/tasks/${createdId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Completed' });
    assert.equal(complete1.status, 200);
    const firstCompletedAt = complete1.body.task.completedAt;
    assert.ok(firstCompletedAt);

    const complete2 = await request(app)
      .put(`/api/tasks/${createdId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Completed', title: 'Updated Title Only' });
    assert.equal(complete2.status, 200);
    assert.equal(complete2.body.task.completedAt, firstCompletedAt);

    const reopen = await request(app)
      .put(`/api/tasks/${createdId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Pending' });
    assert.equal(reopen.status, 200);
    assert.equal(reopen.body.task.completedAt, null);

    // Delete & double-delete 404
    const del1 = await request(app).delete(`/api/tasks/${createdId}`).set('Authorization', `Bearer ${tokenA}`);
    assert.equal(del1.status, 200);

    const del2 = await request(app).delete(`/api/tasks/${createdId}`).set('Authorization', `Bearer ${tokenA}`);
    assert.equal(del2.status, 404);
  });
}

createInMemoryWorkflowSuite();
