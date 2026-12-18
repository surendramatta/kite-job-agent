import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFailureThrottle, clientKey } from '../src/lib/login-throttle.ts';

test('locks an address after the failure budget is spent', () => {
  const t = createFailureThrottle(3, 60_000, () => 0);
  t.recordFailure('1.2.3.4');
  t.recordFailure('1.2.3.4');
  assert.equal(t.isLocked('1.2.3.4'), false);
  t.recordFailure('1.2.3.4');
  assert.equal(t.isLocked('1.2.3.4'), true);
  assert.equal(t.isLocked('5.6.7.8'), false, 'other addresses are unaffected');
});

test('lock lifts when the window passes', () => {
  let now = 0;
  const t = createFailureThrottle(1, 60_000, () => now);
  t.recordFailure('a');
  assert.equal(t.isLocked('a'), true);
  now = 60_000;
  assert.equal(t.isLocked('a'), false);
});

test('a successful sign-in clears recorded failures', () => {
  const t = createFailureThrottle(2, 60_000, () => 0);
  t.recordFailure('a');
  t.reset('a');
  t.recordFailure('a');
  assert.equal(t.isLocked('a'), false);
});

test('uses the first forwarded hop, then real ip, then a shared fallback', () => {
  assert.equal(clientKey(new Headers({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' })), '203.0.113.9');
  assert.equal(clientKey(new Headers({ 'x-real-ip': '198.51.100.4' })), '198.51.100.4');
  assert.equal(clientKey(new Headers()), 'unknown');
});
