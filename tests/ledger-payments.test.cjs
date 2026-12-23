const { test } = require('node:test');
const assert = require('node:assert/strict');
const { moneyDestinations, moneySources, paymentOf } = require('./load-ts.cjs')('src/features/ledger/model/payments.ts');

const payment = (id, balance) => ({ id, title: id.toUpperCase(), moneyIn: '0', moneyOut: '0', balance: String(balance), entries: 0 });
const list = [payment('pch', 7500), payment('picnic', 0), payment('other', -500)];

test('money can only be taken from payments that have some left', () => {
  assert.deepEqual(moneySources(list, null), [{ id: 'pch', title: 'PCH', available: 7500 }]);
});

test('editing money out counts its own amount and keeps its payment in the list', () => {
  const editing = (paymentEventId, amount) => ({ type: 'debit', paymentEventId, amount: String(amount) });
  assert.deepEqual(moneySources(list, editing('picnic', 3000)).map((item) => [item.id, item.available]), [['pch', 7500], ['picnic', 3000]]);
  assert.deepEqual(moneySources(list, editing(null, 500)).map((item) => [item.id, item.available]), [['pch', 7500], ['other', 0]]);
  assert.equal(moneySources(list, { type: 'credit', paymentEventId: 'pch', amount: '10' })[0].available, 7500);
});

test('money in can go to any payment, or to other money (listed once)', () => {
  assert.deepEqual(moneyDestinations(list).map((item) => item.id), ['pch', 'picnic', 'other']);
  assert.equal(paymentOf({ paymentEventId: null }), 'other');
});
