import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import { apiRequest } from '../services/api';
import type { CasinoTable, LeaderboardEntry } from '../types/casino';

export function useRealtimeLeaderboard(maxCount = 10) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'leaderboard'),
      orderBy('balance', 'desc'),
      limit(maxCount)
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((docSnap, idx) => ({
          ...(docSnap.data() as LeaderboardEntry),
          rank: idx + 1,
        }));
        setEntries(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('Leaderboard listener error:', err);
        setError('Unable to stream live leaderboard.');
        setLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, 'leaderboard');
        } catch {
          // handled
        }
      }
    );

    return () => unsub();
  }, [maxCount]);

  return { entries, loading, error };
}

export function useRealtimeTables() {
  const [tables, setTables] = useState<CasinoTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'tables'));

    const unsub = onSnapshot(
      q,
      async (snapshot) => {
        if (snapshot.empty) {
          try {
            const res = await apiRequest<{ tables: CasinoTable[] }>('/api/tables', {
              requireAuth: false,
            });
            setTables(res.tables);
          } catch {
            setTables([]);
          }
        } else {
          const list = snapshot.docs.map((d) => d.data() as CasinoTable);
          list.sort((a, b) => a.tableName.localeCompare(b.tableName));
          setTables(list);
        }
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('Tables listener error:', err);
        setError('Unable to stream live tables.');
        setLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, 'tables');
        } catch {
          // handled
        }
      }
    );

    return () => unsub();
  }, []);

  return { tables, loading, error };
}
