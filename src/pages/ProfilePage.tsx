import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMascot } from '../context/MascotContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import type { GameRecord } from '../types/casino';
import { formatChips, formatGameName, formatTimestamp } from '../utils/format';
import { roastLength } from '../utils/formRoast';

export function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const { sayDirect, setMood } = useMascot();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [games, setGames] = useState<GameRecord[]>([]);
  const [loadingGames, setLoadingGames] = useState(true);

  useEffect(() => {
    if (profile?.fullName) {
      setFullName(profile.fullName);
    }
  }, [profile?.fullName]);

  useEffect(() => {
    let active = true;
    async function loadGames() {
      try {
        const res = await apiRequest<{ games: GameRecord[] }>('/api/players/history');
        if (active) setGames(res.games);
      } catch (err) {
        console.error('Failed to load profile game history:', err);
      } finally {
        if (active) setLoadingGames(false);
      }
    }
    if (profile) void loadGames();
    return () => {
      active = false;
    };
  }, [profile?.gamesPlayed]);

  if (!profile) return null;

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);
    const check = roastLength(fullName, 'display name', 2, 80);
    if (!check.valid && check.message) {
      setNameError(check.message);
      sayDirect(check.message, 'SMUG');
      return;
    }

    setSaving(true);
    try {
      await apiRequest('/api/players/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName: fullName.trim() }),
      });
      await refreshProfile();
      sayDirect('Sharp new alias! The leaderboard will wear it well.', 'HAPPY');
      showToast('Display name updated.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update display name.';
      setNameError(msg);
      sayDirect(msg, 'SMUG');
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="pb-6 border-b border-white/10">
        <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
          Player Profile
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#F5EFE6]">
          {profile.fullName}
        </h1>
        <p className="mt-1 font-mono-tabular text-sm text-[#A8A29E]">
          {profile.playerId} · {profile.email} · Status: {profile.status}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Account Details & Update Form */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#16161D] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#F5EFE6]">Account Summary</h2>
            <dl className="grid grid-cols-2 gap-4 text-sm pt-2">
              <div>
                <dt className="text-xs text-[#A8A29E]">Chip Balance</dt>
                <dd className="mt-1 font-mono-tabular text-xl font-bold text-[#D4AF37]">
                  {formatChips(profile.balance)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#A8A29E]">Player ID</dt>
                <dd className="mt-1 font-mono-tabular text-base font-semibold text-[#F5EFE6]">
                  {profile.playerId}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#A8A29E]">Games Played</dt>
                <dd className="mt-1 font-mono-tabular text-base font-semibold text-[#F5EFE6]">
                  {profile.gamesPlayed}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#A8A29E]">Wins / Losses</dt>
                <dd className="mt-1 font-mono-tabular text-base font-semibold text-[#F5EFE6]">
                  {profile.wins} / {profile.losses}
                </dd>
              </div>
            </dl>
          </div>

          <form
            noValidate
            onSubmit={handleSaveName}
            className="rounded-xl border border-white/10 bg-[#16161D] p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-[#F5EFE6]">Update Display Name</h2>
            {nameError && (
              <div className="rounded-lg border border-[#DC2626]/40 bg-[#1B1214] p-3 text-xs text-[#FCA5A5]">
                {nameError}
              </div>
            )}
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  const val = e.target.value;
                  setFullName(val);
                  if (nameError) {
                    const check = roastLength(val, 'display name', 2, 80);
                    setNameError(check.valid ? null : check.message || null);
                    setMood(check.valid ? 'HAPPY' : 'SMUG');
                  }
                }}
                className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-60 text-sm font-semibold text-[#F5EFE6] transition-colors"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Changes
            </button>
          </form>
        </div>

        {/* Game History */}
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#16161D] p-6">
          <h2 className="font-display text-xl font-bold text-[#F5EFE6] pb-4 border-b border-white/10">
            Game History
          </h2>

          {loadingGames ? (
            <div className="py-10 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-10 rounded-lg bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : games.length === 0 ? (
            <p className="py-10 text-sm text-[#A8A29E]">
              You haven&apos;t played any rounds yet. Visit Blackjack, Dice Duel, or High Card to get started.
            </p>
          ) : (
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-[#A8A29E]">
                    <th className="py-2.5 font-medium">Game</th>
                    <th className="py-2.5 font-medium">Outcome</th>
                    <th className="py-2.5 font-medium text-right">Bet</th>
                    <th className="py-2.5 font-medium">Details</th>
                    <th className="py-2.5 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {games.map((g) => (
                    <tr key={g.gameId} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-3 font-medium text-[#F5EFE6] whitespace-nowrap">
                        {formatGameName(g.gameType)}
                      </td>
                      <td
                        className={`py-3 px-2 font-mono-tabular text-xs font-bold whitespace-nowrap ${
                          g.result === 'WIN'
                            ? 'text-[#10B981]'
                            : g.result === 'LOSS'
                            ? 'text-[#EF4444]'
                            : 'text-[#D4AF37]'
                        }`}
                      >
                        {g.result}
                      </td>
                      <td className="py-3 px-2 font-mono-tabular text-right text-[#F5EFE6] whitespace-nowrap">
                        {formatChips(g.betAmount)}
                      </td>
                      <td className="py-3 px-2 text-xs text-[#A8A29E]">{g.summary}</td>
                      <td className="py-3 pl-2 text-right text-xs text-[#A8A29E] whitespace-nowrap">
                        {formatTimestamp(g.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
