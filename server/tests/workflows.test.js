import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Task from '../models/Task.js';
import { createApp } from '../app.js';
import { signToken } from '../utils/token.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_taskflow_verification_12345';

const app = createApp();

// Helper in-memory store for deterministic controller + middleware + route verification when mongod is offline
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
      comparePassword: (plain) => User.schema.methods.comparePassword.call({ passwordHash }, plain),
      toJSON: () => ({ _id: id, name, email, createdAt: '2026-12-01T10:00:00.000Z' }),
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
        description: 'Implement auth and task endpoints',
        category: 'Development',
        priority: 'High',
        status: 'In Progress',
        dueDate: new Date('2026-12-10T00:00:00Z'), // overdue relative to 2026-12-19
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

  test('Auth workflow: register new user, reject duplicate email, login, and fetch /me', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Sam Rivera',
      email: 'sam@example.com',
      password: 'Password@123',
    });
    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token);
    assert.equal(regRes.body.user.email, 'sam@example.com');
    assert.equal(regRes.body.user.passwordHash, undefined);

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Sam Duplicate',
      email: 'sam@example.com',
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
    assert.ok(loginRes.body.token);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'sam@example.com');
  });

  test('Security workflow: reject missing, malformed, and cross-user task access', async () => {
    const noAuth = await request(app).get('/api/tasks');
    assert.equal(noAuth.status, 401);

    const badToken = await request(app)
      .get('/api/tasks')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(badToken.status, 401);

    const tokenA = signToken(userIdA.toString());

    const invalidId = await request(app)
      .get('/api/tasks/not-a-valid-objectid')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(invalidId.status, 400);

    // User A tries to read User B's task -> 403 Forbidden
    const forbiddenRead = await request(app)
      .get(`/api/tasks/${taskId2}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(forbiddenRead.status, 403);

    // User A tries to update User B's task -> 403 Forbidden
    const forbiddenUpdate = await request(app)
      .put(`/api/tasks/${taskId2}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Completed' });
    assert.equal(forbiddenUpdate.status, 403);

    // User A tries to delete User B's task -> 403 Forbidden
    const forbiddenDelete = await request(app)
      .delete(`/api/tasks/${taskId2}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(forbiddenDelete.status, 403);
  });

  test('Task CRUD, search/filter, and dashboard stats workflow', async () => {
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

    const listRes = await request(app)
      .get('/api/tasks?search=Postman')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.tasks.length, 1);
    assert.equal(listRes.body.tasks[0].title, 'Write Postman verification docs');
    assert.equal(listRes.body.stats.total, 2);
    assert.equal(listRes.body.stats.overdue, 1);

    const updateRes = await request(app)
      .put(`/api/tasks/${createdId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Completed', priority: 'Low' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.task.status, 'Completed');
    assert.ok(updateRes.body.task.completedAt);

    const delRes = await request(app)
      .delete(`/api/tasks/${createdId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delRes.status, 200);

    const afterDel = await request(app)
      .get(`/api/tasks/${createdId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(afterDel.status, 404);
  });
}

createInMemoryWorkflowSuite();
