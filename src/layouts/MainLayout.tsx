import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Clock, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMascot } from '../context/MascotContext';
import { useToast } from '../context/ToastContext';
import type { EraMode } from '../types/mascot';
import { formatChips } from '../utils/format';

const ERAS: { id: EraMode; label: string }[] = [
  { id: 'now', label: 'Now' },
  { id: '1999', label: '1999' },
  { id: '2010', label: '2010' },
  { id: '2077', label: '2077' },
];

export function MainLayout({ children }: { children: React.ReactNode }) {
  const { profile, isAdmin, logout } = useAuth();
  const { takeoverPhase, era, setEra } = useMascot();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    showToast('Signed out of Fest Casino Night.', 'info');
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b ${
      isActive
        ? 'text-[#D4AF37] border-[#D4AF37]'
        : 'text-[#A8A29E] border-transparent hover:text-[#F5EFE6]'
    }`;

  const takeoverClass =
    takeoverPhase === 'ACTIVE'
      ? 'takeover-broken'
      : takeoverPhase === 'RESCUING'
      ? 'takeover-rescuing'
      : '';

  return (
    <div className={`min-h-screen flex flex-col bg-[#0B0B0E] text-[#F5EFE6] ${takeoverClass}`}>
      {/* Sticky Top Navigation & Time Machine Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0B0E]/92 backdrop-blur-md">
        {/* Always-visible Time Machine Era Strip */}
        <div className="border-b border-white/10 bg-[#121218]/90">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Time Machine Era</span>
            </div>
            <div
              role="group"
              aria-label="Time Machine Era"
              className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#0B0B0E] border border-white/10"
            >
              {ERAS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setEra(item.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    era === item.id
                      ? 'bg-[#991B1B] text-[#F5EFE6]'
                      : 'text-[#A8A29E] hover:text-[#F5EFE6]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Strict 3-Zone Single-Row Top Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-element brand wordmark */}
          <Link
            to={profile ? '/dashboard' : '/'}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#F5EFE6] whitespace-nowrap shrink-0"
          >
            FEST CASINO NIGHT
          </Link>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden lg:flex items-center gap-5">
            {profile ? (
              <>
                <NavLink to="/dashboard" className={navLinkClass}>
                  Dashboard
                </NavLink>
                <NavLink to="/games/blackjack" className={navLinkClass}>
                  Games
                </NavLink>
                <NavLink to="/tables" className={navLinkClass}>
                  Tables
                </NavLink>
                <NavLink to="/leaderboard" className={navLinkClass}>
                  Leaderboard
                </NavLink>
                <NavLink to="/interview" className={navLinkClass}>
                  Interview
                </NavLink>
                <NavLink to="/reviews" className={navLinkClass}>
                  Reviews
                </NavLink>
                <NavLink to="/profile" className={navLinkClass}>
                  Profile
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin" className={navLinkClass}>
                    Admin
                  </NavLink>
                )}
              </>
            ) : (
              <>
                <NavLink to="/tables" className={navLinkClass}>
                  Tables
                </NavLink>
                <NavLink to="/leaderboard" className={navLinkClass}>
                  Leaderboard
                </NavLink>
                <NavLink to="/interview" className={navLinkClass}>
                  Interview
                </NavLink>
                <NavLink to="/reviews" className={navLinkClass}>
                  Reviews
                </NavLink>
                <NavLink to="/login" className={navLinkClass}>
                  Login
                </NavLink>
              </>
            )}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {profile ? (
              <div className="hidden sm:flex items-center gap-4">
                <Link
                  to="/dashboard"
                  className="font-mono-tabular text-sm font-semibold text-[#D4AF37] hover:text-[#E5C158] transition-colors whitespace-nowrap shrink-0"
                >
                  {formatChips(profile.balance)} Chips
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                to="/register"
                className="hidden sm:inline-flex px-4 py-2 text-xs font-semibold rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0"
              >
                Register Now
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-lg text-[#F5EFE6] hover:bg-white/10 transition-colors"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#111116] px-4 py-4 space-y-3">
            {profile ? (
              <>
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <span className="text-sm font-medium text-[#F5EFE6] truncate">
                    {profile.fullName}
                  </span>
                  <span className="font-mono-tabular text-sm font-semibold text-[#D4AF37]">
                    {formatChips(profile.balance)} Chips
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/games/blackjack"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                  >
                    Casino Games
                  </Link>
                  <Link
                    to="/tables"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                  >
                    Live Tables
                  </Link>
                  <Link
                    to="/leaderboard"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                  >
                    Leaderboard
                  </Link>
                  <Link
                    to="/interview"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                  >
                    Interview
                  </Link>
                  <Link
                    to="/reviews"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                  >
                    Reviews
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                  >
                    Profile
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#D4AF37] bg-white/5"
                    >
                      Admin Console
                    </Link>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 rounded-lg bg-[#991B1B] text-sm font-semibold text-[#F5EFE6]"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  to="/tables"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                >
                  Live Tables
                </Link>
                <Link
                  to="/leaderboard"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                >
                  Leaderboard
                </Link>
                <Link
                  to="/interview"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                >
                  Interview Showdown
                </Link>
                <Link
                  to="/reviews"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                >
                  Feedback Ledger
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EFE6] bg-white/5"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-semibold text-center text-[#F5EFE6] bg-[#991B1B]"
                >
                  Register Now
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10 bg-[#0B0B0E] pt-8 pb-24 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#A8A29E]">
          <div className="space-y-1">
            <p className="font-display text-sm font-semibold text-[#F5EFE6]">
              FEST CASINO NIGHT
            </p>
            <p>
              Virtual play-money college festival entertainment · No real money · No deposits or withdrawals
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/tables" className="hover:text-[#F5EFE6] transition-colors">
              Tables
            </Link>
            <Link to="/leaderboard" className="hover:text-[#F5EFE6] transition-colors">
              Leaderboard
            </Link>
            <Link to="/interview" className="hover:text-[#F5EFE6] transition-colors">
              Interview
            </Link>
            <Link to="/reviews" className="hover:text-[#F5EFE6] transition-colors">
              Reviews
            </Link>
            {profile ? (
              <Link to="/dashboard" className="hover:text-[#F5EFE6] transition-colors">
                Dashboard
              </Link>
            ) : (
              <Link to="/register" className="hover:text-[#F5EFE6] transition-colors">
                Register
              </Link>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
