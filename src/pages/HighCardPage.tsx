import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { GameShell } from '../components/GameShell';
import { PlayingCardView } from '../components/PlayingCardView';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import type { HighCardResult } from '../types/casino';
import { createRequestId, formatChips } from '../utils/format';

export function HighCardPage() {
  const { profile, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [tableId, setTableId] = useState('tbl_hc_vault');
  const [betAmount, setBetAmount] = useState(50);
  const [drawing, setDrawing] = useState(false);
  const [result, setResult] = useState<HighCardResult | null>(null);

  const handleDraw = async () => {
    if (!profile) return;
    if (betAmount <= 0 || betAmount > profile.balance) {
      showToast('Enter a valid wager within your current chip balance.', 'error');
      return;
    }

    setDrawing(true);
    try {
      const res = await apiRequest<HighCardResult>('/api/games/high-card/play', {
        method: 'POST',
        body: JSON.stringify({
          betAmount,
          tableId,
          requestId: createRequestId(),
        }),
      });
      setResult(res);
      await refreshProfile();

      if (res.result === 'WIN') {
        showToast(`High Card win! +${formatChips(res.netDelta)} net chips.`, 'success');
      } else if (res.result === 'LOSS') {
        showToast(`Dealer drew higher (-${formatChips(res.betAmount)} chips).`, 'error');
      } else {
        showToast('Equal ranks! Your wager was returned.', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to draw cards.', 'error');
    } finally {
      setDrawing(false);
    }
  };

  return (
    <GameShell
      gameType="high-card"
      title="High Card"
      subtitle="Single-card showdown from a freshly shuffled 52-card deck."
      tableId={tableId}
      onTableChange={setTableId}
      betAmount={betAmount}
      onBetChange={setBetAmount}
      betDisabled={drawing}
      rules={[
        'Place your virtual chip bet to draw one card while the dealer draws one card.',
        'Card ranks run from 2 (lowest) through Ace (highest).',
        'Higher rank pays 2x your original bet. Matching ranks return your bet.',
      ]}
    >
      <div className="rounded-xl border border-[#D4AF37]/25 bg-[radial-gradient(ellipse_at_top,_rgba(153,27,27,0.22)_0%,_rgba(17,17,22,1)_70%)] p-6 sm:p-8 space-y-8 min-h-[440px] flex flex-col justify-between">
        <div className="grid grid-cols-2 gap-6 sm:gap-12 place-items-center py-4">
          <div className="flex flex-col items-center gap-3">
            <span className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
              Your Card
            </span>
            <PlayingCardView card={result?.playerCard} hidden={!result} size="lg" />
          </div>

          <div className="flex flex-col items-center gap-3">
            <span className="text-xs font-medium tracking-widest uppercase text-[#A8A29E]">
              Dealer Card
            </span>
            <PlayingCardView card={result?.dealerCard} hidden={!result} size="lg" />
          </div>
        </div>

        {result && (
          <div
            className={`rounded-lg border px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              result.result === 'WIN'
                ? 'border-[#10B981]/40 bg-[#0D211A]'
                : result.result === 'LOSS'
                ? 'border-[#EF4444]/40 bg-[#241013]'
                : 'border-[#D4AF37]/40 bg-[#1F1A10]'
            }`}
          >
            <div>
              <p className="font-display text-xl font-bold text-[#F5EFE6]">
                {result.result === 'WIN'
                  ? 'High Card Victory!'
                  : result.result === 'LOSS'
                  ? 'Dealer High Card'
                  : 'Draw — Equal Rank'}
              </p>
              <p className="text-xs text-[#A8A29E] mt-0.5">{result.summary}</p>
            </div>
            <p className="font-mono-tabular text-lg font-bold text-[#D4AF37] whitespace-nowrap">
              {result.result === 'WIN'
                ? `+${formatChips(result.betAmount)} net (${formatChips(result.payout)} returned)`
                : result.result === 'LOSS'
                ? `-${formatChips(result.betAmount)} chips`
                : `${formatChips(result.betAmount)} chips returned`}
            </p>
          </div>
        )}

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={drawing || !profile || profile.balance < betAmount}
            onClick={handleDraw}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-50 text-sm font-semibold text-[#F5EFE6] transition-colors"
          >
            {drawing && <Loader2 className="w-4 h-4 animate-spin" />}
            {result ? 'Play Again' : 'Draw Cards'}
          </button>

          <span className="font-mono-tabular text-xs text-[#A8A29E]">
            Wager: {formatChips(betAmount)} Chips
          </span>
        </div>
      </div>
    </GameShell>
  );
}
