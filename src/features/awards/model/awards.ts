import type { Audience, ClassmateOption, StudentAwards } from './types';

export function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
}

/** Items under their section, keeping the order they came in. */
export function bySection<T extends { section: string }>(items: T[]): Array<{ section: string; items: T[] }> {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(item.section, [...(groups.get(item.section) ?? []), item]);
  return [...groups.entries()].map(([section, grouped]) => ({ section, items: grouped }));
}

/** Categories that can be voted in, and how many this student has done. */
export function progress(awards: StudentAwards): { done: number; total: number } {
  if (awards.stage === 'voting') {
    const open = awards.categories.filter((category) => category.finalists.length > 0);
    return { done: open.filter((category) => category.myVote).length, total: open.length };
  }
  return { done: awards.categories.filter((category) => category.nominee).length, total: awards.categories.length };
}

/** Matches every word typed, in any order, so "agu obinna" finds "Obinna Michael Agu". */
export function matchesName(name: string, search: string): boolean {
  const target = name.toLowerCase();
  return search.toLowerCase().split(/\s+/).filter(Boolean).every((word) => target.includes(word));
}

/** Someone not marked male or female yet fits both, so nobody is missing. The server has the same rule. */
export function fitsAudience(person: Pick<ClassmateOption, 'gender' | 'isDirectEntry'>, audience: Audience): boolean {
  if (audience.directEntryOnly && !person.isDirectEntry) return false;
  return !audience.forGender || !person.gender || person.gender === audience.forGender;
}

export type PeopleFilter = 'all' | 'male' | 'female' | 'de';

/** The names to show, and separately those who may belong but are not marked male or female yet. */
export function filterPeople<T extends Pick<ClassmateOption, 'gender' | 'isDirectEntry'>>(people: T[], audience: Audience, filter: PeopleFilter): { sure: T[]; unmarked: T[] } {
  const gender = audience.forGender ?? (filter === 'male' || filter === 'female' ? filter : null);
  const wanted = people.filter((person) => fitsAudience(person, { forGender: gender, directEntryOnly: audience.directEntryOnly || filter === 'de' }));
  return gender ? { sure: wanted.filter((person) => person.gender), unmarked: wanted.filter((person) => !person.gender) } : { sure: wanted, unmarked: [] };
}

/** "Female", "DE male"... or "Everyone". */
export function audienceLabel({ forGender, directEntryOnly }: Audience): string {
  if (!forGender) return directEntryOnly ? 'DE students' : 'Everyone';
  return directEntryOnly ? `DE ${forGender}` : forGender === 'male' ? 'Male' : 'Female';
}

export function joinNames(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
