const { test } = require('node:test');
const assert = require('node:assert/strict');
const { audienceLabel, bySection, fitsAudience, formatWhen, joinNames, matchesName, progress } = require('./load-ts.cjs')('src/features/awards/model/awards.ts');

test('names are found by any part, in any order', () => {
  assert.ok(matchesName('Obinna Michael Agu', 'agu obin'));
  assert.ok(matchesName('Obinna Michael Agu', ''));
  assert.ok(!matchesName('Obinna Michael Agu', 'agu ada'));
});

test('progress counts nominations, then only categories with finalists while voting', () => {
  const category = (extra) => ({ nominee: null, finalists: [], myVote: null, ...extra });
  assert.deepEqual(progress({ stage: 'nominations', categories: [category({ nominee: { id: 'a', name: 'A' } }), category()] }), { done: 1, total: 2 });
  assert.deepEqual(progress({ stage: 'voting', categories: [category({ finalists: [{ id: 'f' }], myVote: 'f' }), category()] }), { done: 1, total: 1 });
});

test('sections keep their order, ties are joined, and times are in Lagos time', () => {
  assert.deepEqual(bySection([{ section: 'B' }, { section: 'A' }, { section: 'B' }]).map((group) => [group.section, group.items.length]), [['B', 2], ['A', 1]]);
  assert.equal(joinNames(['A', 'B', 'C']), 'A, B and C');
  assert.match(formatWhen('2026-12-25T11:00:00Z'), /25 Dec.*12:00 pm/i);
});

test('male, female and DE awards only offer the right people; unmarked people stay in both', () => {
  const people = [['a', 'male', true], ['b', 'female', true], ['c', 'female', false], ['d', null, true]].map(([id, gender, isDirectEntry]) => ({ id, gender, isDirectEntry }));
  const ids = (audience) => people.filter((person) => fitsAudience(person, audience)).map((person) => person.id).join('');
  assert.equal(ids({ forGender: 'female', directEntryOnly: false }), 'bcd');
  assert.equal(ids({ forGender: 'male', directEntryOnly: true }), 'ad');
  assert.equal(ids({ forGender: null, directEntryOnly: false }), 'abcd');
  assert.equal(audienceLabel({ forGender: 'female', directEntryOnly: true }), 'DE female');
});
