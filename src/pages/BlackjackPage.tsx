import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { GameShell } from '../components/GameShell';
import { PlayingCardView } from '../components/PlayingCardView';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import type { BlackjackRoundState } from '../types/casino';
import { createRequestId, formatChips } from '../utils/format';

export function BlackjackPage() {
  const { profile, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [tableId, setTableId] = useState('tbl_bj_royal');
  const [betAmount, setBetAmount] = useState(50);
  const [round, setRound] = useState<BlackjackRoundState | null>(null);
  const [busy, setBusy] = useState(false);

  const handleDeal = async () => {
    if (!profile) return;
    if (betAmount <= 0 || betAmount > profile.balance) {
      showToast('Enter a valid wager within your current chip balance.', 'error');
      return;
    }

    setBusy(true);
    try {
      const res = await apiRequest<BlackjackRoundState>('/api/games/blackjack/start', {
        method: 'POST',
        body: JSON.stringify({
          betAmount,
          tableId,
          requestId: createRequestId(),
        }),
      });
      setRound(res);
      if (res.status === 'SETTLED') {
        await refreshProfile();
        if (res.result === 'WIN') showToast(`Blackjack win! +${formatChips(res.netDelta)} chips`, 'success');
        else if (res.result === 'LOSS') showToast(`Dealer wins (${res.summary})`, 'error');
        else showToast('Push! Your wager was returned.', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start Blackjack round.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (action: 'hit' | 'stand') => {
    if (!round || round.status !== 'ACTIVE') return;
    setBusy(true);
    try {
      const res = await apiRequest<BlackjackRoundState>('/api/games/blackjack/action', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: round.sessionId,
          action,
        }),
      });
      setRound(res);
      if (res.status === 'SETTLED') {
        await refreshProfile();
        if (res.result === 'WIN') {
          showToast(`You won! +${formatChips(res.netDelta)} net chips.`, 'success');
        } else if (res.result === 'LOSS') {
          showToast(`Round lost (-${formatChips(res.betAmount)} chips).`, 'error');
        } else {
          showToast('Push! Original bet returned.', 'info');
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const isPlaying = round?.status === 'ACTIVE';
  const isSettled = round?.status === 'SETTLED';

  return (
    <GameShell
      gameType="blackjack"
      title="Blackjack"
      subtitle="Reach 21 or beat the dealer's hand without going over."
      tableId={tableId}
      onTableChange={setTableId}
      betAmount={betAmount}
      onBetChange={setBetAmount}
      betDisabled={isPlaying || busy}
      rules={[
        'Player and dealer each start with two cards; one dealer card remains hidden.',
        'Choose Hit to draw another card or Stand to hold your current total.',
        'Dealer draws until reaching at least 17.',
        'Winning pays 2x your original bet (stake returned + equal profit). Ties return your stake.',
      ]}
    >
      <div className="rounded-xl border border-[#D4AF37]/25 bg-[radial-gradient(ellipse_at_top,_rgba(153,27,27,0.22)_0%,_rgba(17,17,22,1)_70%)] p-6 sm:p-8 space-y-8 min-h-[460px] flex flex-col justify-between">
        {/* Dealer Zone */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-widest uppercase text-[#A8A29E]">
              Dealer Hand
            </span>
            <span className="font-mono-tabular text-sm font-semibold text-[#F5EFE6]">
              {round
                ? isSettled
                  ? `Total: ${round.dealerTotal}`
                  : 'Showing 1 card'
                : 'Waiting for deal'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 min-h-[120px]">
            {!round ? (
              <div className="flex gap-3 opacity-35">
                <PlayingCardView hidden />
                <PlayingCardView hidden />
              </div>
            ) : isSettled && round.dealerHand ? (
              round.dealerHand.map((card, i) => (
                <PlayingCardView key={`${card.rank}_${card.suit}_${i}`} card={card} />
              ))
            ) : (
              <>
                {round.dealerVisibleHand?.map((card, i) => (
                  <PlayingCardView key={`${card.rank}_${card.suit}_${i}`} card={card} />
                ))}
                {Array.from({ length: round.dealerHiddenCount || 0 }).map((_, idx) => (
                  <PlayingCardView key={`hidden_${idx}`} hidden />
                ))}
              </>
            )}
          </div>
        </div>

        {/* Center Result Banner */}
        {isSettled && (
          <div
            className={`rounded-lg border px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              round.result === 'WIN'
                ? 'border-[#10B981]/40 bg-[#0D211A]'
                : round.result === 'LOSS'
                ? 'border-[#EF4444]/40 bg-[#241013]'
                : 'border-[#D4AF37]/40 bg-[#1F1A10]'
            }`}
          >
            <div>
              <p className="font-display text-xl font-bold text-[#F5EFE6]">
                {round.result === 'WIN'
                  ? 'You Win!'
                  : round.result === 'LOSS'
                  ? 'Dealer Wins'
                  : 'Push (Draw)'}
              </p>
              <p className="text-xs text-[#A8A29E] mt-0.5">{round.summary}</p>
            </div>
            <p className="font-mono-tabular text-lg font-bold text-[#D4AF37] whitespace-nowrap">
              {round.result === 'WIN'
                ? `+${formatChips(round.betAmount)} net (${formatChips(round.payout)} returned)`
                : round.result === 'LOSS'
                ? `-${formatChips(round.betAmount)} chips`
                : `${formatChips(round.betAmount)} chips returned`}
            </p>
          </div>
        )}

        {/* Player Zone */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
              Your Hand
            </span>
            <span className="font-mono-tabular text-sm font-semibold text-[#F5EFE6]">
              {round ? `Total: ${round.playerTotal}` : `Wager: ${formatChips(betAmount)} Chips`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 min-h-[120px]">
            {!round ? (
              <p className="text-sm text-[#A8A29E]">
                Choose your chip wager on the right and press Deal Cards to begin.
              </p>
            ) : (
              round.playerHand.map((card, i) => (
                <PlayingCardView key={`${card.rank}_${card.suit}_${i}`} card={card} />
              ))
            )}
          </div>
        </div>

        {/* Action Bar */}
        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-3">
          {!round || isSettled ? (
            <button
              type="button"
              disabled={busy || !profile || profile.balance < betAmount}
              onClick={handleDeal}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-50 text-sm font-semibold text-[#F5EFE6] transition-colors"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSettled ? 'Play Again' : 'Deal Cards'}
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction('hit')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-50 text-sm font-semibold text-[#F5EFE6] transition-colors"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Hit
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction('stand')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 disabled:opacity-50 text-sm font-semibold text-[#D4AF37] transition-colors"
              >
                Stand
              </button>
            </>
          )}
        </div>
      </div>
    </GameShell>
  );
}
