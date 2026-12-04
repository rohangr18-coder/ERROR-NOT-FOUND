import { Award, Crown, Medal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRealtimeLeaderboard } from '../hooks/useRealtimeCasino';
import { formatChips } from '../utils/format';

export function LeaderboardPage() {
  const { profile } = useAuth();
  const { entries, loading, error } = useRealtimeLeaderboard(10);

  const topThree = entries.slice(0, 3);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="pb-6 border-b border-white/10">
        <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
          Live Standings
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#F5EFE6]">
          Festival Top 10 Leaderboard
        </h1>
        <p className="mt-1 text-sm text-[#A8A29E]">
          Rankings update automatically whenever virtual chip balances change.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-[#DC2626]/40 bg-[#1B1214] p-4 text-sm text-[#FCA5A5]">
          {error}
        </div>
      )}

      {/* Top 3 Podium Cards */}
      {!loading && topThree.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {topThree.map((player, idx) => {
            const isFirst = idx === 0;
            const isSecond = idx === 1;
            const accentColor = isFirst
              ? 'border-[#D4AF37]/50 bg-[#1B1810]'
              : isSecond
              ? 'border-white/25 bg-[#191921]'
              : 'border-[#CD7F32]/40 bg-[#1B1512]';
            const rankText = isFirst ? '1st Place' : isSecond ? '2nd Place' : '3rd Place';
            const Icon = isFirst ? Crown : isSecond ? Award : Medal;
            const iconColor = isFirst
              ? 'text-[#D4AF37]'
              : isSecond
              ? 'text-[#E7DEC8]'
              : 'text-[#CD7F32]';

            return (
              <div
                key={player.uid}
                className={`rounded-xl border p-6 flex flex-col justify-between ${accentColor}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold uppercase tracking-wider ${iconColor}`}>
                    {rankText}
                  </span>
                  <Icon className={`w-5 h-5 ${iconColor}`} />
                </div>
                <div className="mt-5">
                  <h2 className="font-display text-2xl font-bold text-[#F5EFE6] truncate">
                    {player.fullName}
                  </h2>
                  <p className="mt-1 font-mono-tabular text-xs text-[#A8A29E]">
                    {player.playerId} · {player.wins} wins / {player.gamesPlayed} games
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-white/10">
                  <p className="text-xs text-[#A8A29E]">Chip Stack</p>
                  <p className="mt-1 font-mono-tabular text-2xl font-bold text-[#D4AF37]">
                    {formatChips(player.balance)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Top 10 Table */}
      <div className="rounded-xl border border-white/10 bg-[#16161D] p-6">
        {loading ? (
          <div className="py-10 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-11 rounded-lg bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#A8A29E]">
            No players have registered for Fest Casino Night yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#A8A29E]">
                  <th className="py-3 font-medium">Rank</th>
                  <th className="py-3 font-medium">Player Name</th>
                  <th className="py-3 font-medium">Player ID</th>
                  <th className="py-3 font-medium text-right">Games Played</th>
                  <th className="py-3 font-medium text-right">Wins</th>
                  <th className="py-3 font-medium text-right">Chip Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {entries.map((entry, idx) => {
                  const isMe = profile?.uid === entry.uid;
                  return (
                    <tr
                      key={entry.uid}
                      className={isMe ? 'bg-[#D4AF37]/10' : 'hover:bg-white/[0.02]'}
                    >
                      <td
                        className={`py-3.5 pr-3 font-mono-tabular font-bold ${
                          idx === 0
                            ? 'text-[#D4AF37]'
                            : idx === 1
                            ? 'text-[#E7DEC8]'
                            : idx === 2
                            ? 'text-[#CD7F32]'
                            : 'text-[#A8A29E]'
                        }`}
                      >
                        #{idx + 1}
                      </td>
                      <td className="py-3.5 px-2 font-semibold text-[#F5EFE6]">
                        {entry.fullName}
                        {isMe && (
                          <span className="ml-2 text-xs font-normal text-[#D4AF37]">(You)</span>
                        )}
                      </td>
                      <td className="py-3.5 px-2 font-mono-tabular text-xs text-[#A8A29E]">
                        {entry.playerId}
                      </td>
                      <td className="py-3.5 px-2 font-mono-tabular text-right text-[#F5EFE6]">
                        {entry.gamesPlayed}
                      </td>
                      <td className="py-3.5 px-2 font-mono-tabular text-right text-[#F5EFE6]">
                        {entry.wins}
                      </td>
                      <td className="py-3.5 pl-2 font-mono-tabular text-right font-bold text-[#D4AF37]">
                        {formatChips(entry.balance)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
