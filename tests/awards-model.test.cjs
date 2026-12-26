const { test } = require('node:test');
const assert = require('node:assert/strict');
const { audienceLabel, avatarLook, bySection, filterPeople, fitsAudience, formatWhen, joinNames, matchesName, nextSection, nextToVote, progress } = require('./load-ts.cjs')('src/features/awards/model/awards.ts');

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

test('the name list: the right people first, unmarked ones kept apart, and filters for open awards', () => {
  const people = [['a', 'male', true], ['b', 'female', false], ['c', null, true], ['d', null, false]].map(([id, gender, isDirectEntry]) => ({ id, gender, isDirectEntry }));
  const list = (audience, filter) => { const { sure, unmarked } = filterPeople(people, audience, filter); return [sure, unmarked].map((group) => group.map((person) => person.id).join('')); };
  const anyone = { forGender: null, directEntryOnly: false };
  assert.deepEqual(list(anyone, 'all'), ['abcd', '']);
  assert.deepEqual(list(anyone, 'male'), ['a', 'cd']);
  assert.deepEqual(list(anyone, 'de'), ['ac', '']);
  // The award decides when it is for girls or boys, whatever filter was used before.
  assert.deepEqual(list({ forGender: 'female', directEntryOnly: false }, 'male'), ['b', 'cd']);
});

test('voting carries on from the next category without a vote, then comes back for skipped ones', () => {
  const ballot = (...votes) => votes.map((myVote, index) => ({ id: `c${index}`, myVote }));
  assert.equal(nextToVote(ballot('x', null, null), null).id, 'c1');
  assert.equal(nextToVote(ballot(null, 'x', 'x'), 'c1').id, 'c0');
  assert.equal(nextToVote(ballot('x', 'x'), null), null);
});

test('a person keeps the same stand-in picture in every category', () => {
  assert.deepEqual(avatarLook('Ada Example'), avatarLook('ada example'));
  assert.ok(new Set(['Ada', 'Bola', 'Chidi', 'Dayo', 'Efe'].map((name) => JSON.stringify(avatarLook(name)))).size > 1);
});

test('after a section, voting moves to the next one with votes left, never the same one', () => {
  const awards = (...rows) => rows.map(([section, myVote]) => ({ section, myVote }));
  assert.equal(nextSection(awards(['A', 'x'], ['B', 'x'], ['C', null]), 'A'), 'C');
  assert.equal(nextSection(awards(['A', null], ['B', 'x'], ['C', 'x']), 'C'), 'A');
  assert.equal(nextSection(awards(['A', null], ['B', 'x']), 'A'), null);
});

test('built-in headshots exist, match the name in any order, and give way to an uploaded one', () => {
  const { headshotFor } = require('./load-ts.cjs')('src/features/awards/model/builtInHeadshots.ts');
  const url = headshotFor({ name: 'Boluwatife Oreoluwa Shaibu' });
  assert.equal(headshotFor({ name: 'SHAIBU, Boluwatife Oreoluwa' }), url);
  assert.equal(headshotFor({ name: 'Boluwatife Helen Oluwole' }), null);
  assert.equal(headshotFor({ name: 'Boluwatife Oreoluwa Shaibu', photoUrl: 'https://x.test/a.jpg' }), 'https://x.test/a.jpg');
  const source = require('node:fs').readFileSync('src/features/awards/model/builtInHeadshots.ts', 'utf8');
  for (const [, file] of source.matchAll(/: '([0-9a-f]{12})'/g)) {
    assert.ok(require('node:fs').existsSync(`public/headshots/${file}.webp`), file);
    assert.ok(require('node:fs').existsSync(`public/headshots/cutout/${file}.webp`), `cut-out of ${file}`);
  }
});

test('every award has its own message on the winner card, and new awards get a general one', () => {
  const { messageFor } = require('./load-ts.cjs')('src/features/awards/model/awardMessages.ts');
  const general = messageFor('Best Laugh');
  const starts = {
    'Most Well-Dressed Male': 'You make a regular', 'Most Sociable & Most Popular Female': 'You know everybody', 'Most Valuable Person': 'Take you out',
    'Most Likely to Become a Professional Athlete': 'Discipline', 'Most Likely to Say "I\'m Not Reading" and Still Pass': 'You said you were not', 'Most Likely to Be Famous in the Pharmacy World': 'One day',
    'Most Likely to Become a Lecturer': 'You explain', 'Most Likely to Have It Out With a Lecturer': 'You speak up', 'Most Likely to Become PANS President Someday': 'You already lead',
    'Most Likely to Disappear After Graduation and Return Successful': 'Go quietly', 'Most Likely to Become a Renowned Pharmacist': 'Your care', 'Most Likely to Be the BGS': 'We see the late',
    'Most Likely to Become a Pharmaceutical Entrepreneur': 'You see a business', 'Most Involved and Influential DE Student (Male)': 'You joined us', 'Class Ghost': 'We hardly',
  };
  for (const [title, start] of Object.entries(starts)) assert.ok(messageFor(title).startsWith(start), title);
  for (const title of ['Most Fashionable Male', 'Most Physically Attractive Female', 'Funniest Person in Class', 'Most Approachable', 'Most Dramatic', 'Most Likely to Have an Answer for Everything', 'Most Likely to Become a Celebrity', "Most Likely to Know Everybody's Gist", 'Most Likely to Get Married First', 'Most Likely to Travel Around the World', 'Most Likely to Sly You', 'Most Likely to Become a Politician', 'Most Supportive Coursemate', 'Most Dependable', 'Most Outstanding Personality']) assert.notEqual(messageFor(title), general, title);
});
