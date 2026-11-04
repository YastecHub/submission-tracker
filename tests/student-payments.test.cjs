const { test } = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('./load-ts.cjs');

const { dueLabel, naira, groupStudentPayments } = loadTs('src/features/payments/model/studentPayments.ts');
const now = new Date('2026-11-04T12:00:00Z');
const at = (hours) => new Date(now.getTime() + hours * 3_600_000).toISOString();

test('deadline reads like a person would say it', () => {
  assert.equal(dueLabel(at(-1), now), 'Closed');
  assert.equal(dueLabel(at(0.5), now), 'Closes within the hour');
  assert.equal(dueLabel(at(5), now), 'Closes in 5 hours');
  assert.equal(dueLabel(at(30), now), '1 day left');
  assert.equal(dueLabel(at(24 * 4), now), '4 days left');
  assert.match(dueLabel(at(24 * 20), now), /^Due \d+ \w+$/);
});

test('amounts show as naira', () => {
  assert.equal(naira('2000.00'), '₦2,000');
  assert.equal(naira('15500.5'), '₦15,500.5');
});

test('to pay = open and not sent; sent = anything with a receipt', () => {
  const p = (id, isOpen, status) => ({ id, isOpen, status });
  const { toPay, sent } = groupStudentPayments([p('a', true, 'to_pay'), p('b', true, 'pending'), p('c', false, 'confirmed'), p('d', false, 'to_pay')]);
  assert.deepEqual(toPay.map((x) => x.id), ['a']);
  assert.deepEqual(sent.map((x) => x.id), ['b', 'c']);
});
