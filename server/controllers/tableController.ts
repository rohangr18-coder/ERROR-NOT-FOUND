import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth';
import {
  DEFAULT_TABLES,
  ensureDefaultTables,
  type CasinoTableRecord,
} from '../services/casinoService';
import {
  commitFirestoreWrites,
  getFirestoreDoc,
} from '../services/firestoreRest';

export async function listTables(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const tables = await ensureDefaultTables(token);
    if (tables.length === 0) {
      // Public visitors before first player initialization see canonical table specs
      res.json({ tables: DEFAULT_TABLES, seeded: false });
      return;
    }
    tables.sort((a, b) => a.tableName.localeCompare(b.tableName));
    res.json({ tables, seeded: true });
  } catch (err) {
    console.error('listTables error:', err);
    res.status(500).json({ error: 'Failed to load casino tables.' });
  }
}

export async function joinTable(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth || !req.player) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { tableId } = (req.body || {}) as { tableId?: string };
    if (!tableId || typeof tableId !== 'string') {
      res.status(400).json({ error: 'tableId is required.' });
      return;
    }

    await ensureDefaultTables(req.auth.idToken);
    const table = await getFirestoreDoc<CasinoTableRecord>(`tables/${tableId}`, req.auth.idToken);
    if (!table) {
      res.status(404).json({ error: 'Casino table not found.' });
      return;
    }

    if (table.status === 'CLOSED') {
      res.status(400).json({ error: 'This table is closed by the administrator.' });
      return;
    }

    const currentSeats = Array.isArray(table.seatUids) ? table.seatUids : [];
    if (currentSeats.includes(req.auth.uid)) {
      res.status(409).json({ error: 'You are already seated at this table.' });
      return;
    }

    if (currentSeats.length >= table.maxPlayers || table.status === 'FULL') {
      res.status(400).json({ error: 'This table is currently FULL.' });
      return;
    }

    const updatedSeats = [...currentSeats, req.auth.uid];
    const occupiedPlayers = updatedSeats.length;
    const nextStatus = occupiedPlayers >= table.maxPlayers ? 'FULL' : 'OPEN';

    await commitFirestoreWrites(
      [
        {
          path: `tables/${tableId}`,
          data: {
            seatUids: updatedSeats,
            occupiedPlayers,
            status: nextStatus,
          },
          updateMaskFields: ['seatUids', 'occupiedPlayers', 'status', 'updatedAt'],
          exists: true,
          serverTimestampFields: ['updatedAt'],
        },
      ],
      req.auth.idToken
    );

    res.json({
      message: `Joined ${table.tableName}.`,
      table: {
        ...table,
        seatUids: updatedSeats,
        occupiedPlayers,
        status: nextStatus,
      },
    });
  } catch (err) {
    console.error('joinTable error:', err);
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to join table.' });
  }
}

export async function leaveTable(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth || !req.player) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { tableId } = (req.body || {}) as { tableId?: string };
    if (!tableId || typeof tableId !== 'string') {
      res.status(400).json({ error: 'tableId is required.' });
      return;
    }

    const table = await getFirestoreDoc<CasinoTableRecord>(`tables/${tableId}`, req.auth.idToken);
    if (!table) {
      res.status(404).json({ error: 'Casino table not found.' });
      return;
    }

    const currentSeats = Array.isArray(table.seatUids) ? table.seatUids : [];
    if (!currentSeats.includes(req.auth.uid)) {
      res.status(400).json({ error: 'You are not seated at this table.' });
      return;
    }

    const updatedSeats = currentSeats.filter((uid) => uid !== req.auth!.uid);
    const occupiedPlayers = updatedSeats.length;
    const nextStatus = table.status === 'CLOSED' ? 'CLOSED' : 'OPEN';

    await commitFirestoreWrites(
      [
        {
          path: `tables/${tableId}`,
          data: {
            seatUids: updatedSeats,
            occupiedPlayers,
            status: nextStatus,
          },
          updateMaskFields: ['seatUids', 'occupiedPlayers', 'status', 'updatedAt'],
          exists: true,
          serverTimestampFields: ['updatedAt'],
        },
      ],
      req.auth.idToken
    );

    res.json({
      message: `Left ${table.tableName}.`,
      table: {
        ...table,
        seatUids: updatedSeats,
        occupiedPlayers,
        status: nextStatus,
      },
    });
  } catch (err) {
    console.error('leaveTable error:', err);
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to leave table.' });
  }
}
