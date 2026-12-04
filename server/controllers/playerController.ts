import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth';
import {
  commitFirestoreWrites,
  runFirestoreQuery,
} from '../services/firestoreRest';

export interface GameHistoryRecord {
  gameId: string;
  uid: string;
  playerId: string;
  tableId: string;
  gameType: string;
  betAmount: number;
  result: string;
  chipsWon: number;
  chipsLost: number;
  summary: string;
  createdAt: string;
}

export interface TransactionRecord {
  transactionId: string;
  uid: string;
  playerId: string;
  type: string;
  amount: number;
  previousBalance: number;
  newBalance: number;
  description: string;
  createdAt: string;
}

export async function getProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({
    player: req.player,
    isAdmin: Boolean(req.isAdmin),
  });
}

export async function updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth || !req.player) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { fullName } = (req.body || {}) as { fullName?: string };
    if (!fullName || typeof fullName !== 'string') {
      res.status(400).json({ error: 'Display name is required.' });
      return;
    }

    const trimmed = fullName.trim();
    if (trimmed.length < 2 || trimmed.length > 80) {
      res.status(400).json({ error: 'Display name must be between 2 and 80 characters.' });
      return;
    }

    await commitFirestoreWrites(
      [
        {
          path: `users/${req.auth.uid}`,
          data: { fullName: trimmed },
          updateMaskFields: ['fullName', 'updatedAt'],
          exists: true,
          serverTimestampFields: ['updatedAt'],
        },
        {
          path: `leaderboard/${req.auth.uid}`,
          data: {
            fullName: trimmed,
            balance: req.player.balance,
            gamesPlayed: req.player.gamesPlayed,
            wins: req.player.wins,
            bestStreak: req.player.bestStreak,
          },
          updateMaskFields: ['fullName', 'balance', 'gamesPlayed', 'wins', 'bestStreak', 'updatedAt'],
          exists: true,
          serverTimestampFields: ['updatedAt'],
        },
      ],
      req.auth.idToken
    );

    res.json({
      message: 'Display name updated.',
      player: {
        ...req.player,
        fullName: trimmed,
      },
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update profile.' });
  }
}

export async function getPlayerHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth || !req.player) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const [games, transactions] = await Promise.all([
      runFirestoreQuery<GameHistoryRecord>(
        {
          collectionId: 'games',
          whereField: 'uid',
          whereValue: req.auth.uid,
          limit: 50,
        },
        req.auth.idToken
      ),
      runFirestoreQuery<TransactionRecord>(
        {
          collectionId: 'transactions',
          whereField: 'uid',
          whereValue: req.auth.uid,
          limit: 50,
        },
        req.auth.idToken
      ),
    ]);

    games.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    transactions.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

    res.json({ games, transactions });
  } catch (err) {
    console.error('History fetch error:', err);
    res.status(500).json({ error: 'Failed to load player history.' });
  }
}
