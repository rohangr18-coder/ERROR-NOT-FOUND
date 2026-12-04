import { useEffect, useMemo, useState } from 'react';
import { Star } from 'lucide-react';
import { MascotFace3D } from '../components/MascotFace3D';
import { useMascot } from '../context/MascotContext';
import type { DecodedReview, MascotMood } from '../types/mascot';

const RAW_LEDGER_LINES = [
  'III;1796235900;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLW93bC8xMjA=;Used it at 2 AM. It judged me silently. Still useful.',
  'IV;1795870800;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLW1vbS8xMjA=;My mom found this site. Now she uses it more than me.',
  'V;1796262600;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLWJvc3MvMTIw;Found what I needed faster than my excuses.',
  'II;1795967100;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLXNwaW4vMTIw;.won sdneirf tseb era I dna rennips gnidaol ehT',
  'V;1796112600;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLWVuZW15LzEyMA==;Recommended it to my enemies. Now they\'re productive.',
];

function romanToNumber(roman: string): number {
  const map: Record<string, number> = {
    I: 1,
    II: 2,
    III: 3,
    IV: 4,
    V: 5,
  };
  return map[roman.trim().toUpperCase()] ?? 3;
}

function formatUnixToIST(unixSec: number): string {
  const date = new Date(unixSec * 1000);
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date) + ' IST'
  );
}

function safeDecodeBase64Url(b64: string): string {
  try {
    const decoded = atob(b64.trim());
    if (decoded.startsWith('https://') || decoded.startsWith('http://')) {
      return decoded;
    }
  } catch {
    // ignore malformed base64
  }
  return '';
}

function reactionForReview(stars: number, wasReversed: boolean): string {
  if (wasReversed) {
    return 'Chippy Ace: "Reversed text decoded! Clearly someone typed this upside-down at 3 AM."';
  }
  if (stars === 5) {
    return 'Chippy Ace: "Five stars! Framing this above the VIP Blackjack table."';
  }
  if (stars === 4) {
    return 'Chippy Ace: "Four stars—even your mom knows where the best fest chips live."';
  }
  if (stars === 3) {
    return 'Chippy Ace: "Three stars for silent 2 AM judgment? Honestly, fair."';
  }
  return 'Chippy Ace: "Ouch. Tough crowd—let me polish the dice."';
}

function parseLedger(): DecodedReview[] {
  return RAW_LEDGER_LINES.map((line, idx) => {
    const parts = line.split(';');
    const romanRating = parts[0] || 'III';
    const unixSeconds = Number(parts[1]) || 0;
    const photoB64 = parts[2] || '';
    const rawComment = parts.slice(3).join(';');

    // Detect backwards sentence (ends with reversed punctuation/start or matches known reversed pattern)
    const isBackwards = rawComment.startsWith('.') || rawComment.includes('rennips');
    const comment = isBackwards ? rawComment.split('').reverse().join('') : rawComment;
    const stars = romanToNumber(romanRating);

    return {
      id: `rev_${idx}`,
      romanRating,
      stars,
      unixSeconds,
      istDate: formatUnixToIST(unixSeconds),
      photoUrl: safeDecodeBase64Url(photoB64),
      comment,
      wasReversed: isBackwards,
      mascotReaction: reactionForReview(stars, isBackwards),
    };
  }).sort((a, b) => b.unixSeconds - a.unixSeconds);
}

function ReviewAvatar({ url, index }: { url: string; index: number }) {
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
    return (
      <div className="w-12 h-12 rounded-full border border-[#D4AF37]/40 bg-[#1F1A12] flex items-center justify-center font-display text-sm font-bold text-[#D4AF37] shrink-0">
        P{index + 1}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={`Reviewer ${index + 1}`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-12 h-12 rounded-full object-cover border border-[#D4AF37]/40 shrink-0 bg-[#111116]"
    />
  );
}

export function FeedbackLedgerPage() {
  const { mascotName, era, setMood, sayDirect, employeeUnlocked } = useMascot();
  const [filterMode, setFilterMode] = useState<'all' | 'high' | 'low'>('all');

  const allReviews = useMemo(() => parseLedger(), []);

  const visibleReviews = useMemo(() => {
    if (filterMode === 'high') return allReviews.filter((r) => r.stars >= 4);
    if (filterMode === 'low') return allReviews.filter((r) => r.stars < 3);
    return allReviews;
  }, [allReviews, filterMode]);

  const averageRating = useMemo(() => {
    if (visibleReviews.length === 0) return 0;
    const sum = visibleReviews.reduce((acc, r) => acc + r.stars, 0);
    return sum / visibleReviews.length;
  }, [visibleReviews]);

  const ledgerMood: MascotMood =
    averageRating >= 4 ? 'HAPPY' : averageRating >= 3 ? 'NEUTRAL' : 'SAD';

  useEffect(() => {
    setMood(ledgerMood);
    const moodText =
      ledgerMood === 'HAPPY'
        ? `Average ${averageRating.toFixed(1)}/5! Feeling HAPPY about these reviews.`
        : ledgerMood === 'NEUTRAL'
        ? `Average ${averageRating.toFixed(1)}/5. Solidly NEUTRAL—not bad, not bragging.`
        : `Average ${averageRating.toFixed(1)}/5… feeling SAD. Need more 5-star players!`;
    sayDirect(moodText, ledgerMood);
  }, [averageRating, ledgerMood, sayDirect, setMood]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
            Decoded Archive · Sorted Newest First
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#F5EFE6]">
            The Feedback Ledger
          </h1>
          <p className="mt-1 text-sm text-[#A8A29E]">
            Roman numerals, Unix IST timestamps, base-64 portraits, and reversed notes decoded live.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#16161D] border border-white/10 self-start">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              filterMode === 'all'
                ? 'bg-[#991B1B] text-[#F5EFE6]'
                : 'text-[#A8A29E] hover:text-[#F5EFE6]'
            }`}
          >
            All (3.8)
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('high')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              filterMode === 'high'
                ? 'bg-[#991B1B] text-[#F5EFE6]'
                : 'text-[#A8A29E] hover:text-[#F5EFE6]'
            }`}
          >
            4+ Stars (Happy)
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('low')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              filterMode === 'low'
                ? 'bg-[#991B1B] text-[#F5EFE6]'
                : 'text-[#A8A29E] hover:text-[#F5EFE6]'
            }`}
          >
            &lt;3 Stars (Sad)
          </button>
        </div>
      </div>

      {/* Average Rating Bar & Mascot Mood Header */}
      <div className="rounded-xl border border-white/10 bg-[#16161D] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex-1 w-full space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[#A8A29E]">
              Average Ledger Rating
            </span>
            <span className="font-mono-tabular text-xl font-bold text-[#D4AF37]">
              {averageRating.toFixed(1)} / 5.0
            </span>
          </div>

          {/* Custom CSS Progress Bar (no chart library) */}
          <div className="h-3 w-full rounded-full bg-[#0B0B0E] border border-white/10 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                ledgerMood === 'HAPPY'
                  ? 'bg-[#10B981]'
                  : ledgerMood === 'NEUTRAL'
                  ? 'bg-[#D4AF37]'
                  : 'bg-[#EF4444]'
              }`}
              style={{ width: `${(averageRating / 5) * 100}%` }}
            />
          </div>

          <div className="flex items-center gap-1 pt-1" aria-label={`Average ${averageRating.toFixed(1)} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`w-4 h-4 ${
                  n <= Math.round(averageRating)
                    ? 'text-[#D4AF37] fill-[#D4AF37]'
                    : 'text-[#A8A29E]/35'
                }`}
              />
            ))}
            <span className="ml-2 text-xs text-[#A8A29E]">
              {visibleReviews.length} verified ledger entries
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 pl-0 sm:pl-6 sm:border-l border-white/10">
          <MascotFace3D
            mood={ledgerMood}
            era={era}
            size="md"
            employeeUnlocked={employeeUnlocked}
          />
          <div>
            <p className="text-xs text-[#A8A29E]">{mascotName} Mood</p>
            <p className="font-display text-lg font-bold text-[#F5EFE6]">{ledgerMood}</p>
          </div>
        </div>
      </div>

      {/* Decoded Review Cards */}
      <div className="grid grid-cols-1 gap-5">
        {visibleReviews.map((review, idx) => (
          <article
            key={review.id}
            className="rounded-xl border border-white/10 bg-[#16161D] p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <ReviewAvatar url={review.photoUrl} index={idx} />
                <div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-4 h-4 ${
                          n <= review.stars
                            ? 'text-[#D4AF37] fill-[#D4AF37]'
                            : 'text-[#A8A29E]/30'
                        }`}
                      />
                    ))}
                    <span className="ml-2 font-mono-tabular text-xs text-[#D4AF37]">
                      {review.romanRating} / V
                    </span>
                  </div>
                  <p className="mt-1 font-mono-tabular text-xs text-[#A8A29E]">
                    {review.istDate}
                    {review.wasReversed && ' · Decoded backwards text'}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-base text-[#F5EFE6] leading-relaxed">
              &ldquo;{review.comment}&rdquo;
            </p>

            <div className="pt-3 border-t border-white/10 text-xs text-[#D4AF37]">
              {review.mascotReaction}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
