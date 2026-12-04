import type { NextFunction, Request, Response } from 'express';
import { BOOTSTRAP_ADMIN_EMAIL, verifyFirebaseIdToken } from '../config/firebase';
import { getFirestoreDoc } from '../services/firestoreRest';

export interface UserProfileRecord {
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
  createdAt: string;
  updatedAt: string;
}

export interface AuthenticatedRequest extends Request {
  auth?: {
    uid: string;
    email: string;
    emailVerified: boolean;
    name?: string;
    idToken: string;
  };
  player?: UserProfileRecord;
  isAdmin?: boolean;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
      return;
    }

    const idToken = authHeader.slice('Bearer '.length).trim();
    if (!idToken) {
      res.status(401).json({ error: 'Authentication required. Empty token.' });
      return;
    }

    const verified = await verifyFirebaseIdToken(idToken);
    req.auth = {
      uid: verified.uid,
      email: verified.email,
      emailVerified: verified.emailVerified,
      name: verified.name,
      idToken,
    };
    next();
  } catch (err) {
    console.error('Token verification failed:', err);
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export async function checkIsAdmin(req: AuthenticatedRequest): Promise<boolean> {
  if (!req.auth) return false;
  if (
    req.auth.email === BOOTSTRAP_ADMIN_EMAIL &&
    req.auth.emailVerified
  ) {
    return true;
  }

  try {
    const adminDoc = await getFirestoreDoc<{ role: string }>(
      `admins/${req.auth.uid}`,
      req.auth.idToken
    );
    if (adminDoc && adminDoc.role === 'admin') {
      return true;
    }
  } catch {
    // Ignore permission errors when checking admin registry
  }

  return req.player?.role === 'admin';
}

export async function requirePlayerProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.auth) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    const profile = await getFirestoreDoc<UserProfileRecord>(
      `users/${req.auth.uid}`,
      req.auth.idToken
    );
    if (!profile) {
      res.status(404).json({ error: 'Player profile not found. Complete registration first.' });
      return;
    }
    req.player = profile;
    req.isAdmin = await checkIsAdmin(req);
    next();
  } catch (err) {
    console.error('Error loading player profile:', err);
    res.status(500).json({ error: 'Failed to load player profile.' });
  }
}

export async function requireActivePlayer(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  await requirePlayerProfile(req, res, () => {
    if (!req.player) return;
    if (req.player.status === 'suspended') {
      res.status(403).json({ error: 'Your account is suspended. Contact a festival administrator.' });
      return;
    }
    next();
  });
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.auth) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    const profile = await getFirestoreDoc<UserProfileRecord>(
      `users/${req.auth.uid}`,
      req.auth.idToken
    );
    if (profile) {
      req.player = profile;
    }
    const isAdmin = await checkIsAdmin(req);
    if (!isAdmin) {
      res.status(403).json({ error: 'Forbidden. Administrator privileges required.' });
      return;
    }
    req.isAdmin = true;
    next();
  } catch (err) {
    console.error('Admin verification error:', err);
    res.status(403).json({ error: 'Forbidden. Administrator verification failed.' });
  }
}
