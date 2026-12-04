import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, Flame, RotateCcw, ShieldAlert, Zap } from 'lucide-react';
import { MascotFace3D, RivalMascotFace3D } from '../components/MascotFace3D';
import { useMascot } from '../context/MascotContext';
import type { InterviewQuestion, InterviewReply, MascotMood } from '../types/mascot';

type Difficulty = 'easy' | 'normal' | 'hard';
type GamePhase = 'INTRO' | 'PLAYING' | 'HIRED' | 'REJECTED';

const QUESTIONS_POOL: InterviewQuestion[] = [
  {
    id: 'q1',
    question: 'Why should BoringBank hire you over a broken office toaster?',
    replies: [
      {
        text: 'A toaster burns bread; I manage live Blackjack shoes and 1,000-chip stacks without crashing.',
        strength: 'witty',
        patienceDamage: 25,
        confidenceDamage: 0,
        interviewerComeback: 'Touché. Our last intern actually tried to audit a bagel.',
      },
      {
        text: 'I have strong attendance and I know how virtual chips work.',
        strength: 'safe',
        patienceDamage: 10,
        confidenceDamage: 0,
        interviewerComeback: 'Adequate. Slightly dull, just how BoringBank likes it.',
      },
      {
        text: 'Wait—does the toaster offer free Wi-Fi and dental?',
        strength: 'cringe',
        patienceDamage: 0,
        confidenceDamage: 20,
        interviewerComeback: 'Confidence deduction! The toaster asked fewer off-topic questions.',
      },
    ],
  },
  {
    id: 'q2',
    question: 'Where do you see yourself in 5 minutes after joining Fest Casino Night?',
    replies: [
      {
        text: 'Doubling my starting 1,000 chips at High Card while your spreadsheets are still loading.',
        strength: 'witty',
        patienceDamage: 25,
        confidenceDamage: 0,
        interviewerComeback: 'Ugh, stop flexing your sub-second REST settlements!',
      },
      {
        text: 'Reviewing the Player Dashboard and checking open table limits.',
        strength: 'safe',
        patienceDamage: 10,
        confidenceDamage: 0,
        interviewerComeback: 'Responsible. Boring, yet technically defensible.',
      },
      {
        text: 'Hiding under the velvet Blackjack table because I bet everything on 21.',
        strength: 'cringe',
        patienceDamage: 0,
        confidenceDamage: 20,
        interviewerComeback: 'Reckless! That is an immediate HR compliance violation.',
      },
    ],
  },
  {
    id: 'q3',
    question: 'Your platform gives students 1,000 free virtual chips. Where is the profit margin?!',
    replies: [
      {
        text: 'In bragging rights and live leaderboard glory—no real money, zero campus debt.',
        strength: 'witty',
        patienceDamage: 25,
        confidenceDamage: 0,
        interviewerComeback: 'Wait… people have fun WITHOUT hidden overdraft fees? Impossible!',
      },
      {
        text: 'It is strictly virtual entertainment for the college fest.',
        strength: 'safe',
        patienceDamage: 10,
        confidenceDamage: 0,
        interviewerComeback: 'Clear policy summary. Moving on.',
      },
      {
        text: 'I thought we could print IOUs on napkin paper if we run out.',
        strength: 'cringe',
        patienceDamage: 0,
        confidenceDamage: 20,
        interviewerComeback: 'Security! Someone confiscate his Sharpie.',
      },
    ],
  },
  {
    id: 'q4',
    question: 'How do you stop mischievous students from hacking their chip balance?',
    replies: [
      {
        text: 'Server-side RNG, verified ID tokens, and atomic Firestore rules—good luck spoofing that.',
        strength: 'witty',
        patienceDamage: 25,
        confidenceDamage: 0,
        interviewerComeback: 'Fine! Your security architecture is annoyingly tight.',
      },
      {
        text: 'We validate bets on the backend before updating balances.',
        strength: 'safe',
        patienceDamage: 10,
        confidenceDamage: 0,
        interviewerComeback: 'Acceptable baseline practice.',
      },
      {
        text: 'I just ask everyone nicely in the footer not to inspect element.',
        strength: 'cringe',
        patienceDamage: 0,
        confidenceDamage: 20,
        interviewerComeback: 'My cyber-circuits just short-circuited from secondhand embarrassment.',
      },
    ],
  },
  {
    id: 'q5',
    question: 'Explain Dice Duel in one sentence before my CPU cools down.',
    replies: [
      {
        text: 'Two ivory dice per side, server-rolled with zero lag—higher sum takes double the stack.',
        strength: 'witty',
        patienceDamage: 25,
        confidenceDamage: 0,
        interviewerComeback: 'Crisp, fast, and mathematically clean. I hate that I like it.',
      },
      {
        text: 'You bet virtual chips and try to roll a higher number than the house.',
        strength: 'safe',
        patienceDamage: 10,
        confidenceDamage: 0,
        interviewerComeback: 'Simple enough for even our CFO to grasp.',
      },
      {
        text: 'It is where you throw cubes and scream at your laptop screen.',
        strength: 'cringe',
        patienceDamage: 0,
        confidenceDamage: 20,
        interviewerComeback: 'Unprofessional! Screaming is reserved for quarterly earnings calls.',
      },
    ],
  },
  {
    id: 'q6',
    question: 'Why did our spy find your Runaway Button dodging applicants?',
    replies: [
      {
        text: 'If a user cannot catch a playful button, they are definitely not ready for VIP Blackjack.',
        strength: 'witty',
        patienceDamage: 25,
        confidenceDamage: 0,
        interviewerComeback: 'Ha! Filtering out slow reflexes—our HR team actually approves.',
      },
      {
        text: 'It surrenders on the fourth hover and still lets keyboard users Tab right through.',
        strength: 'safe',
        patienceDamage: 10,
        confidenceDamage: 0,
        interviewerComeback: 'Accessible mischief. Noted in your file.',
      },
      {
        text: 'It got scared of my resume and ran away by itself.',
        strength: 'cringe',
        patienceDamage: 0,
        confidenceDamage: 20,
        interviewerComeback: 'Self-roasting in a job interview? Bold, tragic strategy.',
      },
    ],
  },
  {
    id: 'q7',
    question: 'What happens when a player tries to take two seats at the same casino table?',
    replies: [
      {
        text: 'Blocked instantly—one UID, one seat, live-synced across every browser.',
        strength: 'witty',
        patienceDamage: 25,
        confidenceDamage: 0,
        interviewerComeback: 'Strict seat discipline! You might actually out-audit Auditron.',
      },
      {
        text: 'The backend checks seatUids and returns an error if they are already seated.',
        strength: 'safe',
        patienceDamage: 10,
        confidenceDamage: 0,
        interviewerComeback: 'Solid state validation.',
      },
      {
        text: 'We let them wear a fake mustache for the second chair.',
        strength: 'cringe',
        patienceDamage: 0,
        confidenceDamage: 20,
        interviewerComeback: 'That violates three table regulations and one fashion law.',
      },
    ],
  },
  {
    id: 'q8',
    question: 'Final boss check: why do students pick Fest Casino Night over BoringBank?',
    replies: [
      {
        text: 'Because crimson velvet, 3D attitude, and live leaderboards beat beige spreadsheets every night.',
        strength: 'witty',
        patienceDamage: 25,
        confidenceDamage: 0,
        interviewerComeback: 'Ouch! Right in my quarterly pivot table.',
      },
      {
        text: 'We focus on fun college fest games with real-time rankings.',
        strength: 'safe',
        patienceDamage: 10,
        confidenceDamage: 0,
        interviewerComeback: 'Fair point, though spreadsheets have feelings too.',
      },
      {
        text: 'Probably because our fonts have nicer serifs than yours.',
        strength: 'cringe',
        patienceDamage: 0,
        confidenceDamage: 20,
        interviewerComeback: 'Typography trash-talk? Truly desperate.',
      },
    ],
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

const TIMER_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 14,
  normal: 10,
  hard: 7,
};

export function InterviewPage() {
  const {
    mascotName,
    rivalName,
    rivalMascotName,
    era,
    setMood,
    sayDirect,
    employeeUnlocked,
    unlockEmployeeReward,
  } = useMascot();

  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [phase, setPhase] = useState<GamePhase>('INTRO');
  const [deck, setDeck] = useState<InterviewQuestion[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [confidence, setConfidence] = useState(100);
  const [patience, setPatience] = useState(100);
  const [wittyStreak, setWittyStreak] = useState(0);
  const [superUsed, setSuperUsed] = useState(false);

  const [typedQuestion, setTypedQuestion] = useState('');
  const [typingDone, setTypingDone] = useState(false);
  const [timeLeft, setTimeLeft] = useState(10);
  const [reactionText, setReactionText] = useState<string>(
    'Auditron adjusts its cyan tie. "Let us see if a casino mascot can survive corporate scrutiny."'
  );
  const [hitTarget, setHitTarget] = useState<'confidence' | 'patience' | null>(null);

  const [record, setRecord] = useState<{ wins: number; losses: number }>(() => {
    try {
      const raw = localStorage.getItem('fcn_interview_record');
      if (raw) return JSON.parse(raw) as { wins: number; losses: number };
    } catch {
      // ignore
    }
    return { wins: 0, losses: 0 };
  });

  const roundLockedRef = useRef(false);

  const currentQuestion = deck[roundIdx];
  const shuffledReplies = useMemo(() => {
    if (!currentQuestion) return [];
    return shuffleArray(currentQuestion.replies);
  }, [currentQuestion]);

  // Candidate mood derived from Confidence
  const candidateMood: MascotMood =
    confidence > 60 ? 'HAPPY' : confidence >= 30 ? 'NERVOUS' : 'PANICKING';

  useEffect(() => {
    if (phase === 'PLAYING') {
      setMood(candidateMood);
    }
  }, [candidateMood, phase, setMood]);

  const recordMatchOutcome = useCallback(
    (won: boolean) => {
      setRecord((prev) => {
        const next = {
          wins: prev.wins + (won ? 1 : 0),
          losses: prev.losses + (won ? 0 : 1),
        };
        try {
          localStorage.setItem('fcn_interview_record', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      if (won) {
        unlockEmployeeReward();
        setMood('HAPPY');
        sayDirect("YOU'RE HIRED! Unlocked the CEO Employee-of-the-Month badge!", 'HAPPY');
      } else {
        setMood('SAD', 4000);
        sayDirect('Ouch… BoringBank said "We will get back to you." Rematch time!', 'SAD');
      }
    },
    [sayDirect, setMood, unlockEmployeeReward]
  );

  const startGame = () => {
    const shuffled = shuffleArray(QUESTIONS_POOL);
    setDeck(shuffled);
    setRoundIdx(0);
    setConfidence(100);
    setPatience(100);
    setWittyStreak(0);
    setSuperUsed(false);
    setTimeLeft(TIMER_BY_DIFFICULTY[difficulty]);
    setReactionText('Round 1! Pick the sharpest comeback before the clock runs out.');
    roundLockedRef.current = false;
    setPhase('PLAYING');
  };

  // Typewriter effect for current question
  useEffect(() => {
    if (phase !== 'PLAYING' || !currentQuestion) return;
    const full = currentQuestion.question;
    let idx = 0;
    setTypedQuestion('');
    setTypingDone(false);
    setTimeLeft(TIMER_BY_DIFFICULTY[difficulty]);
    roundLockedRef.current = false;

    const timer = window.setInterval(() => {
      idx += 1;
      setTypedQuestion(full.slice(0, idx));
      if (idx >= full.length) {
        window.clearInterval(timer);
        setTypingDone(true);
      }
    }, 18);

    return () => window.clearInterval(timer);
  }, [currentQuestion, difficulty, phase]);

  const advanceRound = useCallback(
    (nextConfidence: number, nextPatience: number) => {
      if (nextPatience <= 0) {
        setPhase('HIRED');
        recordMatchOutcome(true);
        return;
      }
      if (nextConfidence <= 0) {
        setPhase('REJECTED');
        recordMatchOutcome(false);
        return;
      }

      window.setTimeout(() => {
        if (roundIdx + 1 < deck.length) {
          setRoundIdx((r) => r + 1);
        } else {
          // Loop freshly shuffled questions if both still standing
          setDeck(shuffleArray(QUESTIONS_POOL));
          setRoundIdx(0);
        }
      }, 950);
    },
    [deck.length, recordMatchOutcome, roundIdx]
  );

  // Countdown timer driven by setInterval
  useEffect(() => {
    if (phase !== 'PLAYING' || !typingDone) return;

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          if (!roundLockedRef.current) {
            roundLockedRef.current = true;
            const timeoutPenalty = difficulty === 'hard' ? 25 : 15;
            const nextConf = Math.max(0, confidence - timeoutPenalty);
            setConfidence(nextConf);
            setWittyStreak(0);
            setHitTarget('confidence');
            window.setTimeout(() => setHitTarget(null), 500);
            setReactionText(
              `Time is up! Auditron smirks: "Awkward silence costs ${timeoutPenalty} Confidence."`
            );
            advanceRound(nextConf, patience);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [advanceRound, confidence, difficulty, patience, phase, typingDone]);

  const handleSelectReply = (reply: InterviewReply) => {
    if (phase !== 'PLAYING' || roundLockedRef.current) return;
    roundLockedRef.current = true;

    let nextPatience = patience;
    let nextConfidence = confidence;
    let extraBanner = '';

    if (reply.strength === 'witty') {
      const nextStreak = wittyStreak + 1;
      setWittyStreak(nextStreak);
      const isCombo = nextStreak >= 3;
      const dmg = isCombo ? reply.patienceDamage * 2 : reply.patienceDamage;
      nextPatience = Math.max(0, patience - dmg);
      setPatience(nextPatience);
      setHitTarget('patience');
      extraBanner = isCombo ? ' (3x WITTY COMBO — DOUBLE DAMAGE!)' : '';
    } else if (reply.strength === 'safe') {
      setWittyStreak(0);
      nextPatience = Math.max(0, patience - reply.patienceDamage);
      setPatience(nextPatience);
      setHitTarget('patience');
    } else {
      setWittyStreak(0);
      const extraHard = difficulty === 'hard' ? 5 : 0;
      nextConfidence = Math.max(0, confidence - (reply.confidenceDamage + extraHard));
      setConfidence(nextConfidence);
      setHitTarget('confidence');
    }

    window.setTimeout(() => setHitTarget(null), 500);
    setReactionText(`${reply.interviewerComeback}${extraBanner}`);
    advanceRound(nextConfidence, nextPatience);
  };

  const handleCounterQuestion = () => {
    if (phase !== 'PLAYING' || roundLockedRef.current || wittyStreak < 2 || superUsed) return;
    roundLockedRef.current = true;
    setSuperUsed(true);
    setWittyStreak(0);

    const nextPatience = Math.max(0, patience - 35);
    const nextConfidence = Math.min(100, confidence + 15);
    setPatience(nextPatience);
    setConfidence(nextConfidence);
    setHitTarget('patience');
    window.setTimeout(() => setHitTarget(null), 500);
    setReactionText(
      'SUPER COUNTER-QUESTION! Chippy Ace asks: "Why does BoringBank still charge $35 for an Excel error?" Auditron takes -35 Patience!'
    );
    advanceRound(nextConfidence, nextPatience);
  };

  // Drop 4 Bonus: Office style adapts to current Era
  const officeContainerClass =
    era === '1999'
      ? 'bg-[#c0c0c0] text-black border-4 border-white shadow-[6px_6px_0_#000080]'
      : era === '2010'
      ? 'bg-gradient-to-b from-white to-slate-100 text-slate-900 border border-slate-300 shadow-2xl'
      : era === '2077'
      ? 'bg-[#070316] text-cyan-100 border-2 border-[#00fff0] shadow-[0_0_30px_rgba(0,255,240,0.3)]'
      : 'bg-[#16161D] text-[#F5EFE6] border border-white/10';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#06B6D4]">
            Word Showdown · {mascotName} vs {rivalMascotName}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#F5EFE6]">
            Hire or Fire — Interview Showdown
          </h1>
          <p className="mt-1 text-sm text-[#A8A29E]">
            Rival platform <span className="text-[#22D3EE] font-semibold">{rivalName}</span> is interviewing {mascotName}. Drain their Patience to 0 to get hired!
          </p>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#16161D] px-4 py-2 text-xs font-mono-tabular text-[#F5EFE6]">
          Record: <span className="text-[#10B981] font-bold">{record.wins}W</span> /{' '}
          <span className="text-[#EF4444] font-bold">{record.losses}L</span>
          {employeeUnlocked && (
            <span className="ml-2 text-[#D4AF37] font-bold">· CEO Unlocked</span>
          )}
        </div>
      </div>

      <div className={`rounded-xl p-6 sm:p-8 space-y-6 ${officeContainerClass}`}>
        {/* Top Meters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Candidate Confidence */}
          <div className={hitTarget === 'confidence' ? 'animate-mascot-shake' : ''}>
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span>{mascotName} Confidence ({candidateMood})</span>
              <span className="font-mono-tabular">{confidence} / 100</span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-black/40 border border-white/15 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#991B1B] to-[#D4AF37] transition-all duration-300"
                style={{ width: `${confidence}%` }}
              />
            </div>
          </div>

          {/* Interviewer Patience */}
          <div className={hitTarget === 'patience' ? 'animate-mascot-shake' : ''}>
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span>{rivalMascotName} Patience ({rivalName})</span>
              <span className="font-mono-tabular">{patience} / 100</span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-black/40 border border-white/15 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0891B2] to-[#22D3EE] transition-all duration-300"
                style={{ width: `${patience}%` }}
              />
            </div>
          </div>
        </div>

        {/* Face-off Avatars */}
        <div className="flex items-center justify-between gap-4 py-4 px-4 rounded-xl bg-black/25 border border-white/10">
          <div className="flex items-center gap-4">
            <MascotFace3D
              mood={phase === 'PLAYING' ? candidateMood : phase === 'HIRED' ? 'HAPPY' : 'SAD'}
              era={era}
              size="lg"
              employeeUnlocked={employeeUnlocked}
            />
            <div>
              <p className="font-display text-lg font-bold">{mascotName}</p>
              <p className="text-xs opacity-75">Candidate · Fest Casino Night</p>
              {wittyStreak > 0 && phase === 'PLAYING' && (
                <p className="mt-1 text-xs font-semibold text-[#D4AF37] flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" />
                  Witty Streak: {wittyStreak}
                </p>
              )}
            </div>
          </div>

          <div className="text-center hidden sm:block">
            <span className="font-display text-xl font-bold text-[#D4AF37]">VS</span>
            {phase === 'PLAYING' && (
              <p className="font-mono-tabular text-xs mt-1">
                Timer:{' '}
                <span className={timeLeft <= 3 ? 'text-[#EF4444] font-bold' : 'text-[#22D3EE] font-bold'}>
                  {timeLeft}s
                </span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-4 text-right">
            <div>
              <p className="font-display text-lg font-bold text-[#22D3EE]">{rivalMascotName}</p>
              <p className="text-xs opacity-75">Interviewer · {rivalName}</p>
            </div>
            <RivalMascotFace3D size="lg" />
          </div>
        </div>

        {/* INTRO SCREEN */}
        {phase === 'INTRO' && (
          <div className="text-center py-6 space-y-6">
            <p className="text-sm max-w-xl mx-auto leading-relaxed opacity-85">
              Outsmart {rivalMascotName} with witty comebacks before the timer runs out. Chain 2 witty replies to unlock the <strong>Counter-Question</strong> super move, or 3 in a row for <strong>2x Combo Damage</strong>!
            </p>

            <div className="flex items-center justify-center gap-2">
              {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider border transition-colors ${
                    difficulty === d
                      ? 'bg-[#991B1B] border-[#D4AF37] text-white'
                      : 'bg-black/25 border-white/15 opacity-75 hover:opacity-100'
                  }`}
                >
                  {d} ({TIMER_BY_DIFFICULTY[d]}s)
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={startGame}
              className="px-7 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-sm font-semibold text-[#F5EFE6] transition-colors"
            >
              Start Interview Showdown
            </button>
          </div>
        )}

        {/* PLAYING SCREEN */}
        {phase === 'PLAYING' && currentQuestion && (
          <div className="space-y-5">
            <div className="flex items-center justify-between text-xs opacity-75">
              <span>Round {roundIdx + 1} · Difficulty: {difficulty.toUpperCase()}</span>
              <span className="sm:hidden font-mono-tabular font-bold">Time: {timeLeft}s</span>
            </div>

            {/* Typewriter Question */}
            <div className="rounded-xl border border-[#06B6D4]/40 bg-black/35 p-5">
              <p className="text-xs font-mono uppercase tracking-wider text-[#22D3EE] mb-1.5">
                {rivalMascotName} asks:
              </p>
              <p className="font-display text-xl sm:text-2xl font-semibold leading-snug min-h-[3.2rem]">
                {typedQuestion}
                {!typingDone && <span className="animate-pulse">|</span>}
              </p>
            </div>

            {/* Reaction Banner */}
            <div className="rounded-lg border border-white/10 bg-black/25 px-4 py-3 text-xs leading-relaxed">
              {reactionText}
            </div>

            {/* Super Move Button */}
            {wittyStreak >= 2 && !superUsed && (
              <button
                type="button"
                onClick={handleCounterQuestion}
                className="w-full py-3 px-4 rounded-xl border-2 border-[#D4AF37] bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 text-sm font-bold text-[#D4AF37] flex items-center justify-center gap-2 transition-colors"
              >
                <Zap className="w-4 h-4" />
                SUPER MOVE: Fire Counter-Question (-35 Patience, +15 Confidence)
              </button>
            )}

            {/* 3 Shuffled Replies */}
            <div className="grid grid-cols-1 gap-3">
              {shuffledReplies.map((reply, idx) => (
                <button
                  key={reply.text}
                  type="button"
                  disabled={!typingDone}
                  onClick={() => handleSelectReply(reply)}
                  className="text-left rounded-xl border border-white/15 bg-black/30 hover:bg-[#991B1B]/40 hover:border-[#D4AF37]/60 disabled:opacity-50 p-4 transition-colors"
                >
                  <span className="font-mono-tabular text-xs text-[#D4AF37] mr-2">
                    0{idx + 1}.
                  </span>
                  <span className="text-sm font-medium">{reply.text}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* HIRED END SCREEN */}
        {phase === 'HIRED' && (
          <div className="text-center py-8 space-y-5">
            <Award className="w-12 h-12 text-[#D4AF37] mx-auto" />
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#D4AF37]">
              YOU&apos;RE HIRED!
            </h2>
            <p className="text-sm max-w-lg mx-auto opacity-85">
              {rivalMascotName} threw its clipboard in defeat. {mascotName} earned the <strong>Employee of the Month CEO Badge</strong> across Fest Casino Night!
            </p>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-sm font-semibold text-[#F5EFE6]"
            >
              <RotateCcw className="w-4 h-4" />
              Rematch
            </button>
          </div>
        )}

        {/* REJECTED END SCREEN */}
        {phase === 'REJECTED' && (
          <div className="text-center py-8 space-y-5">
            <ShieldAlert className="w-12 h-12 text-[#EF4444] mx-auto" />
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#EF4444]">
              &ldquo;We&apos;ll get back to you…&rdquo;
            </h2>
            <p className="text-sm max-w-lg mx-auto opacity-85">
              {mascotName}&apos;s confidence hit zero under {rivalName}&apos;s interrogation. Catch your breath and demand a rematch!
            </p>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-sm font-semibold text-[#F5EFE6]"
            >
              <RotateCcw className="w-4 h-4" />
              Rematch
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
