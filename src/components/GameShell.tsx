import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useRealtimeTables } from '../hooks/useRealtimeCasino';
import { apiRequest } from '../services/api';
import type { GameType, TransactionRecord } from '../types/casino';
import { formatChips, formatTimestamp } from '../utils/format';

interface GameShellProps {
  gameType: GameType;
  title: string;
  subtitle: string;
  rules: string[];
  tableId: string;
  onTableChange: (id: string) => void;
  betAmount: number;
  onBetChange: (amount: number) => void;
  betDisabled?: boolean;
  children: React.ReactNode;
}

const QUICK_CHIPS = [10, 25, 50, 100, 250, 500];

export function GameShell({
  gameType,
  title,
  subtitle,
  rules,
  tableId,
  onTableChange,
  betAmount,
  onBetChange,
  betDisabled = false,
  children,
}: GameShellProps) {
  const { profile } = useAuth();
  const { tables } = useRealtimeTables();
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);

  const matchingTables = tables.filter((t) => t.gameType === gameType && t.status !== 'CLOSED');
  const activeTable = matchingTables.find((t) => t.tableId === tableId) || matchingTables[0];

  useEffect(() => {
    if (activeTable && activeTable.tableId !== tableId) {
      onTableChange(activeTable.tableId);
    }
  }, [activeTable, tableId, onTableChange]);

  useEffect(() => {
    let mounted = true;
    async function fetchTx() {
      try {
        const res = await apiRequest<{ transactions: TransactionRecord[] }>('/api/players/history');
        if (mounted) setTransactions(res.transactions.slice(0, 6));
      } catch {
        // ignore transient errors
      }
    }
    if (profile) void fetchTx();
    return () => {
      mounted = false;
    };
  }, [profile?.balance, profile?.gamesPlayed]);

  const tabClass = ({ isActive }: { isActive: boolean }) =>
    `px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
      isActive
        ? 'bg-[#991B1B] text-[#F5EFE6]'
        : 'text-[#A8A29E] hover:text-[#F5EFE6] hover:bg-white/5'
    }`;

  const minBet = activeTable?.minBet ?? 10;
  const maxBet = activeTable?.maxBet ?? 1000;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Game Lounge Switcher & Balance */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F5EFE6]">{title}</h1>
          <p className="mt-1 text-sm text-[#A8A29E]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#16161D] border border-white/10">
            <NavLink to="/games/blackjack" className={tabClass}>
              Blackjack
            </NavLink>
            <NavLink to="/games/dice-duel" className={tabClass}>
              Dice Duel
            </NavLink>
            <NavLink to="/games/high-card" className={tabClass}>
              High Card
            </NavLink>
          </div>

          <div className="rounded-lg border border-[#D4AF37]/30 bg-[#16161D] px-4 py-2">
            <span className="text-xs text-[#A8A29E] mr-2">Balance:</span>
            <span className="font-mono-tabular text-sm font-bold text-[#D4AF37]">
              {formatChips(profile?.balance)} Chips
            </span>
          </div>
        </div>
      </div>

      {/* Main Arena + Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left/Center: Interactive Felt Table */}
        <div className="lg:col-span-8 space-y-6">{children}</div>

        {/* Right Column: Wager & Rules */}
        <div className="lg:col-span-4 space-y-6">
          {/* Bet Configuration */}
          <div className="rounded-xl border border-white/10 bg-[#16161D] p-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-[#F5EFE6]">Wager & Table</h2>

            {matchingTables.length > 0 && (
              <div>
                <label htmlFor="game-table-select" className="block text-xs font-medium text-[#A8A29E] mb-1.5">
                  Active Table
                </label>
                <select
                  id="game-table-select"
                  disabled={betDisabled}
                  value={activeTable?.tableId || tableId}
                  onChange={(e) => onTableChange(e.target.value)}
                  className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3 py-2 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37] disabled:opacity-50"
                >
                  {matchingTables.map((t) => (
                    <option key={t.tableId} value={t.tableId}>
                      {t.tableName} ({t.minBet}–{t.maxBet} chips)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="bet-input" className="text-xs font-medium text-[#A8A29E]">
                  Virtual Chip Bet
                </label>
                <span className="font-mono-tabular text-xs text-[#A8A29E]">
                  Limits: {minBet}–{formatChips(maxBet)}
                </span>
              </div>
              <input
                id="bet-input"
                type="number"
                disabled={betDisabled}
                min={minBet}
                max={Math.min(maxBet, profile?.balance ?? maxBet)}
                value={betAmount}
                onChange={(e) => onBetChange(Math.max(1, Math.floor(Number(e.target.value) || 0)))}
                className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 font-mono-tabular text-base font-semibold text-[#D4AF37] focus:outline-none focus:border-[#D4AF37] disabled:opacity-50"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {QUICK_CHIPS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={betDisabled || amt < minBet || amt > maxBet || (profile?.balance ?? 0) < amt}
                  onClick={() => onBetChange(amt)}
                  className={`py-2 rounded-lg border font-mono-tabular text-xs font-semibold transition-colors disabled:opacity-35 ${
                    betAmount === amt
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                      : 'border-white/10 bg-[#0B0B0E] text-[#F5EFE6] hover:border-white/25'
                  }`}
                >
                  {amt}
                </button>
              ))}
            </div>
          </div>

          {/* Rules */}
          <div className="rounded-xl border border-white/10 bg-[#16161D] p-6">
            <h2 className="font-display text-lg font-bold text-[#F5EFE6]">How to Play</h2>
            <ul className="mt-3 space-y-2 text-xs text-[#A8A29E] leading-relaxed list-disc pl-4">
              {rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="rounded-xl border border-white/10 bg-[#16161D] p-6">
        <h2 className="font-display text-xl font-bold text-[#F5EFE6] pb-3 border-b border-white/10">
          Recent Chip Transactions
        </h2>
        {transactions.length === 0 ? (
          <p className="py-6 text-sm text-[#A8A29E]">No transactions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#A8A29E]">
                  <th className="py-2 font-medium">Description</th>
                  <th className="py-2 font-medium text-right">Net</th>
                  <th className="py-2 font-medium text-right">New Balance</th>
                  <th className="py-2 font-medium text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {transactions.map((tx) => (
                  <tr key={tx.transactionId}>
                    <td className="py-2.5 pr-3 text-[#F5EFE6]">{tx.description}</td>
                    <td
                      className={`py-2.5 px-2 font-mono-tabular text-right font-semibold whitespace-nowrap ${
                        tx.amount > 0
                          ? 'text-[#10B981]'
                          : tx.amount < 0
                          ? 'text-[#EF4444]'
                          : 'text-[#A8A29E]'
                      }`}
                    >
                      {tx.amount > 0 ? `+${formatChips(tx.amount)}` : formatChips(tx.amount)}
                    </td>
                    <td className="py-2.5 px-2 font-mono-tabular text-right text-[#D4AF37] whitespace-nowrap">
                      {formatChips(tx.newBalance)}
                    </td>
                    <td className="py-2.5 pl-2 text-right text-xs text-[#A8A29E] whitespace-nowrap">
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
  );
}
