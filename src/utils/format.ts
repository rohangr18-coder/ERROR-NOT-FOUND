export function formatChips(value: number | undefined | null): string {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return num.toLocaleString('en-US');
}

export function formatTimestamp(value: unknown): string {
  if (!value) return 'Just now';
  try {
    if (typeof value === 'string') {
      const d = new Date(value);
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      }
    }
    if (typeof value === 'object' && value !== null && 'toDate' in value) {
      const d = (value as { toDate: () => Date }).toDate();
      return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  } catch {
    // ignore formatting errors
  }
  return 'Recent';
}

export function createRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function friendlyAuthError(err: unknown): { message: string; needsEmailProvider?: boolean } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/operation-not-allowed') || raw.includes('admin-restricted-operation')) {
    return {
      message:
        'Email/Password sign-in is not yet enabled in your Firebase Authentication console. Enable it under Authentication → Sign-in method, or sign in with Google below.',
      needsEmailProvider: true,
    };
  }
  if (raw.includes('auth/email-already-in-use')) {
    return { message: 'An account with this college email already exists. Please log in instead.' };
  }
  if (raw.includes('auth/invalid-email')) {
    return { message: 'Please enter a valid email address.' };
  }
  if (raw.includes('auth/weak-password')) {
    return { message: 'Password must be at least 6 characters long.' };
  }
  if (
    raw.includes('auth/invalid-credential') ||
    raw.includes('auth/wrong-password') ||
    raw.includes('auth/user-not-found')
  ) {
    return { message: 'Invalid email or password. Please check your credentials and try again.' };
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return { message: 'Google sign-in window was closed before completing login.' };
  }
  if (raw.includes('auth/too-many-requests')) {
    return { message: 'Too many attempts. Please wait a moment before trying again.' };
  }
  return { message: raw };
}

export function formatGameName(gameType: string): string {
  if (gameType === 'blackjack') return 'Blackjack';
  if (gameType === 'dice-duel') return 'Dice Duel';
  if (gameType === 'high-card') return 'High Card';
  return gameType;
}
