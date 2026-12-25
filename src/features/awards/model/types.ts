export type AwardStage = 'setup' | 'nominations' | 'shortlist' | 'voting' | 'results';

export interface AwardTimes {
  nominationsCloseAt: string;
  votingOpensAt: string;
  votingClosesAt: string;
}

export interface Classmate {
  id: string;
  name: string;
}

/** Without a photo (or if it can't load) a cartoon avatar is shown. */
export interface Finalist extends Classmate {
  photoUrl?: string | null;
}

export type Gender = 'male' | 'female';

/** Who an award is for. */
export interface Audience {
  forGender: Gender | null;
  directEntryOnly: boolean;
}

export interface ClassmateOption extends Classmate {
  /** Null until the student or a class rep marks it. */
  gender: Gender | null;
  isDirectEntry: boolean;
}

export interface AdminPerson extends ClassmateOption {
  matricNumber: string;
  /** False for an older entry that couldn't be matched to anyone in the class list file. */
  inClassList: boolean;
}

export interface StudentAwardCategory extends Audience {
  id: string;
  section: string;
  title: string;
  nominee: Classmate | null;
  /** The earlier pick is not in this award's group, so it no longer counts. */
  pickAgain: boolean;
  /** Whether this student could be nominated here. */
  forMe: boolean;
  optedOut: boolean;
  finalists: Finalist[];
  myVote: string | null;
  /** Null until the award is revealed; empty when nobody voted. */
  winners: string[] | null;
}

export interface StudentAwards extends AwardTimes {
  stage: AwardStage;
  meId: string | null;
  /** Null when this student has not said yet; missing when there is nothing to ask. */
  myGender?: Gender | null;
  categories: StudentAwardCategory[];
}

export interface AdminNominee {
  nomineeId: string;
  name: string;
  count: number;
  hidden: boolean;
}

export interface AdminAwardCategory extends Audience {
  id: string;
  section: string;
  title: string;
  isHidden: boolean;
  nominees: AdminNominee[];
  finalistIds: string[];
  winners: string[] | null;
}

export interface AdminAwards extends AwardTimes {
  stage: AwardStage;
  finalistsApproved: boolean;
  nominators: number;
  voters: number;
  suggestions: Array<{ id: string; text: string }>;
  /** Each finalist once, to add headshots. */
  finalists?: Finalist[];
  categories: AdminAwardCategory[];
}
