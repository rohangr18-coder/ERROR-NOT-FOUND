import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useMascot } from '../context/MascotContext';
import { MascotFace3D } from './MascotFace3D';

interface Riddle {
  prompt: string;
  hint: string;
  accepted: string[];
}

const RIDDLES: Riddle[] = [
  {
    prompt:
      'I start every student with 1,000 of me, you wager me at Blackjack and Dice Duel, yet you can never cash me out at a bank. What am I?',
    hint: 'Two words or one: virtual _____ (starts with C)',
    accepted: ['chip', 'chips', 'virtual chips', 'fest chips', 'play money'],
  },
  {
    prompt:
      'In Blackjack, what number are you trying to get closest to without going over?',
    hint: 'A two-digit number between 20 and 22.',
    accepted: ['21', 'twenty one', 'twenty-one'],
  },
  {
    prompt:
      'In High Card, which single card rank beats a King and rules the 52-card deck?',
    hint: 'Three letters, starts with A.',
    accepted: ['ace', 'a', 'the ace'],
  },
];

const REJECTION_LINES = [
  'Wrong answer! Did BoringBank send you in a trench coat?',
  'Nope! Even our ivory dice rolled their eyes at that guess.',
  'Access denied. Check the velvet rope rules and try again!',
  'Incorrect! My pit-boss monocle sees right through that bluff.',
];

export function BouncerGate() {
  const { bouncerPassed, passBouncer, mascotName, era, employeeUnlocked } = useMascot();
  const [riddleIdx] = useState(() => Math.floor(Math.random() * RIDDLES.length));
  const [answer, setAnswer] = useState('');
  const [wrongCount, setWrongCount] = useState(0);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [bouncerLine, setBouncerLine] = useState(
    'Hold it right there! Answer the Fest Casino Night riddle to cross the velvet rope.'
  );
  const [welcomeBanner, setWelcomeBanner] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => {
        if (prev <= 1) {
          setWrongCount(0);
          setBouncerLine('Lockout lifted. Give me the right answer this time!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  if (bouncerPassed) return null;

  const riddle = RIDDLES[riddleIdx];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;

    const normalized = answer.trim().toLowerCase();
    const isCorrect = riddle.accepted.some(
      (valid) => normalized === valid || normalized.includes(valid)
    );

    if (isCorrect) {
      setWelcomeBanner('Welcome inside, high roller! Stepping aside—the tables are open.');
      window.setTimeout(() => {
        passBouncer();
      }, 850);
      return;
    }

    const nextWrong = wrongCount + 1;
    setWrongCount(nextWrong);
    const line = REJECTION_LINES[(nextWrong - 1) % REJECTION_LINES.length];

    if (nextWrong >= 3) {
      setLockoutSeconds(15);
      setBouncerLine('Three strikes! Take a 15-second breather outside the velvet rope.');
    } else {
      setBouncerLine(`${line} (${3 - nextWrong} tries left)`);
    }
    setAnswer('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fest Casino Night Security Gate"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070709]/95 backdrop-blur-md p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/35 bg-[#14141A] p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-4">
          <MascotFace3D
            mood={welcomeBanner ? 'HAPPY' : lockoutSeconds > 0 ? 'ANNOYED' : 'NEUTRAL'}
            era={era}
            size="md"
            employeeUnlocked={employeeUnlocked}
          />
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
              Door Security · {mascotName}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#F5EFE6]">
              The Velvet Rope Check
            </h2>
          </div>
        </div>

        {/* Mascot Bouncer Bubble */}
        <div
          className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${
            welcomeBanner
              ? 'border-[#10B981]/50 bg-[#0D211A] text-[#A7F3D0]'
              : lockoutSeconds > 0
              ? 'border-[#EF4444]/50 bg-[#241013] text-[#FCA5A5]'
              : 'border-white/12 bg-[#0B0B0E] text-[#F5EFE6]'
          }`}
        >
          {welcomeBanner || bouncerLine}
        </div>

        {/* Riddle */}
        {!welcomeBanner && (
          <div className="space-y-4">
            <div className="rounded-xl border border-white/10 bg-[#1B1B23] p-4">
              <p className="text-sm font-medium text-[#F5EFE6] leading-relaxed">
                {riddle.prompt}
              </p>
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="mt-2 text-xs text-[#D4AF37] hover:underline"
              >
                {showHint ? 'Hide Hint' : 'Need a hint?'}
              </button>
              {showHint && (
                <p className="mt-1.5 text-xs text-[#A8A29E]">{riddle.hint}</p>
              )}
            </div>

            {lockoutSeconds > 0 ? (
              <div className="rounded-xl border border-[#EF4444]/40 bg-[#1B1214] p-4 flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-[#FCA5A5]">
                  <Lock className="w-4 h-4" />
                  Door Locked Out
                </span>
                <span className="font-mono-tabular text-lg font-bold text-[#EF4444]">
                  {lockoutSeconds}s
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  required
                  autoFocus
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer..."
                  className="flex-1 rounded-lg border border-white/15 bg-[#0B0B0E] px-4 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#D4AF37]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-sm font-semibold text-[#F5EFE6] transition-colors whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Enter Casino
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
