export type MascotMood =
  | 'HAPPY'
  | 'BORED'
  | 'MISSED YOU'
  | 'ANNOYED'
  | 'SMUG'
  | 'NERVOUS'
  | 'PANICKING'
  | 'SCARED'
  | 'NEUTRAL'
  | 'SAD';

export type EraMode = 'now' | '1999' | '2010' | '2077';

export type TakeoverPhase = 'IDLE' | 'ACTIVE' | 'RESCUING';

export type CommentAction =
  | 'click'
  | 'scroll'
  | 'input'
  | 'hover_image'
  | 'copy'
  | 'dblclick'
  | 'resize'
  | 'runaway'
  | 'idle'
  | 'tab_return';

export interface InterviewReply {
  text: string;
  strength: 'witty' | 'safe' | 'cringe';
  patienceDamage: number;
  confidenceDamage: number;
  interviewerComeback: string;
}

export interface InterviewQuestion {
  id: string;
  question: string;
  replies: InterviewReply[];
}

export interface DecodedReview {
  id: string;
  romanRating: string;
  stars: number;
  unixSeconds: number;
  istDate: string;
  photoUrl: string;
  comment: string;
  wasReversed: boolean;
  mascotReaction: string;
}
