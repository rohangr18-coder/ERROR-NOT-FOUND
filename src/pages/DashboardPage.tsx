import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Crown, Dice5, Layers, Spade } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRealtimeLeaderboard, useRealtimeTables } from '../hooks/useRealtimeCasino';
import { apiRequest } from '../services/api';
import type { TransactionRecord } from '../types/casino';
import { formatChips, formatGameName, formatTimestamp } from '../utils/format';

export function DashboardPage() {
  const { profile } = useAuth();
  const { tables, loading: tablesLoading } = useRealtimeTables();
  const { entries: leaderboard } = useRealtimeLeaderboard(50);

  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      try {
        const res = await apiRequest<{ transactions: TransactionRecord[] }>('/api/players/history');
        if (active) {
          setTransactions(res.transactions.slice(0, 8));
        }
      } catch (err) {
        console.error('Failed to load dashboard history:', err);
      } finally {
        if (active) setHistoryLoading(false);
      }
    }
    if (profile) {
      void loadHistory();
    }
    return () => {
      active = false;
    };
  }, [profile?.balance, profile?.gamesPlayed, profile?.lastTransactionId]);

  if (!profile) return null;

  const myRankIdx = leaderboard.findIndex((e) => e.uid === profile.uid);
  const rankDisplay = myRankIdx >= 0 ? `#${myRankIdx + 1}` : 'Unranked';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
            Player Dashboard · {profile.playerId}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#F5EFE6]">
            Welcome back, {profile.fullName}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/tables"
            className="px-4 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-sm font-medium text-[#F5EFE6] transition-colors whitespace-nowrap"
          >
            Browse Tables
          </Link>
          <Link
            to="/games/blackjack"
            className="px-4 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-sm font-semibold text-[#F5EFE6] transition-colors whitespace-nowrap"
          >
            Play Now
          </Link>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="col-span-2 lg:col-span-2 rounded-xl border border-[#D4AF37]/30 bg-[#16161D] p-5">
          <p className="text-xs text-[#A8A29E]">Current Chip Balance</p>
          <p className="mt-2 font-mono-tabular text-3xl font-bold text-[#D4AF37]">
            {formatChips(profile.balance)}
          </p>
          <p className="mt-1 text-xs text-[#A8A29E]">Virtual Fest Chips</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#16161D] p-5">
          <p className="text-xs text-[#A8A29E]">Games Played</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#F5EFE6]">
            {profile.gamesPlayed}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#16161D] p-5">
          <p className="text-xs text-[#A8A29E]">Total Wins / Losses</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#F5EFE6]">
            {profile.wins} <span className="text-sm font-normal text-[#A8A29E]">/ {profile.losses}</span>
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#16161D] p-5">
          <p className="text-xs text-[#A8A29E]">Best Win Streak</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#F5EFE6]">
            {profile.bestStreak}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#16161D] p-5">
          <p className="text-xs text-[#A8A29E]">Leaderboard Rank</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#D4AF37] flex items-center gap-1.5">
            <Crown className="w-5 h-5" />
            {rankDisplay}
          </p>
        </div>
      </div>

      {/* Quick Access to Games */}
      <div>
        <h2 className="font-display text-2xl font-bold text-[#F5EFE6] mb-4">
          Quick Access Games
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link
            to="/games/blackjack"
            className="group rounded-xl border border-white/10 bg-[#16161D] hover:border-[#D4AF37]/40 p-6 transition-colors flex flex-col justify-between"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-[#F5EFE6]">Blackjack</h3>
                <p className="mt-1 text-sm text-[#A8A29E]">Hit or Stand to beat the dealer to 21.</p>
              </div>
              <Spade className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37] group-hover:translate-x-0.5 transition-transform">
              Open Table <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            to="/games/dice-duel"
            className="group rounded-xl border border-white/10 bg-[#16161D] hover:border-[#D4AF37]/40 p-6 transition-colors flex flex-col justify-between"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-[#F5EFE6]">Dice Duel</h3>
                <p className="mt-1 text-sm text-[#A8A29E]">Two dice head-to-head against the house.</p>
              </div>
              <Dice5 className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37] group-hover:translate-x-0.5 transition-transform">
              Roll Dice <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            to="/games/high-card"
            className="group rounded-xl border border-white/10 bg-[#16161D] hover:border-[#D4AF37]/40 p-6 transition-colors flex flex-col justify-between"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-[#F5EFE6]">High Card</h3>
                <p className="mt-1 text-sm text-[#A8A29E]">Instant single-card draw against the dealer.</p>
              </div>
              <Layers className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37] group-hover:translate-x-0.5 transition-transform">
              Draw Card <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </div>
      </div>

      {/* Bottom Grid: Available Tables & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Tables */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#16161D] p-6">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <h2 className="font-display text-xl font-bold text-[#F5EFE6]">
              Available Tables
            </h2>
            <Link to="/tables" className="text-xs font-semibold text-[#D4AF37] hover:underline">
              Manage Seats →
            </Link>
          </div>

          {tablesLoading ? (
            <div className="py-8 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-lg bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : tables.length === 0 ? (
            <p className="py-8 text-sm text-[#A8A29E]">No casino tables available right now.</p>
          ) : (
            <div className="divide-y divide-white/10 mt-2">
              {tables.map((tbl) => (
                <div key={tbl.tableId} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F5EFE6] truncate">{tbl.tableName}</p>
                    <p className="text-xs text-[#A8A29E]">
                      {formatGameName(tbl.gameType)} · Min {tbl.minBet} / Max {tbl.maxBet}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-tabular text-xs font-semibold text-[#F5EFE6]">
                      {tbl.occupiedPlayers}/{tbl.maxPlayers} seats
                    </p>
                    <p
                      className={`text-xs font-semibold ${
                        tbl.status === 'OPEN'
                          ? 'text-[#10B981]'
                          : tbl.status === 'FULL'
                          ? 'text-[#D4AF37]'
                          : 'text-[#EF4444]'
                      }`}
                    >
                      {tbl.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Transaction History */}
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#16161D] p-6">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <h2 className="font-display text-xl font-bold text-[#F5EFE6]">
              Recent Transaction History
            </h2>
            <Link to="/profile" className="text-xs font-semibold text-[#D4AF37] hover:underline">
              Full Ledger →
            </Link>
          </div>

          {historyLoading ? (
            <div className="py-8 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 rounded-lg bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <p className="py-8 text-sm text-[#A8A29E]">No transactions recorded yet.</p>
          ) : (
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-[#A8A29E]">
                    <th className="py-2.5 font-medium">Description</th>
                    <th className="py-2.5 font-medium text-right">Change</th>
                    <th className="py-2.5 font-medium text-right">Balance</th>
                    <th className="py-2.5 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {transactions.map((tx) => (
                    <tr key={tx.transactionId} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-3 text-[#F5EFE6]">{tx.description}</td>
                      <td
                        className={`py-3 px-2 font-mono-tabular text-right font-semibold whitespace-nowrap ${
                          tx.amount > 0
                            ? 'text-[#10B981]'
                            : tx.amount < 0
                            ? 'text-[#EF4444]'
                            : 'text-[#A8A29E]'
                        }`}
                      >
                        {tx.amount > 0 ? `+${formatChips(tx.amount)}` : formatChips(tx.amount)}
                      </td>
                      <td className="py-3 px-2 font-mono-tabular text-right text-[#D4AF37] whitespace-nowrap">
                        {formatChips(tx.newBalance)}
                      </td>
                      <td className="py-3 pl-2 text-right text-xs text-[#A8A29E] whitespace-nowrap">
                        {formatTimestamp(tx.createdAt)}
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
