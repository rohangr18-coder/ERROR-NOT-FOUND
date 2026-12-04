import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { DiceFaceView } from '../components/PlayingCardView';
import { GameShell } from '../components/GameShell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import type { DiceDuelResult } from '../types/casino';
import { createRequestId, formatChips } from '../utils/format';

export function DiceDuelPage() {
  const { profile, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [tableId, setTableId] = useState('tbl_dd_arena');
  const [betAmount, setBetAmount] = useState(50);
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState<DiceDuelResult | null>(null);

  const handleRoll = async () => {
    if (!profile) return;
    if (betAmount <= 0 || betAmount > profile.balance) {
      showToast('Enter a valid wager within your current chip balance.', 'error');
      return;
    }

    setRolling(true);
    try {
      const res = await apiRequest<DiceDuelResult>('/api/games/dice-duel/play', {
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
        showToast(`Dice Duel victory! +${formatChips(res.netDelta)} net chips.`, 'success');
      } else if (res.result === 'LOSS') {
        showToast(`House rolled higher (-${formatChips(res.betAmount)} chips).`, 'error');
      } else {
        showToast('Draw! Your wager was returned.', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to roll dice.', 'error');
    } finally {
      setRolling(false);
    }
  };

  return (
    <GameShell
      gameType="dice-duel"
      title="Dice Duel"
      subtitle="Roll two ivory dice head-to-head against the house."
      tableId={tableId}
      onTableChange={setTableId}
      betAmount={betAmount}
      onBetChange={setBetAmount}
      betDisabled={rolling}
      rules={[
        'Select your virtual chip wager and roll two dice simultaneously against the house.',
        'The higher two-dice sum wins the duel.',
        'Winning returns 2x your original bet. Matching totals return your stake.',
      ]}
    >
      <div className="rounded-xl border border-[#D4AF37]/25 bg-[radial-gradient(ellipse_at_top,_rgba(153,27,27,0.22)_0%,_rgba(17,17,22,1)_70%)] p-6 sm:p-8 space-y-8 min-h-[440px] flex flex-col justify-between">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
          {/* Player Dice */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
                Your Roll
              </span>
              <span className="font-mono-tabular text-base font-bold text-[#F5EFE6]">
                {result ? `Total: ${result.playerTotal}` : 'Ready'}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <DiceFaceView value={result?.playerDice[0] ?? 6} rolling={rolling} />
              <DiceFaceView value={result?.playerDice[1] ?? 5} rolling={rolling} />
            </div>
          </div>

          {/* House Dice */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium tracking-widest uppercase text-[#A8A29E]">
                House Roll
              </span>
              <span className="font-mono-tabular text-base font-bold text-[#F5EFE6]">
                {result ? `Total: ${result.dealerTotal}` : 'Waiting'}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <DiceFaceView value={result?.dealerDice[0] ?? 4} rolling={rolling} />
              <DiceFaceView value={result?.dealerDice[1] ?? 4} rolling={rolling} />
            </div>
          </div>
        </div>

        {/* Result Banner */}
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
                  ? 'You Won the Duel!'
                  : result.result === 'LOSS'
                  ? 'House Wins the Duel'
                  : 'Tie — Stake Returned'}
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
            disabled={rolling || !profile || profile.balance < betAmount}
            onClick={handleRoll}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-50 text-sm font-semibold text-[#F5EFE6] transition-colors"
          >
            {rolling && <Loader2 className="w-4 h-4 animate-spin" />}
            {result ? 'Play Again' : 'Roll Dice'}
          </button>

          <span className="font-mono-tabular text-xs text-[#A8A29E]">
            Wager: {formatChips(betAmount)} Chips
          </span>
        </div>
      </div>
    </GameShell>
  );
}
