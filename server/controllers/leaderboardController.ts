import type { Request, Response } from 'express';
import { runFirestoreQuery } from '../services/firestoreRest';

export interface LeaderboardEntryRecord {
  uid: string;
  playerId: string;
  fullName: string;
  balance: number;
  gamesPlayed: number;
  wins: number;
  bestStreak: number;
  updatedAt: string;
}

export async function getLeaderboard(req: Request, res: Response): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;

    const entries = await runFirestoreQuery<LeaderboardEntryRecord>(
      {
        collectionId: 'leaderboard',
        orderByField: 'balance',
        orderDirection: 'DESCENDING',
        limit: 10,
      },
      token
    );

    res.json({
      leaderboard: entries.map((entry, idx) => ({
        rank: idx + 1,
        ...entry,
      })),
    });
  } catch (err) {
    console.error('getLeaderboard error:', err);
    res.status(500).json({ error: 'Failed to load live leaderboard.' });
  }
}
