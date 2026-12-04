import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck2, Loader2, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMascot } from '../context/MascotContext';
import { useToast } from '../context/ToastContext';
import { useRealtimeTables } from '../hooks/useRealtimeCasino';
import { apiRequest } from '../services/api';
import { formatChips, formatGameName } from '../utils/format';
import {
  firstRoastError,
  roastEmail,
  roastFutureDate,
  roastLength,
  roastNumberRange,
  roastPhone,
} from '../utils/formRoast';

interface VipReservation {
  id: string;
  guestName: string;
  email: string;
  phone: string;
  partySize: number;
  date: string;
  gameType: string;
}

export function TablesPage() {
  const { profile } = useAuth();
  const { sayDirect, setMood } = useMascot();
  const { showToast } = useToast();
  const { tables, loading, error } = useRealtimeTables();
  const [busyTableId, setBusyTableId] = useState<string | null>(null);
  const [filterGame, setFilterGame] = useState<'all' | 'blackjack' | 'dice-duel' | 'high-card'>('all');

  // VIP Table RSVP Form State (showcases empty, length, email, phone, number range, and past-date roasts)
  const [guestName, setGuestName] = useState(profile?.fullName || '');
  const [rsvpEmail, setRsvpEmail] = useState(profile?.email || '');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [partySize, setPartySize] = useState('2');
  const [rsvpDate, setRsvpDate] = useState('');
  const [rsvpGame, setRsvpGame] = useState<'blackjack' | 'dice-duel' | 'high-card'>('blackjack');
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [reservations, setReservations] = useState<VipReservation[]>([]);

  const handleJoin = async (tableId: string) => {
    if (!profile) {
      showToast('Please sign in to join a table.', 'info');
      return;
    }
    setBusyTableId(tableId);
    try {
      const res = await apiRequest<{ message: string }>('/api/tables/join', {
        method: 'POST',
        body: JSON.stringify({ tableId }),
      });
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to join table.', 'error');
    } finally {
      setBusyTableId(null);
    }
  };

  const handleLeave = async (tableId: string) => {
    if (!profile) return;
    setBusyTableId(tableId);
    try {
      const res = await apiRequest<{ message: string }>('/api/tables/leave', {
        method: 'POST',
        body: JSON.stringify({ tableId }),
      });
      showToast(res.message, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to leave table.', 'error');
    } finally {
      setBusyTableId(null);
    }
  };

  const filteredTables =
    filterGame === 'all' ? tables : tables.filter((t) => t.gameType === filterGame);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
            Live Floor Occupancy
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#F5EFE6]">
            Casino Tables
          </h1>
          <p className="mt-1 text-sm text-[#A8A29E]">
            Seat availability updates in real time as players join and leave tables.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#16161D] border border-white/10 self-start">
          {(['all', 'blackjack', 'dice-duel', 'high-card'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterGame(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filterGame === tab
                  ? 'bg-[#991B1B] text-[#F5EFE6]'
                  : 'text-[#A8A29E] hover:text-[#F5EFE6]'
              }`}
            >
              {tab === 'all' ? 'All Tables' : formatGameName(tab)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#DC2626]/40 bg-[#1B1214] p-4 text-sm text-[#FCA5A5]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 rounded-xl bg-[#16161D] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : filteredTables.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#16161D] p-12 text-center">
          <p className="text-sm text-[#A8A29E]">No casino tables match the selected filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredTables.map((tbl) => {
            const seats = Array.isArray(tbl.seatUids) ? tbl.seatUids : [];
            const isSeated = Boolean(profile && seats.includes(profile.uid));
            const availableSeats = Math.max(0, tbl.maxPlayers - tbl.occupiedPlayers);
            const isBusy = busyTableId === tbl.tableId;

            return (
              <div
                key={tbl.tableId}
                className="rounded-xl border border-white/10 bg-[#16161D] p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-[#D4AF37]">
                        {formatGameName(tbl.gameType)}
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-bold text-[#F5EFE6]">
                        {tbl.tableName}
                      </h2>
                    </div>

                    <span
                      className={`font-mono-tabular text-xs font-bold whitespace-nowrap ${
                        tbl.status === 'OPEN'
                          ? 'text-[#10B981]'
                          : tbl.status === 'FULL'
                          ? 'text-[#D4AF37]'
                          : 'text-[#EF4444]'
                      }`}
                    >
                      {tbl.status}
                    </span>
                  </div>

                  <dl className="grid grid-cols-3 gap-4 pt-3 border-t border-white/10 text-sm">
                    <div>
                      <dt className="text-xs text-[#A8A29E]">Occupied / Max</dt>
                      <dd className="mt-1 font-mono-tabular font-semibold text-[#F5EFE6] flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
                        {tbl.occupiedPlayers} / {tbl.maxPlayers}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#A8A29E]">Available Seats</dt>
                      <dd className="mt-1 font-mono-tabular font-semibold text-[#F5EFE6]">
                        {availableSeats}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#A8A29E]">Bet Limits</dt>
                      <dd className="mt-1 font-mono-tabular font-semibold text-[#D4AF37]">
                        {formatChips(tbl.minBet)}–{formatChips(tbl.maxBet)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  {profile ? (
                    isSeated ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleLeave(tbl.tableId)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#F5EFE6] transition-colors"
                        >
                          {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          Leave Seat
                        </button>
                        <Link
                          to={`/games/${tbl.gameType}`}
                          className="inline-flex items-center px-4 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-xs font-semibold text-[#F5EFE6] transition-colors"
                        >
                          Open Game Table →
                        </Link>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={isBusy || tbl.status !== 'OPEN'}
                          onClick={() => handleJoin(tbl.tableId)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-xs font-semibold text-[#F5EFE6] transition-colors"
                        >
                          {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          {tbl.status === 'OPEN'
                            ? 'Take a Seat'
                            : tbl.status === 'FULL'
                            ? 'Table Full'
                            : 'Table Closed'}
                        </button>
                        <Link
                          to={`/games/${tbl.gameType}`}
                          className="text-xs font-medium text-[#A8A29E] hover:text-[#F5EFE6] transition-colors"
                        >
                          Go to {formatGameName(tbl.gameType)} →
                        </Link>
                      </>
                    )
                  ) : (
                    <Link
                      to="/login"
                      className="inline-flex items-center px-4 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-xs font-semibold text-[#F5EFE6] transition-colors"
                    >
                      Sign In to Join Table
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {/* VIP Table RSVP Form (Roast My Form showcase: empty, length, email, phone, range, past date) */}
      <section className="rounded-xl border border-white/10 bg-[#16161D] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
              Festival Group Seating
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#F5EFE6]">
              VIP Table RSVP
            </h2>
            <p className="mt-1 text-xs text-[#A8A29E]">
              Reserve seats for your dorm squad at any Fest Casino Night table (play-money seating only).
            </p>
          </div>
          <CalendarCheck2 className="w-6 h-6 text-[#D4AF37] shrink-0" />
        </div>

        {rsvpError && (
          <div className="rounded-lg border border-[#DC2626]/40 bg-[#1B1214] p-3.5 text-sm text-[#FCA5A5]">
            {rsvpError}
          </div>
        )}

        <form
          noValidate
          onSubmit={(e: React.FormEvent) => {
            e.preventDefault();
            const check = firstRoastError([
              roastLength(guestName, 'your squad lead name', 2, 60),
              roastEmail(rsvpEmail),
              roastPhone(rsvpPhone),
              roastNumberRange(partySize, 'party size', 1, 8),
              roastFutureDate(rsvpDate, 'reservation date'),
            ]);
            if (check) {
              setRsvpError(check);
              sayDirect(check, 'SMUG');
              return;
            }

            setRsvpError(null);
            const nextRsvp: VipReservation = {
              id: `rsvp_${Date.now()}`,
              guestName: guestName.trim(),
              email: rsvpEmail.trim(),
              phone: rsvpPhone.trim(),
              partySize: Number(partySize),
              date: rsvpDate,
              gameType: rsvpGame,
            };
            setReservations((prev) => [nextRsvp, ...prev]);
            sayDirect(
              `Flawless RSVP, ${nextRsvp.guestName}! ${nextRsvp.partySize} VIP seats reserved for ${formatGameName(rsvpGame)}.`,
              'HAPPY'
            );
            showToast('VIP table seats reserved!', 'success');
            setRsvpPhone('');
          }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label htmlFor="rsvp-name" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
              Squad Lead Name
            </label>
            <input
              id="rsvp-name"
              type="text"
              value={guestName}
              onChange={(e) => {
                setGuestName(e.target.value);
                if (rsvpError) {
                  const errMsg = firstRoastError([
                    roastLength(e.target.value, 'your squad lead name', 2, 60),
                    roastEmail(rsvpEmail),
                    roastPhone(rsvpPhone),
                    roastNumberRange(partySize, 'party size', 1, 8),
                    roastFutureDate(rsvpDate, 'reservation date'),
                  ]);
                  setRsvpError(errMsg);
                  setMood(errMsg ? 'SMUG' : 'HAPPY');
                }
              }}
              placeholder="Aarav Sharma"
              className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label htmlFor="rsvp-email" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
              College Email
            </label>
            <input
              id="rsvp-email"
              type="email"
              value={rsvpEmail}
              onChange={(e) => {
                setRsvpEmail(e.target.value);
                if (rsvpError) {
                  const errMsg = firstRoastError([
                    roastLength(guestName, 'your squad lead name', 2, 60),
                    roastEmail(e.target.value),
                    roastPhone(rsvpPhone),
                    roastNumberRange(partySize, 'party size', 1, 8),
                    roastFutureDate(rsvpDate, 'reservation date'),
                  ]);
                  setRsvpError(errMsg);
                  setMood(errMsg ? 'SMUG' : 'HAPPY');
                }
              }}
              placeholder="student@college.edu"
              className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label htmlFor="rsvp-phone" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
              Mobile Number
            </label>
            <input
              id="rsvp-phone"
              type="tel"
              value={rsvpPhone}
              onChange={(e) => {
                setRsvpPhone(e.target.value);
                if (rsvpError) {
                  const errMsg = firstRoastError([
                    roastLength(guestName, 'your squad lead name', 2, 60),
                    roastEmail(rsvpEmail),
                    roastPhone(e.target.value),
                    roastNumberRange(partySize, 'party size', 1, 8),
                    roastFutureDate(rsvpDate, 'reservation date'),
                  ]);
                  setRsvpError(errMsg);
                  setMood(errMsg ? 'SMUG' : 'HAPPY');
                }
              }}
              placeholder="9876543210"
              className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label htmlFor="rsvp-party" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
              Party Size (1–8 seats)
            </label>
            <input
              id="rsvp-party"
              type="text"
              inputMode="numeric"
              value={partySize}
              onChange={(e) => {
                setPartySize(e.target.value);
                if (rsvpError) {
                  const errMsg = firstRoastError([
                    roastLength(guestName, 'your squad lead name', 2, 60),
                    roastEmail(rsvpEmail),
                    roastPhone(rsvpPhone),
                    roastNumberRange(e.target.value, 'party size', 1, 8),
                    roastFutureDate(rsvpDate, 'reservation date'),
                  ]);
                  setRsvpError(errMsg);
                  setMood(errMsg ? 'SMUG' : 'HAPPY');
                }
              }}
              placeholder="2"
              className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label htmlFor="rsvp-date" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
              Reservation Date
            </label>
            <input
              id="rsvp-date"
              type="date"
              value={rsvpDate}
              onChange={(e) => {
                setRsvpDate(e.target.value);
                if (rsvpError) {
                  const errMsg = firstRoastError([
                    roastLength(guestName, 'your squad lead name', 2, 60),
                    roastEmail(rsvpEmail),
                    roastPhone(rsvpPhone),
                    roastNumberRange(partySize, 'party size', 1, 8),
                    roastFutureDate(e.target.value, 'reservation date'),
                  ]);
                  setRsvpError(errMsg);
                  setMood(errMsg ? 'SMUG' : 'HAPPY');
                }
              }}
              className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label htmlFor="rsvp-game" className="block text-xs font-medium text-[#F5EFE6] mb-1.5">
              Preferred Game
            </label>
            <select
              id="rsvp-game"
              value={rsvpGame}
              onChange={(e) =>
                setRsvpGame(e.target.value as 'blackjack' | 'dice-duel' | 'high-card')
              }
              className="w-full rounded-lg border border-white/12 bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
            >
              <option value="blackjack">Blackjack</option>
              <option value="dice-duel">Dice Duel</option>
              <option value="high-card">High Card</option>
            </select>
          </div>

          <div className="md:col-span-2 lg:col-span-3 flex items-center justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-sm font-semibold text-[#F5EFE6] transition-colors"
            >
              Confirm VIP RSVP
            </button>
          </div>
        </form>

        {reservations.length > 0 && (
          <div className="pt-4 border-t border-white/10 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              Confirmed VIP Seat Requests
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {reservations.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-[#10B981]/30 bg-[#0D211A]/60 px-4 py-3 text-xs text-[#F5EFE6] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold">
                      {r.guestName} · {r.partySize} seat{r.partySize === 1 ? '' : 's'}
                    </p>
                    <p className="text-[#A8A29E]">
                      {formatGameName(r.gameType)} · {r.date}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#10B981] font-bold">
                    CONFIRMED
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
