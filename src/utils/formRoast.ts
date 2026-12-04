export interface RoastRuleResult {
  valid: boolean;
  message?: string;
}

export function roastRequired(value: string, fieldLabel: string): RoastRuleResult {
  if (!value || value.trim().length === 0) {
    return {
      valid: false,
      message: `Blank space works for pop songs, not ${fieldLabel}. Type something into this field.`,
    };
  }
  return { valid: true };
}

export function roastLength(
  value: string,
  fieldLabel: string,
  min: number,
  max: number
): RoastRuleResult {
  const len = value.trim().length;
  if (len === 0) return roastRequired(value, fieldLabel);
  if (len < min) {
    return {
      valid: false,
      message: `${len} character${len === 1 ? '' : 's'}? That is a sneeze, not ${fieldLabel}. Enter at least ${min} characters.`,
    };
  }
  if (len > max) {
    return {
      valid: false,
      message: `Easy, Tolstoy—save the epic novel for later. Keep ${fieldLabel} under ${max} characters.`,
    };
  }
  return { valid: true };
}

export function roastEmail(value: string): RoastRuleResult {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      valid: false,
      message: 'Sending carrier pigeons? Enter your college email first (e.g. name@college.edu).',
    };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return {
      valid: false,
      message: `That is not an email, that is a cry for help. Try name@example.com.`,
    };
  }
  return { valid: true };
}

export function roastPhone(value: string): RoastRuleResult {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      valid: false,
      message: 'No phone number? How do we page you for the final table? Enter a 10-digit number.',
    };
  }
  const digits = trimmed.replace(/[\s\-()+]/g, '');
  if (!/^\d{10,13}$/.test(digits)) {
    return {
      valid: false,
      message: 'That phone number looks like a Wi-Fi password. Enter 10 digits (e.g. 9876543210).',
    };
  }
  return { valid: true };
}

export function roastNumberRange(
  rawValue: number | string,
  fieldLabel: string,
  min: number,
  max: number
): RoastRuleResult {
  if (rawValue === '' || rawValue === null || rawValue === undefined) {
    return {
      valid: false,
      message: `Leaving ${fieldLabel} empty will not fool the dealer. Pick a number from ${min} to ${max}.`,
    };
  }
  const num = Number(rawValue);
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return {
      valid: false,
      message: `Decimals and mystery symbols do not fly at this table. Enter a whole number between ${min} and ${max}.`,
    };
  }
  if (num < min) {
    return {
      valid: false,
      message: `${num} is way below table minimums—trying to bet pocket lint? Enter at least ${min}.`,
    };
  }
  if (num > max) {
    return {
      valid: false,
      message: `${num.toLocaleString()}? Slow down, high roller—this limit caps at ${max.toLocaleString()}. Lower your number.`,
    };
  }
  return { valid: true };
}

export function roastFutureDate(dateStr: string, fieldLabel = 'reservation date'): RoastRuleResult {
  if (!dateStr || !dateStr.trim()) {
    return {
      valid: false,
      message: `Guessing the date by vibes? Pick a ${fieldLabel} on the calendar.`,
    };
  }
  const chosen = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(chosen.getTime())) {
    return {
      valid: false,
      message: `That ${fieldLabel} is unreadable. Choose a valid YYYY-MM-DD date.`,
    };
  }
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (chosen < todayMidnight) {
    return {
      valid: false,
      message: `Time travel was yesterday's feature—you cannot book ${fieldLabel} in the past. Pick today or later.`,
    };
  }
  return { valid: true };
}

export function roastPasswordMatch(password: string, confirm: string): RoastRuleResult {
  if (!confirm) {
    return {
      valid: false,
      message: 'Confirm password is blank. Type the exact same password a second time.',
    };
  }
  if (password !== confirm) {
    return {
      valid: false,
      message: 'Your passwords live in two different zip codes. Make both password fields match.',
    };
  }
  return { valid: true };
}

export function firstRoastError(checks: RoastRuleResult[]): string | null {
  for (const res of checks) {
    if (!res.valid && res.message) {
      return res.message;
    }
  }
  return null;
}
