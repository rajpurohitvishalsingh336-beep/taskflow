import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import {
  escapeRegex,
  isValidObjectId,
  validateLoginInput,
  validateProfileUpdateInput,
  validateRegisterInput,
  validateTaskInput,
} from '../utils/validators.js';
import { signToken, verifyToken } from '../utils/token.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_taskflow_verification_12345';

const app = createApp();

test('Validators: validateRegisterInput rejects invalid fields, non-objects, and bad emails', () => {
  assert.equal(validateRegisterInput(null).errors.length, 1);
  assert.equal(validateRegisterInput(['array']).errors.length, 1);

  const bad = validateRegisterInput({ name: '   ', email: 'a..b@example.com', password: '123' });
  assert.equal(bad.errors.length, 3);

  const good = validateRegisterInput({
    name: '  Alex Morgan  ',
    email: '  ALEX@Example.COM ',
    password: 'password123',
  });
  assert.equal(good.errors.length, 0);
  assert.deepEqual(good.data, {
    name: 'Alex Morgan',
    email: 'alex@example.com',
    password: 'password123',
  });
});

test('Validators: validateLoginInput and validateProfileUpdateInput enforce strict rules', () => {
  assert.equal(validateLoginInput(null).errors.length, 1);
  const bad = validateLoginInput({ email: 'bad', password: '' });
  assert.equal(bad.errors.length, 2);

  const good = validateLoginInput({ email: 'User@Test.com', password: 'secret' });
  assert.equal(good.errors.length, 0);
  assert.equal(good.data.email, 'user@test.com');

  const badProfile = validateProfileUpdateInput({ name: 'X', newPassword: '123' });
  assert.equal(badProfile.errors.length, 3);
});

test('Validators: validateTaskInput checks unknown fields, strict ISO dates, and partial category', () => {
  assert.equal(validateTaskInput(null).errors.length, 1);

  const bad = validateTaskInput({
    title: 'X',
    priority: 'Urgent',
    status: 'Unknown',
    dueDate: '2026-02-30',
    extraBogus: true,
  });
  assert.equal(bad.errors.length, 5);

  const badPartialCat = validateTaskInput({ category: '   ' }, { partial: true });
  assert.equal(badPartialCat.errors.length, 1);
  assert.equal(badPartialCat.errors[0].field, 'category');

  const validCreate = validateTaskInput({
    title: '  Write tests  ',
    category: '',
    dueDate: '2026-12-25',
  });
  assert.equal(validCreate.errors.length, 0);
  assert.equal(validCreate.data.title, 'Write tests');
  assert.equal(validCreate.data.category, 'General');
  assert.equal(validCreate.data.priority, 'Medium');
  assert.equal(validCreate.data.status, 'Pending');
  assert.ok(validCreate.data.dueDate instanceof Date);
});

test('Mongoose Models: schema validation and passwordHash stripping work without DB', () => {
  const userDoc = new User({
    name: 'Alex Morgan',
    email: 'alex@example.com',
    passwordHash: '$2a$12$fakehash',
  });
  assert.equal(userDoc.validateSync(), undefined);
  assert.equal(userDoc.toJSON().passwordHash, undefined);

  const invalidTask = new Task({
    user: new mongoose.Types.ObjectId(),
    title: 'Test',
    dueDate: new Date('invalid-date'),
  });
  const validationErr = invalidTask.validateSync();
  assert.ok(validationErr?.errors?.dueDate);
});

test('Utils: isValidObjectId enforces 24-hex strings, escapeRegex, and JWT sign/verify', () => {
  assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(isValidObjectId('12charstring'), false);
  assert.equal(isValidObjectId('not-an-id'), false);
  assert.equal(escapeRegex('fix [bug].*'), 'fix \\[bug\\]\\.\\*');

  const token = signToken('507f1f77bcf86cd799439011');
  const decoded = verifyToken(token);
  assert.equal(decoded.id, '507f1f77bcf86cd799439011');
});

test('API Error Handling: deterministic 503 DB_UNAVAILABLE when MongoDB is disconnected', async () => {
  const origDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
  Object.defineProperty(mongoose.connection, 'readyState', {
    configurable: true,
    get: () => 0,
  });

  try {
    const healthRes = await request(app).get('/api/health');
    assert.equal(healthRes.status, 503);
    assert.equal(healthRes.body.database, 'disconnected');

    const tasksRes = await request(app).get('/api/tasks');
    assert.equal(tasksRes.status, 503);
    assert.equal(tasksRes.body.success, false);
    assert.equal(tasksRes.body.error.code, 'DB_UNAVAILABLE');
  } finally {
    if (origDesc) {
      Object.defineProperty(mongoose.connection, 'readyState', origDesc);
    } else {
      delete mongoose.connection.readyState;
    }
  }
});

test('API Error Handling: malformed JSON (400), oversized payload (413), and clean 404 without query echo', async () => {
  const malformedRes = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{"email": "broken');
  assert.equal(malformedRes.status, 400);
  assert.equal(malformedRes.body.error.code, 'INVALID_JSON');

  const bigPayload = JSON.stringify({ title: 'a'.repeat(1100000) });
  const largeRes = await request(app)
    .post('/api/tasks')
    .set('Content-Type', 'application/json')
    .send(bigPayload);
  assert.equal(largeRes.status, 413);
  assert.equal(largeRes.body.error.code, 'PAYLOAD_TOO_LARGE');

  const notFoundRes = await request(app).get('/api/does-not-exist?token=secret123');
  assert.equal(notFoundRes.status, 404);
  assert.equal(notFoundRes.body.error.code, 'NOT_FOUND');
  assert.equal(notFoundRes.body.error.message.includes('secret123'), false);
});
