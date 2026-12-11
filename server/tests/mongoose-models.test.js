import test from 'node:test';
import assert from 'node:assert/strict';
import { Document, User } from '../src/models/mongoose.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { logger } from '../src/utils/logger.js';

test('user schema normalizes email and exposes a safe profile virtual', async () => {
  const user = new User({
    _id: 'user-1',
    name: ' Ada ',
    email: ' ADA@EXAMPLE.COM ',
    passwordHash: 'hashed-password',
    role: 'member',
  });

  await user.validate();

  assert.equal(user.email, 'ada@example.com');
  assert.equal(user.displayName, 'Ada (member)');
  assert.deepEqual(user.publicProfile(), {
    id: 'user-1',
    name: 'Ada',
    email: 'ada@example.com',
    role: 'member',
    avatarColor: '#4f46e5',
  });
  assert.equal(user.publicProfile().passwordHash, undefined);
});

test('document schema validates references and resolves user roles', async () => {
  const document = new Document({
    _id: 'doc-1',
    workspaceId: 'workspace-1',
    ownerId: 'owner-1',
    title: 'Design',
    permissions: [{ userId: 'editor-1', role: 'editor' }],
  });

  await document.validate();

  assert.equal(document.roleFor('owner-1'), 'owner');
  assert.equal(document.roleFor('editor-1'), 'editor');
  assert.equal(document.roleFor('stranger'), 'viewer');
  assert.ok(Document.schema.indexes().some(([index]) => index.workspaceId && index.updatedAt));
  assert.deepEqual(Document.workspaceSummary('workspace-1').pipeline()[0], {
    $match: { workspaceId: 'workspace-1' },
  });
});

test('document schema rejects invalid roles and missing required references', async () => {
  const document = new Document({
    _id: 'doc-2',
    title: 'Invalid',
    permissions: [{ userId: 'user-2', role: 'administrator' }],
  });

  await assert.rejects(document.validate(), (error) => {
    assert.ok(error.errors.workspaceId);
    assert.ok(error.errors.ownerId);
    assert.ok(error.errors['permissions.0.role']);
    return true;
  });
});

test('Express error handler maps Mongoose validation and duplicate-key failures', () => {
  const originalError = logger.error;
  logger.error = () => {};
  const request = { originalUrl: '/api/documents', method: 'POST' };
  const createResponse = () => ({
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  });

  try {
    const validationResponse = createResponse();
    errorHandler({ name: 'ValidationError', message: 'Title is required' }, request, validationResponse, () => {});
    assert.equal(validationResponse.statusCode, 400);
    assert.equal(validationResponse.body.error, 'ValidationError');

    const duplicateResponse = createResponse();
    errorHandler({ code: 11000, message: 'duplicate key' }, request, duplicateResponse, () => {});
    assert.equal(duplicateResponse.statusCode, 409);
    assert.equal(duplicateResponse.body.error, 'DuplicateRecord');
  } finally {
    logger.error = originalError;
  }
});
