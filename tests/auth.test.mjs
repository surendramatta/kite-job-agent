import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { hashPassword, verifyPassword, createSessionToken, verifySessionToken } from '../src/lib/auth.ts';

process.env.KITE_SESSION_SECRET = 'test-only-not-a-production-secret-123456';
test('passwords use salted hashes and reject incorrect passwords', () => {
  const stored = hashPassword('test-password');
  assert.notEqual(stored, hashPassword('test-password'));
  assert.equal(verifyPassword('test-password', stored), true);
  assert.equal(verifyPassword('incorrect', stored), false);
});
test('signed sessions validate; forged and malformed cookies do not', () => {
  const token = createSessionToken();
  assert.equal(verifySessionToken(token), true);
  for (const bad of ['', 'anything', token + '.extra', '9999999999.' + '0'.repeat(64)]) {
    assert.equal(verifySessionToken(bad), false);
  }
});
test('expired signed sessions are rejected', () => {
  const expired = Math.floor(Date.now() / 1000) - 1;
  const signature = createHmac('sha256', process.env.KITE_SESSION_SECRET).update(`kite:${expired}`).digest('hex');
  assert.equal(verifySessionToken(`${expired}.${signature}`), false);
});
test('missing signing configuration fails closed', () => {
  const token = createSessionToken();
  const secret = process.env.KITE_SESSION_SECRET;
  delete process.env.KITE_SESSION_SECRET;
  try { assert.throws(() => verifySessionToken(token)); }
  finally { process.env.KITE_SESSION_SECRET = secret; }
});
