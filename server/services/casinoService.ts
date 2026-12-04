import crypto from 'crypto';
import {
  commitFirestoreWrites,
  getFirestoreDoc,
  listFirestoreDocs,
  type CommitWriteInput,
} from './firestoreRest';
import type { UserProfileRecord } from '../middleware/auth';

export type GameType = 'blackjack' | 'dice-duel' | 'high-card';
export type TableStatus = 'OPEN' | 'FULL' | 'CLOSED';
export type GameOutcome = 'WIN' | 'LOSS' | 'DRAW';

export interface CasinoTableRecord {
  tableId: string;
  tableName: string;
  gameType: GameType;
  maxPlayers: number;
  occupiedPlayers: number;
  seatUids: string[];
  minBet: number;
  maxBet: number;
  status: TableStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlayingCard {
  rank: string;
  suit: 'spades' | 'hearts' | 'diamonds' | 'clubs';
  value: number;
}

export interface BlackjackSession {
  sessionId: string;
  uid: string;
  tableId: string;
  betAmount: number;
  deck: PlayingCard[];
  playerHand: PlayingCard[];
  dealerHand: PlayingCard[];
  status: 'ACTIVE' | 'SETTLED';
  createdAt: number;
  settling: boolean;
}

export const DEFAULT_TABLES: Omit<CasinoTableRecord, 'createdAt' | 'updatedAt'>[] = [
  {
    tableId: 'tbl_bj_royal',
    tableName: 'Royal Blackjack Lounge',
    gameType: 'blackjack',
    maxPlayers: 7,
    occupiedPlayers: 0,
    seatUids: [],
    minBet: 10,
    maxBet: 500,
    status: 'OPEN',
  },
  {
    tableId: 'tbl_bj_vip',
    tableName: 'High Roller Blackjack',
    gameType: 'blackjack',
    maxPlayers: 5,
    occupiedPlayers: 0,
    seatUids: [],
    minBet: 50,
    maxBet: 2000,
    status: 'OPEN',
  },
  {
    tableId: 'tbl_dd_arena',
    tableName: 'Crimson Dice Arena',
    gameType: 'dice-duel',
    maxPlayers: 8,
    occupiedPlayers: 0,
    seatUids: [],
    minBet: 10,
    maxBet: 1000,
    status: 'OPEN',
  },
  {
    tableId: 'tbl_hc_vault',
    tableName: 'Vault High Card',
    gameType: 'high-card',
    maxPlayers: 10,
    occupiedPlayers: 0,
    seatUids: [],
    minBet: 10,
    maxBet: 1000,
    status: 'OPEN',
  },
];

// In-memory authoritative game sessions and duplicate-request idempotency guard
const blackjackSessions = new Map<string, BlackjackSession>();
const processedRequestIds = new Map<string, number>();

// Periodic cleanup of stale sessions & idempotency keys
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of blackjackSessions.entries()) {
    if (now - session.createdAt > 1000 * 60 * 45) {
      blackjackSessions.delete(id);
    }
  }
  for (const [reqId, ts] of processedRequestIds.entries()) {
    if (now - ts > 1000 * 60 * 10) {
      processedRequestIds.delete(reqId);
    }
  }
}, 60_000).unref();

export function claimIdempotencyKey(key?: string): boolean {
  if (!key || typeof key !== 'string' || key.length > 128) return true;
  if (processedRequestIds.has(key)) return false;
  processedRequestIds.set(key, Date.now());
  return true;
}

export function generateSafeId(prefix: string): string {
  const rand = crypto.randomBytes(8).toString('hex');
  return `${prefix}_${Date.now()}_${rand}`;
}

export function generatePlayerId(uid: string): string {
  const hash = crypto.createHash('sha256').update(uid).digest('hex').slice(0, 6).toUpperCase();
  return `FCN-${hash}`;
}

export async function ensureDefaultTables(idToken?: string): Promise<CasinoTableRecord[]> {
  const existing = await listFirestoreDocs<CasinoTableRecord>('tables', idToken, 100);
  if (existing.length > 0 || !idToken) {
    return existing;
  }

  const writes: CommitWriteInput[] = DEFAULT_TABLES.map((tbl) => ({
    path: `tables/${tbl.tableId}`,
    data: tbl as unknown as Record<string, unknown>,
    exists: false,
    serverTimestampFields: ['createdAt', 'updatedAt'],
  }));

  try {
    await commitFirestoreWrites(writes, idToken);
    return await listFirestoreDocs<CasinoTableRecord>('tables', idToken, 100);
  } catch (err) {
    // Another concurrent caller may have seeded tables simultaneously
    console.warn('Default table seeding race or skip:', err);
    return await listFirestoreDocs<CasinoTableRecord>('tables', idToken, 100);
  }
}

export async function ensureTableExists(
  tableId: string,
  expectedGameType: GameType,
  idToken: string
): Promise<CasinoTableRecord> {
  let table = await getFirestoreDoc<CasinoTableRecord>(`tables/${tableId}`, idToken);
  if (!table) {
    await ensureDefaultTables(idToken);
    table = await getFirestoreDoc<CasinoTableRecord>(`tables/${tableId}`, idToken);
  }
  if (!table) {
    throw new Error(`Table ${tableId} does not exist.`);
  }
  if (table.gameType !== expectedGameType) {
    throw new Error(`Table ${table.tableName} is not configured for ${expectedGameType}.`);
  }
  if (table.status === 'CLOSED') {
    throw new Error(`Table ${table.tableName} is currently closed by the administrator.`);
  }
  return table;
}

export function createShuffledDeck(): PlayingCard[] {
  const suits: PlayingCard['suit'][] = ['spades', 'hearts', 'diamonds', 'clubs'];
  const ranks = [
    { rank: '2', value: 2 },
    { rank: '3', value: 3 },
    { rank: '4', value: 4 },
    { rank: '5', value: 5 },
    { rank: '6', value: 6 },
    { rank: '7', value: 7 },
    { rank: '8', value: 8 },
    { rank: '9', value: 9 },
    { rank: '10', value: 10 },
    { rank: 'J', value: 11 },
    { rank: 'Q', value: 12 },
    { rank: 'K', value: 13 },
    { rank: 'A', value: 14 },
  ];

  const deck: PlayingCard[] = [];
  for (const suit of suits) {
    for (const r of ranks) {
      deck.push({ rank: r.rank, suit, value: r.value });
    }
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }

  return deck;
}

export function evaluateBlackjackHand(hand: PlayingCard[]): { total: number; isSoft: boolean; isBust: boolean; isBlackjack: boolean } {
  let total = 0;
  let aces = 0;

  for (const card of hand) {
    if (card.rank === 'A') {
      aces += 1;
      total += 11;
    } else if (['J', 'Q', 'K'].includes(card.rank)) {
      total += 10;
    } else {
      total += Number(card.rank);
    }
  }

  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }

  return {
    total,
    isSoft: aces > 0,
    isBust: total > 21,
    isBlackjack: hand.length === 2 && total === 21,
  };
}

export function rollDicePair(): [number, number] {
  return [crypto.randomInt(1, 7), crypto.randomInt(1, 7)];
}

export function getActiveBlackjackForUser(uid: string): BlackjackSession | undefined {
  for (const session of blackjackSessions.values()) {
    if (session.uid === uid && session.status === 'ACTIVE') {
      return session;
    }
  }
  return undefined;
}

export function getBlackjackSession(sessionId: string): BlackjackSession | undefined {
  return blackjackSessions.get(sessionId);
}

export function saveBlackjackSession(session: BlackjackSession): void {
  blackjackSessions.set(session.sessionId, session);
}

export function deleteBlackjackSession(sessionId: string): void {
  blackjackSessions.delete(sessionId);
}

export interface SettlementInput {
  player: UserProfileRecord;
  idToken: string;
  tableId: string;
  gameType: GameType;
  betAmount: number;
  result: GameOutcome;
  summary: string;
}

export interface SettlementOutput {
  gameId: string;
  transactionId: string;
  previousBalance: number;
  newBalance: number;
  chipsWon: number;
  chipsLost: number;
  netDelta: number;
  updatedProfile: UserProfileRecord;
}

export async function settleGameRound(input: SettlementInput): Promise<SettlementOutput> {
  const { player, idToken, tableId, gameType, betAmount, result, summary } = input;

  // Re-fetch latest player balance right before settlement to guard against stale state
  const freshPlayer = await getFirestoreDoc<UserProfileRecord>(`users/${player.uid}`, idToken);
  if (!freshPlayer) {
    throw new Error('Player profile not found during settlement.');
  }
  if (freshPlayer.status === 'suspended') {
    throw new Error('Player account is suspended.');
  }
  if (freshPlayer.balance < betAmount) {
    throw new Error('Insufficient chip balance to cover this wager.');
  }

  const previousBalance = freshPlayer.balance;
  let netDelta = 0;
  let chipsWon = 0;
  let chipsLost = 0;
  let txType: 'GAME_WIN' | 'GAME_LOSS' | 'GAME_DRAW' = 'GAME_DRAW';

  if (result === 'WIN') {
    // Stake returned + 1x profit = 2x total payout, net +betAmount
    netDelta = betAmount;
    chipsWon = betAmount * 2;
    txType = 'GAME_WIN';
  } else if (result === 'LOSS') {
    netDelta = -betAmount;
    chipsLost = betAmount;
    txType = 'GAME_LOSS';
  } else {
    netDelta = 0;
    chipsWon = betAmount; // original bet returned
    txType = 'GAME_DRAW';
  }

  const newBalance = Math.max(0, previousBalance + netDelta);
  const gamesPlayed = freshPlayer.gamesPlayed + 1;
  const wins = freshPlayer.wins + (result === 'WIN' ? 1 : 0);
  const losses = freshPlayer.losses + (result === 'LOSS' ? 1 : 0);
  const currentStreak =
    result === 'WIN'
      ? freshPlayer.currentStreak + 1
      : result === 'LOSS'
      ? 0
      : freshPlayer.currentStreak;
  const bestStreak = Math.max(freshPlayer.bestStreak, currentStreak);

  const gameId = generateSafeId('gm');
  const transactionId = generateSafeId('tx');
  const cleanSummary = summary.slice(0, 240);

  const txDescription =
    result === 'WIN'
      ? `Won ${gameType} (+${betAmount} net, ${betAmount * 2} returned)`
      : result === 'LOSS'
      ? `Lost ${gameType} (-${betAmount} chips)`
      : `Draw in ${gameType} (${betAmount} chips returned)`;

  const writes: CommitWriteInput[] = [
    {
      path: `transactions/${transactionId}`,
      data: {
        transactionId,
        uid: freshPlayer.uid,
        playerId: freshPlayer.playerId,
        type: txType,
        amount: netDelta,
        previousBalance,
        newBalance,
        description: txDescription.slice(0, 240),
      },
      exists: false,
      serverTimestampFields: ['createdAt'],
    },
    {
      path: `games/${gameId}`,
      data: {
        gameId,
        uid: freshPlayer.uid,
        playerId: freshPlayer.playerId,
        tableId,
        gameType,
        betAmount,
        result,
        chipsWon,
        chipsLost,
        summary: cleanSummary,
      },
      exists: false,
      serverTimestampFields: ['createdAt'],
    },
    {
      path: `users/${freshPlayer.uid}`,
      data: {
        balance: newBalance,
        gamesPlayed,
        wins,
        losses,
        currentStreak,
        bestStreak,
        lastTransactionId: transactionId,
      },
      updateMaskFields: [
        'balance',
        'gamesPlayed',
        'wins',
        'losses',
        'currentStreak',
        'bestStreak',
        'lastTransactionId',
        'updatedAt',
      ],
      exists: true,
      serverTimestampFields: ['updatedAt'],
    },
    {
      path: `leaderboard/${freshPlayer.uid}`,
      data: {
        fullName: freshPlayer.fullName,
        balance: newBalance,
        gamesPlayed,
        wins,
        bestStreak,
      },
      updateMaskFields: ['fullName', 'balance', 'gamesPlayed', 'wins', 'bestStreak', 'updatedAt'],
      exists: true,
      serverTimestampFields: ['updatedAt'],
    },
  ];

  await commitFirestoreWrites(writes, idToken);

  return {
    gameId,
    transactionId,
    previousBalance,
    newBalance,
    chipsWon,
    chipsLost,
    netDelta,
    updatedProfile: {
      ...freshPlayer,
      balance: newBalance,
      gamesPlayed,
      wins,
      losses,
      currentStreak,
      bestStreak,
      lastTransactionId: transactionId,
    },
  };
}
