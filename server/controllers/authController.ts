import type { Response } from 'express';
import { BOOTSTRAP_ADMIN_EMAIL } from '../config/firebase';
import { checkIsAdmin, type AuthenticatedRequest, type UserProfileRecord } from '../middleware/auth';
import {
  ensureDefaultTables,
  generatePlayerId,
  generateSafeId,
} from '../services/casinoService';
import {
  commitFirestoreWrites,
  getFirestoreDoc,
  type CommitWriteInput,
} from '../services/firestoreRest';

async function createInitialUserProfile(
  req: AuthenticatedRequest,
  fullNameInput?: string
): Promise<UserProfileRecord> {
  const auth = req.auth!;
  const isBootstrappedAdmin =
    auth.email === BOOTSTRAP_ADMIN_EMAIL && auth.emailVerified;

  const rawName = (fullNameInput || auth.name || auth.email.split('@')[0] || 'Player').trim();
  const fullName = rawName.length >= 2 ? rawName.slice(0, 80) : `${rawName} Player`.slice(0, 80);
  const playerId = generatePlayerId(auth.uid);
  const txId = generateSafeId('tx');
  const startingBalance = 1000;
  const role: 'player' | 'admin' = isBootstrappedAdmin ? 'admin' : 'player';

  const userDoc = {
    uid: auth.uid,
    playerId,
    fullName,
    email: auth.email || `${auth.uid}@fest.local`,
    balance: startingBalance,
    role,
    status: 'active',
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastTransactionId: txId,
  };

  const leaderboardDoc = {
    uid: auth.uid,
    playerId,
    fullName,
    balance: startingBalance,
    gamesPlayed: 0,
    wins: 0,
    bestStreak: 0,
  };

  const transactionDoc = {
    transactionId: txId,
    uid: auth.uid,
    playerId,
    type: 'SIGNUP_BONUS',
    amount: startingBalance,
    previousBalance: 0,
    newBalance: startingBalance,
    description: 'Welcome bonus: 1,000 Fest Casino virtual chips',
  };

  const writes: CommitWriteInput[] = [
    {
      path: `transactions/${txId}`,
      data: transactionDoc,
      exists: false,
      serverTimestampFields: ['createdAt'],
    },
    {
      path: `users/${auth.uid}`,
      data: userDoc,
      exists: false,
      serverTimestampFields: ['createdAt', 'updatedAt'],
    },
    {
      path: `leaderboard/${auth.uid}`,
      data: leaderboardDoc,
      exists: false,
      serverTimestampFields: ['updatedAt'],
    },
  ];

  if (isBootstrappedAdmin) {
    writes.push({
      path: `admins/${auth.uid}`,
      data: {
        uid: auth.uid,
        email: auth.email,
        role: 'admin',
      },
      exists: false,
      serverTimestampFields: ['createdAt'],
    });
  }

  await commitFirestoreWrites(writes, auth.idToken);

  const created = await getFirestoreDoc<UserProfileRecord>(`users/${auth.uid}`, auth.idToken);
  if (!created) {
    throw new Error('Profile created but could not be retrieved.');
  }
  return created;
}

export async function registerPlayer(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { fullName } = (req.body || {}) as { fullName?: string };
    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }

    const existing = await getFirestoreDoc<UserProfileRecord>(
      `users/${req.auth.uid}`,
      req.auth.idToken
    );
    if (existing) {
      res.status(409).json({ error: 'An account profile already exists for this user.', player: existing });
      return;
    }

    const player = await createInitialUserProfile(req, fullName.trim());
    await ensureDefaultTables(req.auth.idToken);

    res.status(201).json({
      message: 'Registration complete. 1,000 virtual chips credited.',
      player,
      isAdmin: player.role === 'admin' || (await checkIsAdmin(req)),
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to register player.' });
  }
}

export async function loginPlayer(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    let player: UserProfileRecord | null = await getFirestoreDoc<UserProfileRecord>(
      `users/${req.auth.uid}`,
      req.auth.idToken
    );

    if (!player) {
      // Auto-provision profile on first OAuth sign-in
      const bodyName = (req.body as { fullName?: string } | undefined)?.fullName;
      player = await createInitialUserProfile(req, bodyName);
    }

    if (player.status === 'suspended') {
      res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
      return;
    }

    await ensureDefaultTables(req.auth.idToken);
    const isAdmin = (await checkIsAdmin(req)) || player.role === 'admin';

    res.json({
      player,
      isAdmin,
    });
  } catch (err) {
    console.error('Login sync error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to authenticate session.' });
  }
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const player = await getFirestoreDoc<UserProfileRecord>(
      `users/${req.auth.uid}`,
      req.auth.idToken
    );
    if (!player) {
      res.status(404).json({ error: 'Player profile not found.' });
      return;
    }

    const isAdmin = (await checkIsAdmin(req)) || player.role === 'admin';
    res.json({ player, isAdmin });
  } catch (err) {
    console.error('getMe error:', err);
    res.status(500).json({ error: 'Failed to retrieve current user.' });
  }
}
