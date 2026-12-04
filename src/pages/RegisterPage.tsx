import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ExternalLink, Loader2 } from 'lucide-react';
import { RunawayButton } from '../components/RunawayButton';
import { useAuth } from '../context/AuthContext';
import { useMascot } from '../context/MascotContext';
import { useToast } from '../context/ToastContext';
import { firebaseProjectId } from '../firebase/config';
import { friendlyAuthError } from '../utils/format';
import {
  firstRoastError,
  roastEmail,
  roastLength,
  roastPasswordMatch,
} from '../utils/formRoast';

export function RegisterPage() {
  const { profile, registerWithEmail, loginWithGoogle } = useAuth();
  const { sayDirect, setMood } = useMascot();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsEmailProvider, setNeedsEmailProvider] = useState(false);

  if (profile) {
    return <Navigate to="/dashboard" replace />;
  }

  const checkFormRoast = (
    nextName = fullName,
    nextEmail = email,
    nextPassword = password,
    nextConfirm = confirmPassword
  ) =>
    firstRoastError([
      roastLength(nextName, 'your full name', 2, 80),
      roastEmail(nextEmail),
      roastLength(nextPassword, 'your password', 6, 64),
      roastPasswordMatch(nextPassword, nextConfirm),
    ]);

  const handleFieldChange = (
    field: 'name' | 'email' | 'password' | 'confirm',
    value: string
  ) => {
    const nextName = field === 'name' ? value : fullName;
    const nextEmail = field === 'email' ? value : email;
    const nextPassword = field === 'password' ? value : password;
    const nextConfirm = field === 'confirm' ? value : confirmPassword;

    if (field === 'name') setFullName(value);
    if (field === 'email') setEmail(value);
    if (field === 'password') setPassword(value);
    if (field === 'confirm') setConfirmPassword(value);

    if (errorMsg) {
      const nextErr = checkFormRoast(nextName, nextEmail, nextPassword, nextConfirm);
      setErrorMsg(nextErr);
      setMood(nextErr ? 'SMUG' : 'HAPPY');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNeedsEmailProvider(false);

    const roastErr = checkFormRoast();
    if (roastErr) {
      setErrorMsg(roastErr);
      sayDirect(roastErr, 'SMUG');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail(fullName.trim(), email.trim(), password);
      sayDirect('Crisp paperwork! Your 1,000 virtual chips are ready at the felt.', 'HAPPY');
      showToast('Account created! 1,000 virtual chips credited to your balance.', 'success');
      navigate('/dashboard');
    } catch (err) {
      const parsed = friendlyAuthError(err);
      setErrorMsg(parsed.message);
      setNeedsEmailProvider(Boolean(parsed.needsEmailProvider));
      sayDirect(`Auth hiccup: ${parsed.message}`, 'SMUG');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      sayDirect('Fast-track Google sign-in! Welcome to the tables.', 'HAPPY');
      showToast('Signed in with Google. Welcome to Fest Casino Night!', 'success');
      navigate('/dashboard');
    } catch (err) {
      const parsed = friendlyAuthError(err);
      setErrorMsg(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-xl border border-white/10 bg-[#16161D] p-7 sm:p-8">
        <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
          Player Registration
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#F5EFE6]">
          Claim 1,000 Virtual Chips
        </h1>
        <p className="mt-2 text-sm text-[#A8A29E]">
          Create your festival player account to join tables and compete on the live leaderboard.
        </p>

        {errorMsg && (
          <div className="mt-5 rounded-lg border border-[#DC2626]/40 bg-[#1B1214] p-3.5 text-sm text-[#FCA5A5]">
            <p>{errorMsg}</p>
            {needsEmailProvider && (
              <a
                href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37] hover:underline"
              >
                Open Firebase Authentication Console
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              value={fullName}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              placeholder="Aarav Sharma"
              className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder:text-[#A8A29E]/50 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
              College Email
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => handleFieldChange('email', e.target.value)}
              placeholder="student@college.edu"
              className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder:text-[#A8A29E]/50 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              value={password}
              onChange={(e) => handleFieldChange('password', e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder:text-[#A8A29E]/50 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => handleFieldChange('confirm', e.target.value)}
              placeholder="Re-enter password"
              className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder:text-[#A8A29E]/50 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <RunawayButton
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-60 text-sm font-semibold text-[#F5EFE6] transition-colors"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Account &amp; Receive 1,000 Chips
          </RunawayButton>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-[#A8A29E]">
          <div className="h-px flex-1 bg-white/10" />
          <span>or</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogle}
          className="w-full py-2.5 px-4 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-sm font-medium text-[#F5EFE6] transition-colors"
        >
          Continue with Google
        </button>

        <p className="mt-6 text-center text-xs text-[#A8A29E]">
          Already registered?{' '}
          <Link to="/login" className="text-[#D4AF37] font-semibold hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
