import type { Response } from 'express';
import type { AuthenticatedRequest, UserProfileRecord } from '../middleware/auth';
import {
  ensureDefaultTables,
  generateSafeId,
  type CasinoTableRecord,
  type GameType,
  type TableStatus,
} from '../services/casinoService';
import {
  commitFirestoreWrites,
  getFirestoreDoc,
  listFirestoreDocs,
  type CommitWriteInput,
} from '../services/firestoreRest';
import type { GameHistoryRecord, TransactionRecord } from './playerController';

export async function getAdminDashboard(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const idToken = req.auth!.idToken;
    await ensureDefaultTables(idToken);

    const [players, tables, games, transactions] = await Promise.all([
      listFirestoreDocs<UserProfileRecord>('users', idToken, 200),
      listFirestoreDocs<CasinoTableRecord>('tables', idToken, 100),
      listFirestoreDocs<GameHistoryRecord>('games', idToken, 100),
      listFirestoreDocs<TransactionRecord>('transactions', idToken, 100),
    ]);

    const totalUsers = players.length;
    const activePlayers = players.filter((p) => p.status === 'active').length;
    const suspendedPlayers = players.filter((p) => p.status === 'suspended').length;
    const totalChipsInCirculation = players.reduce((acc, p) => acc + (Number(p.balance) || 0), 0);
    const totalGamesPlayed = players.reduce((acc, p) => acc + (Number(p.gamesPlayed) || 0), 0);

    const totalCapacity = tables.reduce((acc, t) => acc + (Number(t.maxPlayers) || 0), 0);
    const totalOccupied = tables.reduce((acc, t) => acc + (Number(t.occupiedPlayers) || 0), 0);

    games.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    transactions.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    tables.sort((a, b) => a.tableName.localeCompare(b.tableName));

    res.json({
      stats: {
        totalUsers,
        activePlayers,
        suspendedPlayers,
        totalChipsInCirculation,
        totalGamesPlayed,
        totalTables: tables.length,
        totalCapacity,
        totalOccupied,
      },
      tables,
      recentGames: games.slice(0, 25),
      recentTransactions: transactions.slice(0, 25),
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load admin dashboard.' });
  }
}

export async function getAdminPlayers(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const idToken = req.auth!.idToken;
    const players = await listFirestoreDocs<UserProfileRecord>('users', idToken, 200);
    players.sort((a, b) => (b.balance || 0) - (a.balance || 0));
    res.json({ players });
  } catch (err) {
    console.error('Admin players error:', err);
    res.status(500).json({ error: 'Failed to load players.' });
  }
}

export async function updatePlayerStatusOrBalance(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const idToken = req.auth!.idToken;
    const targetUid = req.params.id;
    if (!targetUid) {
      res.status(400).json({ error: 'Player UID is required.' });
      return;
    }

    const target = await getFirestoreDoc<UserProfileRecord>(`users/${targetUid}`, idToken);
    if (!target) {
      res.status(404).json({ error: 'Player not found.' });
      return;
    }

    const { status, resetBalance } = (req.body || {}) as {
      status?: 'active' | 'suspended';
      resetBalance?: number;
    };

    const nextStatus = status === 'active' || status === 'suspended' ? status : target.status;
    let nextBalance = target.balance;
    let lastTransactionId = target.lastTransactionId;

    const writes: CommitWriteInput[] = [];
    const userUpdateData: Record<string, unknown> = {
      status: nextStatus,
    };
    const userMask: string[] = ['status', 'updatedAt'];

    if (typeof resetBalance === 'number') {
      if (!Number.isInteger(resetBalance) || resetBalance < 0 || resetBalance > 1000000) {
        res.status(400).json({ error: 'Reset balance must be an integer between 0 and 1,000,000.' });
        return;
      }
      nextBalance = resetBalance;
      const txId = generateSafeId('tx');
      lastTransactionId = txId;

      writes.push({
        path: `transactions/${txId}`,
        data: {
          transactionId: txId,
          uid: target.uid,
          playerId: target.playerId,
          type: 'ADMIN_RESET',
          amount: nextBalance - target.balance,
          previousBalance: target.balance,
          newBalance: nextBalance,
          description: `Administrator adjusted chip balance to ${nextBalance.toLocaleString()}`,
        },
        exists: false,
        serverTimestampFields: ['createdAt'],
      });

      writes.push({
        path: `leaderboard/${target.uid}`,
        data: {
          fullName: target.fullName,
          balance: nextBalance,
          gamesPlayed: target.gamesPlayed,
          wins: target.wins,
          bestStreak: target.bestStreak,
        },
        updateMaskFields: ['fullName', 'balance', 'gamesPlayed', 'wins', 'bestStreak', 'updatedAt'],
        exists: true,
        serverTimestampFields: ['updatedAt'],
      });

      userUpdateData.balance = nextBalance;
      userUpdateData.lastTransactionId = lastTransactionId;
      userMask.push('balance', 'lastTransactionId');
    }

    writes.push({
      path: `users/${target.uid}`,
      data: userUpdateData,
      updateMaskFields: userMask,
      exists: true,
      serverTimestampFields: ['updatedAt'],
    });

    await commitFirestoreWrites(writes, idToken);

    res.json({
      message: 'Player record updated by administrator.',
      player: {
        ...target,
        status: nextStatus,
        balance: nextBalance,
        lastTransactionId,
      },
    });
  } catch (err) {
    console.error('Admin update player error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update player.' });
  }
}

export async function createAdminTable(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const idToken = req.auth!.idToken;
    const { tableName, gameType, maxPlayers, minBet, maxBet } = (req.body || {}) as {
      tableName?: string;
      gameType?: GameType;
      maxPlayers?: number;
      minBet?: number;
      maxBet?: number;
    };

    if (!tableName || typeof tableName !== 'string' || tableName.trim().length < 2) {
      res.status(400).json({ error: 'Table name must be at least 2 characters.' });
      return;
    }
    if (gameType !== 'blackjack' && gameType !== 'dice-duel' && gameType !== 'high-card') {
      res.status(400).json({ error: 'Invalid gameType.' });
      return;
    }
    if (!Number.isInteger(maxPlayers) || maxPlayers! < 1 || maxPlayers! > 20) {
      res.status(400).json({ error: 'maxPlayers must be an integer between 1 and 20.' });
      return;
    }
    if (!Number.isInteger(minBet) || minBet! < 1 || minBet! > 100000) {
      res.status(400).json({ error: 'minBet must be between 1 and 100,000.' });
      return;
    }
    if (!Number.isInteger(maxBet) || maxBet! < minBet! || maxBet! > 1000000) {
      res.status(400).json({ error: 'maxBet must be >= minBet and <= 1,000,000.' });
      return;
    }

    const tableId = generateSafeId('tbl');
    const newTable = {
      tableId,
      tableName: tableName.trim().slice(0, 80),
      gameType,
      maxPlayers,
      occupiedPlayers: 0,
      seatUids: [],
      minBet,
      maxBet,
      status: 'OPEN' as TableStatus,
    };

    await commitFirestoreWrites(
      [
        {
          path: `tables/${tableId}`,
          data: newTable,
          exists: false,
          serverTimestampFields: ['createdAt', 'updatedAt'],
        },
      ],
      idToken
    );

    res.status(201).json({ message: 'Table created.', table: newTable });
  } catch (err) {
    console.error('Create table error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create table.' });
  }
}

export async function updateAdminTable(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const idToken = req.auth!.idToken;
    const tableId = req.params.id;
    const existing = await getFirestoreDoc<CasinoTableRecord>(`tables/${tableId}`, idToken);
    if (!existing) {
      res.status(404).json({ error: 'Table not found.' });
      return;
    }

    const { tableName, minBet, maxBet, maxPlayers, status } = (req.body || {}) as {
      tableName?: string;
      minBet?: number;
      maxBet?: number;
      maxPlayers?: number;
      status?: TableStatus;
    };

    const nextName =
      typeof tableName === 'string' && tableName.trim().length >= 2
        ? tableName.trim().slice(0, 80)
        : existing.tableName;
    const nextMinBet = Number.isInteger(minBet) ? minBet! : existing.minBet;
    const nextMaxBet = Number.isInteger(maxBet) ? maxBet! : existing.maxBet;
    const nextMaxPlayers = Number.isInteger(maxPlayers) ? maxPlayers! : existing.maxPlayers;

    if (nextMaxPlayers < existing.occupiedPlayers || nextMaxPlayers < 1 || nextMaxPlayers > 20) {
      res.status(400).json({ error: 'maxPlayers must be >= current occupied seats and <= 20.' });
      return;
    }
    if (nextMinBet < 1 || nextMaxBet < nextMinBet) {
      res.status(400).json({ error: 'Invalid minBet / maxBet limits.' });
      return;
    }

    let nextStatus: TableStatus = existing.status;
    if (status === 'CLOSED') {
      nextStatus = 'CLOSED';
    } else if (status === 'OPEN' || status === 'FULL') {
      nextStatus = existing.occupiedPlayers >= nextMaxPlayers ? 'FULL' : 'OPEN';
    }

    await commitFirestoreWrites(
      [
        {
          path: `tables/${tableId}`,
          data: {
            tableName: nextName,
            minBet: nextMinBet,
            maxBet: nextMaxBet,
            maxPlayers: nextMaxPlayers,
            status: nextStatus,
          },
          updateMaskFields: ['tableName', 'minBet', 'maxBet', 'maxPlayers', 'status', 'updatedAt'],
          exists: true,
          serverTimestampFields: ['updatedAt'],
        },
      ],
      idToken
    );

    res.json({
      message: 'Table updated.',
      table: {
        ...existing,
        tableName: nextName,
        minBet: nextMinBet,
        maxBet: nextMaxBet,
        maxPlayers: nextMaxPlayers,
        status: nextStatus,
      },
    });
  } catch (err) {
    console.error('Update table error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update table.' });
  }
}
