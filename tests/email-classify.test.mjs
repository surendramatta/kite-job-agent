import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify } from '../src/lib/email-classify.ts';

test('recognises rejections and moves the application to rejected', () => {
  const r = classify('Your application to Acme', 'Unfortunately we have decided to pursue other candidates.');
  assert.deepEqual(r, { category: 'rejection', status: 'rejected' });
});

test('recognises offers before generic interview language', () => {
  const r = classify('Offer', 'We are pleased to offer you the role. Let us schedule a call to discuss.');
  assert.deepEqual(r, { category: 'offer', status: 'offer' });
});

test('recognises interview requests', () => {
  const r = classify('Next steps', 'Are you available for a phone screen next week?');
  assert.deepEqual(r, { category: 'interview', status: 'interviewing' });
});

test('recognises assessments as needing the candidate', () => {
  const r = classify('Coding challenge', 'Please complete this take-home exercise within 5 days.');
  assert.deepEqual(r, { category: 'assessment', status: 'needs_you' });
});

test('recognises application receipts without changing status', () => {
  const r = classify('Thanks for applying', 'Thank you for applying to Acme Corp.');
  assert.deepEqual(r, { category: 'applied', status: null });
});

test('leaves unrelated mail unclassified', () => {
  assert.deepEqual(classify('Your order shipped', 'Track your package below.'), { category: '', status: null });
});
