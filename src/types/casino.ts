export type GameType = 'blackjack' | 'dice-duel' | 'high-card';
export type TableStatus = 'OPEN' | 'FULL' | 'CLOSED';
export type GameOutcome = 'WIN' | 'LOSS' | 'DRAW';

export interface UserProfile {
  uid: string;
  playerId: string;
  fullName: string;
  email: string;
  balance: number;
  role: 'player' | 'admin';
  status: 'active' | 'suspended';
  gamesPlayed: number;
  wins: number;
  losses: number;
  currentStreak: number;
  bestStreak: number;
  lastTransactionId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaderboardEntry {
  rank?: number;
  uid: string;
  playerId: string;
  fullName: string;
  balance: number;
  gamesPlayed: number;
  wins: number;
  bestStreak: number;
}

export interface CasinoTable {
  tableId: string;
  tableName: string;
  gameType: GameType;
  maxPlayers: number;
  occupiedPlayers: number;
  seatUids: string[];
  minBet: number;
  maxBet: number;
  status: TableStatus;
}

export interface GameRecord {
  gameId: string;
  uid: string;
  playerId: string;
  tableId: string;
  gameType: GameType;
  betAmount: number;
  result: GameOutcome;
  chipsWon: number;
  chipsLost: number;
  summary: string;
  createdAt: string;
}

export interface TransactionRecord {
  transactionId: string;
  uid: string;
  playerId: string;
  type: 'SIGNUP_BONUS' | 'GAME_WIN' | 'GAME_LOSS' | 'GAME_DRAW' | 'ADMIN_RESET';
  amount: number;
  previousBalance: number;
  newBalance: number;
  description: string;
  createdAt: string;
}

export interface PlayingCard {
  rank: string;
  suit: 'spades' | 'hearts' | 'diamonds' | 'clubs';
  value: number;
}

export interface BlackjackRoundState {
  sessionId: string;
  status: 'ACTIVE' | 'SETTLED';
  betAmount: number;
  tableId: string;
  playerHand: PlayingCard[];
  playerTotal: number;
  dealerVisibleHand?: PlayingCard[];
  dealerHiddenCount?: number;
  dealerHand?: PlayingCard[];
  dealerTotal?: number;
  result?: GameOutcome;
  payout?: number;
  netDelta?: number;
  balance: number;
  summary?: string;
}

export interface DiceDuelResult {
  gameId: string;
  tableId: string;
  betAmount: number;
  playerDice: [number, number];
  dealerDice: [number, number];
  playerTotal: number;
  dealerTotal: number;
  result: GameOutcome;
  payout: number;
  netDelta: number;
  balance: number;
  summary: string;
}

export interface HighCardResult {
  gameId: string;
  tableId: string;
  betAmount: number;
  playerCard: PlayingCard;
  dealerCard: PlayingCard;
  result: GameOutcome;
  payout: number;
  netDelta: number;
  balance: number;
  summary: string;
}
