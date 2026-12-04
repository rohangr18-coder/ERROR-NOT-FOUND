import type { PlayingCard } from '../types/casino';

const SUIT_SYMBOLS: Record<PlayingCard['suit'], string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

export function PlayingCardView({
  card,
  hidden = false,
  size = 'md',
}: {
  card?: PlayingCard;
  hidden?: boolean;
  size?: 'md' | 'lg';
}) {
  const dimensions =
    size === 'lg'
      ? 'w-28 h-40 sm:w-32 sm:h-46'
      : 'w-20 h-28 sm:w-24 sm:h-34';

  if (hidden || !card) {
    return (
      <div
        className={`${dimensions} rounded-xl border border-[#D4AF37]/40 bg-[#1B0D10] p-2 shadow-xl flex items-center justify-center select-none transition-transform duration-200`}
        aria-label="Face-down card"
      >
        <div className="w-full h-full rounded-lg border border-[#D4AF37]/30 bg-[radial-gradient(circle_at_center,_rgba(153,27,27,0.45)_0%,_rgba(17,17,22,0.95)_100%)] flex items-center justify-center">
          <div className="w-8 h-8 rotate-45 border border-[#D4AF37]/50 flex items-center justify-center">
            <span className="-rotate-45 font-display text-xs font-bold text-[#D4AF37]">F</span>
          </div>
        </div>
      </div>
    );
  }

  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const suitSymbol = SUIT_SYMBOLS[card.suit];
  const colorClass = isRed ? 'text-[#B91C1C]' : 'text-[#141418]';

  return (
    <div
      className={`${dimensions} rounded-xl border border-[#E7DEC8] bg-[#FBF7EF] p-2.5 shadow-xl flex flex-col justify-between select-none transition-transform duration-200`}
      aria-label={`${card.rank} of ${card.suit}`}
    >
      <div className={`flex flex-col items-start leading-none ${colorClass}`}>
        <span className="font-mono-tabular text-base sm:text-lg font-bold">{card.rank}</span>
        <span className="text-sm sm:text-base">{suitSymbol}</span>
      </div>

      <div className={`self-center text-3xl sm:text-4xl leading-none ${colorClass}`}>
        {suitSymbol}
      </div>

      <div className={`flex flex-col items-end leading-none rotate-180 ${colorClass}`}>
        <span className="font-mono-tabular text-base sm:text-lg font-bold">{card.rank}</span>
        <span className="text-sm sm:text-base">{suitSymbol}</span>
      </div>
    </div>
  );
}

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function DiceFaceView({
  value,
  rolling = false,
}: {
  value: number;
  rolling?: boolean;
}) {
  const activePips = PIP_POSITIONS[value] || [4];

  return (
    <div
      className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-[#E7DEC8] bg-[#FBF7EF] p-3.5 shadow-xl grid grid-cols-3 grid-rows-3 place-items-center transition-transform duration-200 ${
        rolling ? 'scale-95 opacity-80' : 'scale-100'
      }`}
      aria-label={`Die showing ${value}`}
    >
      {Array.from({ length: 9 }).map((_, idx) => {
        const hasPip = activePips.includes(idx);
        return (
          <span
            key={idx}
            className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full ${
              hasPip
                ? value === 1
                  ? 'bg-[#991B1B] shadow-inner'
                  : 'bg-[#141418] shadow-inner'
                : 'bg-transparent'
            }`}
          />
        );
      })}
    </div>
  );
}
