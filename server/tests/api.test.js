import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import {
  escapeRegex,
  isValidObjectId,
  validateLoginInput,
  validateRegisterInput,
  validateTaskInput,
} from '../utils/validators.js';
import { signToken, verifyToken } from '../utils/token.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_taskflow_verification_12345';

const app = createApp();

test('Validators: validateRegisterInput rejects invalid fields and normalizes valid input', () => {
  const bad = validateRegisterInput({ name: 'A', email: 'not-an-email', password: '123' });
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

test('Validators: validateLoginInput enforces email and password', () => {
  const bad = validateLoginInput({ email: 'bad', password: '' });
  assert.equal(bad.errors.length, 2);

  const good = validateLoginInput({ email: 'User@Test.com', password: 'secret' });
  assert.equal(good.errors.length, 0);
  assert.equal(good.data.email, 'user@test.com');
});

test('Validators: validateTaskInput validates create and partial update payloads', () => {
  const bad = validateTaskInput({ title: 'X', priority: 'Urgent', status: 'Unknown', dueDate: 'invalid' });
  assert.equal(bad.errors.length, 4);

  const validCreate = validateTaskInput({ title: '  Write tests  ', category: '' });
  assert.equal(validCreate.errors.length, 0);
  assert.equal(validCreate.data.title, 'Write tests');
  assert.equal(validCreate.data.category, 'General');
  assert.equal(validCreate.data.priority, 'Medium');
  assert.equal(validCreate.data.status, 'Pending');

  const validPartial = validateTaskInput({ status: 'Completed' }, { partial: true });
  assert.equal(validPartial.errors.length, 0);
  assert.deepEqual(validPartial.data, { status: 'Completed' });
});

test('Utils: isValidObjectId, escapeRegex, and JWT sign/verify', () => {
  assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(isValidObjectId('not-an-id'), false);
  assert.equal(escapeRegex('fix [bug].*'), 'fix \\[bug\\]\\.\\*');

  const token = signToken('507f1f77bcf86cd799439011');
  const decoded = verifyToken(token);
  assert.equal(decoded.id, '507f1f77bcf86cd799439011');
});

test('API Error Handling: /api/health and DB unavailable 503 behavior when MongoDB is disconnected', async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const healthRes = await request(app).get('/api/health');
  assert.equal(healthRes.status, 503);
  assert.equal(healthRes.body.database, 'disconnected');

  const tasksRes = await request(app).get('/api/tasks');
  assert.equal(tasksRes.status, 503);
  assert.equal(tasksRes.body.success, false);
  assert.equal(tasksRes.body.error.code, 'DB_UNAVAILABLE');

  const authRes = await request(app).post('/api/auth/login').send({
    email: 'alex@example.com',
    password: 'password123',
  });
  assert.equal(authRes.status, 503);
  assert.equal(authRes.body.error.code, 'DB_UNAVAILABLE');
});

test('API 404 Handling: unknown routes return structured JSON 404', async () => {
  const res = await request(app).get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});
