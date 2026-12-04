import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, RefreshCw } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import type {
  CasinoTable,
  GameRecord,
  GameType,
  TransactionRecord,
  UserProfile,
} from '../types/casino';
import { formatChips, formatGameName, formatTimestamp } from '../utils/format';

interface AdminStats {
  totalUsers: number;
  activePlayers: number;
  suspendedPlayers: number;
  totalChipsInCirculation: number;
  totalGamesPlayed: number;
  totalTables: number;
  totalCapacity: number;
  totalOccupied: number;
}

export function AdminDashboardPage() {
  const { showToast, confirm } = useToast();

  const [tab, setTab] = useState<'tables' | 'players' | 'activity'>('tables');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [tables, setTables] = useState<CasinoTable[]>([]);
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [recentGames, setRecentGames] = useState<GameRecord[]>([]);
  const [recentTx, setRecentTx] = useState<TransactionRecord[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create table form
  const [tableName, setTableName] = useState('');
  const [gameType, setGameType] = useState<GameType>('blackjack');
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [minBet, setMinBet] = useState(10);
  const [maxBet, setMaxBet] = useState(500);
  const [creatingTable, setCreatingTable] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, playersRes] = await Promise.all([
        apiRequest<{
          stats: AdminStats;
          tables: CasinoTable[];
          recentGames: GameRecord[];
          recentTransactions: TransactionRecord[];
        }>('/api/admin/dashboard'),
        apiRequest<{ players: UserProfile[] }>('/api/admin/players'),
      ]);
      setStats(dash.stats);
      setTables(dash.tables);
      setRecentGames(dash.recentGames);
      setRecentTx(dash.recentTransactions);
      setPlayers(playersRes.players);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin console.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tableName.trim().length < 2) {
      showToast('Table name must be at least 2 characters.', 'error');
      return;
    }
    setCreatingTable(true);
    try {
      await apiRequest('/api/admin/tables', {
        method: 'POST',
        body: JSON.stringify({
          tableName: tableName.trim(),
          gameType,
          maxPlayers: Number(maxPlayers),
          minBet: Number(minBet),
          maxBet: Number(maxBet),
        }),
      });
      showToast('New casino table created.', 'success');
      setTableName('');
      await loadAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create table.', 'error');
    } finally {
      setCreatingTable(false);
    }
  };

  const handleToggleTableStatus = async (tbl: CasinoTable) => {
    const nextStatus = tbl.status === 'CLOSED' ? 'OPEN' : 'CLOSED';
    setBusyId(tbl.tableId);
    try {
      await apiRequest(`/api/admin/tables/${tbl.tableId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast(`Table ${tbl.tableName} is now ${nextStatus}.`, 'success');
      await loadAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update table.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePlayerStatus = async (player: UserProfile) => {
    const nextStatus = player.status === 'active' ? 'suspended' : 'active';
    const accepted = await confirm({
      title: nextStatus === 'suspended' ? 'Suspend Player Account' : 'Reactivate Player Account',
      message:
        nextStatus === 'suspended'
          ? `Suspend ${player.fullName} (${player.playerId})? They will be blocked from playing games or joining tables.`
          : `Reactivate ${player.fullName} (${player.playerId}) so they can resume playing?`,
      confirmLabel: nextStatus === 'suspended' ? 'Suspend Account' : 'Activate Account',
      destructive: nextStatus === 'suspended',
    });
    if (!accepted) return;

    setBusyId(player.uid);
    try {
      await apiRequest(`/api/admin/players/${player.uid}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast(`Player ${player.fullName} marked ${nextStatus}.`, 'success');
      await loadAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update player status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetChips = async (player: UserProfile) => {
    const accepted = await confirm({
      title: 'Reset Virtual Chip Balance',
      message: `Reset ${player.fullName}'s balance from ${formatChips(player.balance)} to 1,000 virtual chips? This will record an ADMIN_RESET ledger entry.`,
      confirmLabel: 'Reset to 1,000 Chips',
    });
    if (!accepted) return;

    setBusyId(player.uid);
    try {
      await apiRequest(`/api/admin/players/${player.uid}/status`, {
        method: 'PUT',
        body: JSON.stringify({ resetBalance: 1000 }),
      });
      showToast(`Reset ${player.fullName}'s balance to 1,000 chips.`, 'success');
      await loadAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to reset chip balance.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
            Festival Operations
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#F5EFE6]">
            Administrator Console
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadAdminData()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#F5EFE6] transition-colors self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {/* KPI Metrics */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-xl border border-white/10 bg-[#16161D] p-5">
            <p className="text-xs text-[#A8A29E]">Registered Users</p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#F5EFE6]">
              {stats.totalUsers}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#16161D] p-5">
            <p className="text-xs text-[#A8A29E]">Active Players</p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#10B981]">
              {stats.activePlayers}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#16161D] p-5">
            <p className="text-xs text-[#A8A29E]">Chips in Circulation</p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#D4AF37]">
              {formatChips(stats.totalChipsInCirculation)}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#16161D] p-5">
            <p className="text-xs text-[#A8A29E]">Table Occupancy</p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#F5EFE6]">
              {stats.totalOccupied} / {stats.totalCapacity}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#16161D] p-5">
            <p className="text-xs text-[#A8A29E]">Total Rounds Played</p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#F5EFE6]">
              {stats.totalGamesPlayed}
            </p>
          </div>
        </div>
      )}

      {/* Section Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#16161D] border border-white/10">
        <button
          type="button"
          onClick={() => setTab('tables')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            tab === 'tables' ? 'bg-[#991B1B] text-[#F5EFE6]' : 'text-[#A8A29E] hover:text-[#F5EFE6]'
          }`}
        >
          Tables ({tables.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('players')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            tab === 'players' ? 'bg-[#991B1B] text-[#F5EFE6]' : 'text-[#A8A29E] hover:text-[#F5EFE6]'
          }`}
        >
          Players ({players.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('activity')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            tab === 'activity'
              ? 'bg-[#991B1B] text-[#F5EFE6]'
              : 'text-[#A8A29E] hover:text-[#F5EFE6]'
          }`}
        >
          Activity & Ledger
        </button>
      </div>

      {/* Tab 1: Tables Management */}
      {tab === 'tables' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleCreateTable}
            className="lg:col-span-4 rounded-xl border border-white/10 bg-[#16161D] p-6 space-y-4 self-start"
          >
            <h2 className="font-display text-xl font-bold text-[#F5EFE6]">Create Casino Table</h2>

            <div>
              <label htmlFor="adm-tbl-name" className="block text-xs font-medium text-[#A8A29E] mb-1">
                Table Name
              </label>
              <input
                id="adm-tbl-name"
                type="text"
                required
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
                placeholder="Midnight VIP Lounge"
                className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3 py-2 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label htmlFor="adm-tbl-game" className="block text-xs font-medium text-[#A8A29E] mb-1">
                Game Type
              </label>
              <select
                id="adm-tbl-game"
                value={gameType}
                onChange={(e) => setGameType(e.target.value as GameType)}
                className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3 py-2 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="blackjack">Blackjack</option>
                <option value="dice-duel">Dice Duel</option>
                <option value="high-card">High Card</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="adm-max-p" className="block text-xs text-[#A8A29E] mb-1">
                  Seats
                </label>
                <input
                  id="adm-max-p"
                  type="number"
                  min={1}
                  max={20}
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3 py-2 font-mono-tabular text-sm text-[#F5EFE6]"
                />
              </div>
              <div>
                <label htmlFor="adm-min-b" className="block text-xs text-[#A8A29E] mb-1">
                  Min Bet
                </label>
                <input
                  id="adm-min-b"
                  type="number"
                  min={1}
                  value={minBet}
                  onChange={(e) => setMinBet(Number(e.target.value))}
                  className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3 py-2 font-mono-tabular text-sm text-[#F5EFE6]"
                />
              </div>
              <div>
                <label htmlFor="adm-max-b" className="block text-xs text-[#A8A29E] mb-1">
                  Max Bet
                </label>
                <input
                  id="adm-max-b"
                  type="number"
                  min={1}
                  value={maxBet}
                  onChange={(e) => setMaxBet(Number(e.target.value))}
                  className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3 py-2 font-mono-tabular text-sm text-[#F5EFE6]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingTable}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-60 text-sm font-semibold text-[#F5EFE6] transition-colors"
            >
              {creatingTable ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Table
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl border border-white/10 bg-[#16161D] p-6">
            <h2 className="font-display text-xl font-bold text-[#F5EFE6] pb-4 border-b border-white/10">
              Active Floor Tables
            </h2>
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-[#A8A29E]">
                    <th className="py-2.5 font-medium">Table Name</th>
                    <th className="py-2.5 font-medium">Game</th>
                    <th className="py-2.5 font-medium text-right">Occupancy</th>
                    <th className="py-2.5 font-medium text-right">Limits</th>
                    <th className="py-2.5 font-medium text-right">Status</th>
                    <th className="py-2.5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {tables.map((tbl) => (
                    <tr key={tbl.tableId}>
                      <td className="py-3 pr-3 font-semibold text-[#F5EFE6]">{tbl.tableName}</td>
                      <td className="py-3 px-2 text-[#A8A29E]">{formatGameName(tbl.gameType)}</td>
                      <td className="py-3 px-2 font-mono-tabular text-right text-[#F5EFE6]">
                        {tbl.occupiedPlayers}/{tbl.maxPlayers}
                      </td>
                      <td className="py-3 px-2 font-mono-tabular text-right text-[#D4AF37]">
                        {tbl.minBet}–{tbl.maxBet}
                      </td>
                      <td
                        className={`py-3 px-2 font-mono-tabular text-right text-xs font-bold ${
                          tbl.status === 'OPEN'
                            ? 'text-[#10B981]'
                            : tbl.status === 'FULL'
                            ? 'text-[#D4AF37]'
                            : 'text-[#EF4444]'
                        }`}
                      >
                        {tbl.status}
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <button
                          type="button"
                          disabled={busyId === tbl.tableId}
                          onClick={() => handleToggleTableStatus(tbl)}
                          className="px-3 py-1.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#F5EFE6]"
                        >
                          {tbl.status === 'CLOSED' ? 'Reopen' : 'Close'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Players Management */}
      {tab === 'players' && (
        <div className="rounded-xl border border-white/10 bg-[#16161D] p-6">
          <h2 className="font-display text-xl font-bold text-[#F5EFE6] pb-4 border-b border-white/10">
            Registered Players
          </h2>
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#A8A29E]">
                  <th className="py-2.5 font-medium">Player</th>
                  <th className="py-2.5 font-medium">ID</th>
                  <th className="py-2.5 font-medium">Status</th>
                  <th className="py-2.5 font-medium text-right">Games / Wins</th>
                  <th className="py-2.5 font-medium text-right">Balance</th>
                  <th className="py-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {players.map((p) => (
                  <tr key={p.uid}>
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-[#F5EFE6]">{p.fullName}</p>
                      <p className="text-xs text-[#A8A29E]">{p.email}</p>
                    </td>
                    <td className="py-3 px-2 font-mono-tabular text-xs text-[#A8A29E]">
                      {p.playerId}
                    </td>
                    <td
                      className={`py-3 px-2 font-mono-tabular text-xs font-bold ${
                        p.status === 'active' ? 'text-[#10B981]' : 'text-[#EF4444]'
                      }`}
                    >
                      {p.status.toUpperCase()}
                    </td>
                    <td className="py-3 px-2 font-mono-tabular text-right text-[#F5EFE6]">
                      {p.gamesPlayed} / {p.wins}
                    </td>
                    <td className="py-3 px-2 font-mono-tabular text-right font-bold text-[#D4AF37]">
                      {formatChips(p.balance)}
                    </td>
                    <td className="py-3 pl-2 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={busyId === p.uid}
                        onClick={() => handleResetChips(p)}
                        className="px-2.5 py-1.5 rounded-md border border-[#D4AF37]/40 bg-[#D4AF37]/10 hover:bg-[#D4AF37]/20 text-xs font-semibold text-[#D4AF37]"
                      >
                        Reset 1,000
                      </button>
                      <button
                        type="button"
                        disabled={busyId === p.uid}
                        onClick={() => handleTogglePlayerStatus(p)}
                        className="px-2.5 py-1.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#F5EFE6]"
                      >
                        {p.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Activity & Ledger */}
      {tab === 'activity' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-xl border border-white/10 bg-[#16161D] p-6">
            <h2 className="font-display text-xl font-bold text-[#F5EFE6] pb-4 border-b border-white/10">
              Recent Game Rounds
            </h2>
            {recentGames.length === 0 ? (
              <p className="py-8 text-sm text-[#A8A29E]">No games played yet.</p>
            ) : (
              <div className="divide-y divide-white/10 mt-2">
                {recentGames.map((g) => (
                  <div key={g.gameId} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#F5EFE6]">
                        {g.playerId} · {formatGameName(g.gameType)}
                      </p>
                      <p className="text-xs text-[#A8A29E] truncate">{g.summary}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono-tabular text-xs font-bold ${
                          g.result === 'WIN'
                            ? 'text-[#10B981]'
                            : g.result === 'LOSS'
                            ? 'text-[#EF4444]'
                            : 'text-[#D4AF37]'
                        }`}
                      >
                        {g.result} ({formatChips(g.betAmount)})
                      </p>
                      <p className="text-xs text-[#A8A29E]">{formatTimestamp(g.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-[#16161D] p-6">
            <h2 className="font-display text-xl font-bold text-[#F5EFE6] pb-4 border-b border-white/10">
              Recent Chip Ledger
            </h2>
            {recentTx.length === 0 ? (
              <p className="py-8 text-sm text-[#A8A29E]">No transactions recorded yet.</p>
            ) : (
              <div className="divide-y divide-white/10 mt-2">
                {recentTx.map((tx) => (
                  <div key={tx.transactionId} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#F5EFE6]">{tx.playerId}</p>
                      <p className="text-xs text-[#A8A29E] truncate">{tx.description}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono-tabular text-xs font-bold ${
                          tx.amount > 0
                            ? 'text-[#10B981]'
                            : tx.amount < 0
                            ? 'text-[#EF4444]'
                            : 'text-[#A8A29E]'
                        }`}
                      >
                        {tx.amount > 0 ? `+${formatChips(tx.amount)}` : formatChips(tx.amount)} →{' '}
                        {formatChips(tx.newBalance)}
                      </p>
                      <p className="text-xs text-[#A8A29E]">{formatTimestamp(tx.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
