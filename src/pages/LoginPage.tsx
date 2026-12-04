import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ExternalLink, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMascot } from '../context/MascotContext';
import { useToast } from '../context/ToastContext';
import { firebaseProjectId } from '../firebase/config';
import { friendlyAuthError } from '../utils/format';
import { firstRoastError, roastEmail, roastLength } from '../utils/formRoast';

export function LoginPage() {
  const { profile, loginWithEmail, loginWithGoogle, sendResetEmail } = useAuth();
  const { sayDirect, setMood } = useMascot();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsEmailProvider, setNeedsEmailProvider] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  if (profile) {
    return <Navigate to={from} replace />;
  }

  const checkLoginRoast = (nextEmail = email, nextPassword = password) =>
    firstRoastError([
      roastEmail(nextEmail),
      roastLength(nextPassword, 'your password', 6, 64),
    ]);

  const handleLoginFieldChange = (field: 'email' | 'password', value: string) => {
    const nextEmail = field === 'email' ? value : email;
    const nextPassword = field === 'password' ? value : password;
    if (field === 'email') setEmail(value);
    if (field === 'password') setPassword(value);

    if (errorMsg) {
      const nextErr = checkLoginRoast(nextEmail, nextPassword);
      setErrorMsg(nextErr);
      setMood(nextErr ? 'SMUG' : 'HAPPY');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNeedsEmailProvider(false);

    const roastErr = checkLoginRoast();
    if (roastErr) {
      setErrorMsg(roastErr);
      sayDirect(roastErr, 'SMUG');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithEmail(email.trim(), password);
      sayDirect('Clean login! Straight back to the high-roller tables.', 'HAPPY');
      showToast('Welcome back to Fest Casino Night.', 'success');
      navigate(from, { replace: true });
    } catch (err) {
      const parsed = friendlyAuthError(err);
      setErrorMsg(parsed.message);
      setNeedsEmailProvider(Boolean(parsed.needsEmailProvider));
      sayDirect(parsed.message, 'SMUG');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      sayDirect('Smooth Google sign-in! Chips are stacked and waiting.', 'HAPPY');
      showToast('Signed in with Google.', 'success');
      navigate(from, { replace: true });
    } catch (err) {
      const parsed = friendlyAuthError(err);
      setErrorMsg(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const emailCheck = roastEmail(resetEmail);
    if (!emailCheck.valid && emailCheck.message) {
      setErrorMsg(emailCheck.message);
      sayDirect(emailCheck.message, 'SMUG');
      return;
    }
    setSubmitting(true);
    try {
      await sendResetEmail(resetEmail.trim());
      sayDirect('Smooth recovery! Check your inbox for that reset link.', 'HAPPY');
      showToast('Password reset link sent to your email.', 'success');
      setForgotMode(false);
    } catch (err) {
      const parsed = friendlyAuthError(err);
      setErrorMsg(parsed.message);
      sayDirect(parsed.message, 'SMUG');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-xl border border-white/10 bg-[#16161D] p-7 sm:p-8">
        <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
          Player Sign In
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#F5EFE6]">
          {forgotMode ? 'Reset Password' : 'Return to the Tables'}
        </h1>
        <p className="mt-2 text-sm text-[#A8A29E]">
          {forgotMode
            ? 'Enter your registered email address to receive a reset link.'
            : 'Sign in with your college email and password to access your chip stack.'}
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

        {forgotMode ? (
          <form noValidate onSubmit={handlePasswordReset} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
                Registered Email
              </label>
              <input
                id="reset-email"
                type="email"
                value={resetEmail}
                onChange={(e) => {
                  const val = e.target.value;
                  setResetEmail(val);
                  if (errorMsg) {
                    const check = roastEmail(val);
                    setErrorMsg(check.valid ? null : check.message || null);
                    setMood(check.valid ? 'HAPPY' : 'SMUG');
                  }
                }}
                placeholder="student@college.edu"
                className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-sm font-semibold text-[#F5EFE6] transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Send Reset Link
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setErrorMsg(null);
                  setMood('HAPPY');
                }}
                className="py-2.5 px-4 rounded-lg border border-white/15 bg-white/5 text-sm font-medium text-[#F5EFE6]"
              >
                Back
              </button>
            </div>
          </form>
        ) : (
          <>
            <form noValidate onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => handleLoginFieldChange('email', e.target.value)}
                  placeholder="student@college.edu"
                  className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="text-xs font-medium text-[#F5EFE6]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setResetEmail(email);
                      setErrorMsg(null);
                      setMood('HAPPY');
                    }}
                    className="text-xs text-[#D4AF37] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => handleLoginFieldChange('password', e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-60 text-sm font-semibold text-[#F5EFE6] transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Login
              </button>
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
              Sign in with Google
            </button>
          </>
        )}

        <p className="mt-6 text-center text-xs text-[#A8A29E]">
          New to the festival?{' '}
          <Link to="/register" className="text-[#D4AF37] font-semibold hover:underline">
            Register for 1,000 chips
          </Link>
        </p>
      </div>
    </div>
  );
}
