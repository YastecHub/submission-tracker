const { test } = require('node:test');
const assert = require('node:assert/strict');
const { categoryNames, groupByCategory, moneySources } = require('./load-ts.cjs')('src/features/ledger/model/categories.ts');

const category = (name, balance) => ({ name, moneyIn: '0', moneyOut: '0', balance: String(balance) });
const list = [category('Dues', 7500), category('Picnic', 0), category('Printing', -500), category('Uncategorised', 100)];

test('money can only be taken from categories that have some', () => {
  assert.deepEqual(moneySources(list, null), [{ name: 'Dues', available: 7500 }]);
});

test('editing money out counts its own amount and keeps its category in the list', () => {
  const editing = (name, amount) => ({ type: 'debit', category: name, amount: String(amount) });
  assert.deepEqual(moneySources(list, editing('picnic', 3000)), [{ name: 'Dues', available: 7500 }, { name: 'Picnic', available: 3000 }]);
  assert.deepEqual(moneySources(list, editing('Printing', 500)).map((item) => item.name), ['Dues', 'Printing']);
  assert.deepEqual(moneySources(list, { type: 'credit', category: 'Dues', amount: '10' }), [{ name: 'Dues', available: 7500 }]);
});

test('suggested names start with the ones in use, without repeats', () => {
  const names = categoryNames([category('dues', 1), category('Uncategorised', 1)]);
  assert.equal(names[0], 'dues');
  assert.ok(!names.includes('Dues') && !names.includes('Uncategorised'));
});

test('payments are grouped under their category', () => {
  const groups = groupByCategory([{ id: 1, category: 'Picnic' }, { id: 2, category: 'Dues' }, { id: 3, category: 'Picnic' }]);
  assert.deepEqual(groups.map((group) => [group.category, group.payments.length]), [['Dues', 1], ['Picnic', 2]]);
});
