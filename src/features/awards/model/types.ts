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

export interface StudentAwardCategory {
  id: string;
  section: string;
  title: string;
  nominee: Classmate | null;
  optedOut: boolean;
  finalists: Classmate[];
  myVote: string | null;
  /** Null until the award is revealed; empty when nobody voted. */
  winners: string[] | null;
}

export interface StudentAwards extends AwardTimes {
  stage: AwardStage;
  meId: string | null;
  categories: StudentAwardCategory[];
}

export interface AdminNominee {
  nomineeId: string;
  name: string;
  count: number;
  hidden: boolean;
}

export interface AdminAwardCategory {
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
  categories: AdminAwardCategory[];
}
