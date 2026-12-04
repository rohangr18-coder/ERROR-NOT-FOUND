import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { CommentAction, EraMode, MascotMood, TakeoverPhase } from '../types/mascot';

interface MascotContextValue {
  mascotName: string;
  rivalName: string;
  rivalMascotName: string;
  mood: MascotMood;
  setMood: (mood: MascotMood, durationMs?: number) => void;
  speech: string | null;
  speechVisible: boolean;
  sayLine: (action: CommentAction, customLine?: string) => void;
  sayDirect: (line: string, moodOverride?: MascotMood) => void;
  era: EraMode;
  setEra: (era: EraMode) => void;
  visitorCount: number;
  employeeUnlocked: boolean;
  unlockEmployeeReward: () => void;
  takeoverPhase: TakeoverPhase;
  triggerTakeover: () => void;
  rescueMascot: () => void;
  bouncerPassed: boolean;
  passBouncer: () => void;
  lockBouncer: () => void;
}

const MascotContext = createContext<MascotContextValue | null>(null);

const BASE_LINES: Record<CommentAction, string[]> = {
  click: [
    'Bold click. Let us see if your luck matches your confidence.',
    'Tap, tap, tap—treating the casino floor like a speedrun?',
    'Every click is logged in my velvet pit-boss notebook.',
  ],
  scroll: [
    'Made it all the way to the basement! Checking the fine print?',
    'Rock bottom of the page—good thing virtual chips bounce back.',
    'Nothing hides down here except our zero-real-money disclaimer.',
  ],
  input: [
    'Typing furiously? Searching for your dignity too?',
    'Careful with those keys—the house sees typos and judges silently.',
    'Putting it in writing! I respect the commitment.',
  ],
  hover_image: [
    'Admiring the velvet felt? Hand-brushed pixels, zero expense spared.',
    'Do not touch the chips on the table—look with your cursor only.',
    'Ooh, inspecting the photography like a high-stakes art critic.',
  ],
  copy: [
    'Ctrl+C detected! Borrowing my best material for your notes?',
    'Clipboard heist in progress. Good thing chips cannot be copy-pasted.',
    'Taking receipts? Respectable hustle.',
  ],
  dblclick: [
    'Double-click! Twice as fast, same house odds.',
    'Easy on the mouse button, champion—this is not an arcade shooter.',
  ],
  resize: [
    'Resizing the window? Trying to hide the dealer from view?',
    'Squeezing the casino floor into a pocket dimension, I see.',
  ],
  runaway: [
    'Too slow! That button has more commitment issues than a freshman.',
    'Missed me! Try chasing harder, high roller.',
    'Nope! My reflexes run on house odds.',
  ],
  idle: [
    'Hello? Did you fall asleep on the velvet table? Poke something!',
    'Fifteen seconds of silence… even the dealer is checking his watch.',
    'I am literally doing 3D aerobics down here to win your attention back.',
  ],
  tab_return: [
    'You came back! Do not ever leave me alone with BoringBank again.',
    'Missed you! Did you go cheat on us with a spreadsheet tab?',
    'Welcome back! I counted every millisecond you were away.',
  ],
};

const MOOD_PREFIXES: Partial<Record<MascotMood, string[]>> = {
  BORED: ['*yawns* ', 'Still alive? '],
  ANNOYED: ['Ugh. ', 'Seriously? '],
  SMUG: ['*smirks* ', 'Called it. '],
  SAD: ['*sighs* ', 'Honestly… '],
  SCARED: ['HELP! '],
};

const ERA_OVERRIDES: Partial<Record<EraMode, string[]>> = {
  '1999': [
    'Hold on, this is loading on 56k dial-up…',
    'Welcome to 1999! Someone tell GeoCities to save our MIDI file.',
    'Careful, if your mom picks up the landline we lose our chips!',
  ],
  '2010': [
    'Look at those glossy Web 2.0 drop shadows. Pure 2010 luxury!',
    'Everything is beveled and shiny—peak Aqua button era.',
    'Tweet this chip stack from your iPhone 4!',
  ],
  '2077': [
    'Neural link synced. Wagered credits verified on the orbital chain.',
    'Cyber-felt calibrated. Watch out for rogue BoringBank drones.',
    'Hologram pit-boss online. Neon odds looking crisp in 2077.',
  ],
};

export function MascotProvider({ children }: { children: React.ReactNode }) {
  const [mood, setMoodState] = useState<MascotMood>('HAPPY');
  const [speech, setSpeech] = useState<string | null>(
    'Welcome to Fest Casino Night! I am Chippy Ace, your pit-boss commentator.'
  );
  const [speechVisible, setSpeechVisible] = useState(true);
  const [era, setEraState] = useState<EraMode>('now');
  const [employeeUnlocked, setEmployeeUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fcn_employee_reward') === 'true';
    } catch {
      return false;
    }
  });
  const [takeoverPhase, setTakeoverPhase] = useState<TakeoverPhase>('IDLE');
  const [bouncerPassed, setBouncerPassed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('fcn_bouncer_passed') === 'true';
    } catch {
      return false;
    }
  });

  const lastSpokenAtRef = useRef<number>(0);
  const fadeTimerRef = useRef<number | null>(null);
  const moodRevertTimerRef = useRef<number | null>(null);
  const lastLineByActionRef = useRef<Record<string, string>>({});
  const lastScrollBottomAtRef = useRef<number>(0);
  const takeoverDoneRef = useRef<boolean>(false);
  const secretBufferRef = useRef<string>('');

  const showBubble = useCallback((text: string) => {
    setSpeech(text);
    setSpeechVisible(true);
    if (fadeTimerRef.current) {
      window.clearTimeout(fadeTimerRef.current);
    }
    fadeTimerRef.current = window.setTimeout(() => {
      setSpeechVisible(false);
    }, 3000);
  }, []);

  const setMood = useCallback((nextMood: MascotMood, durationMs?: number) => {
    setMoodState(nextMood);
    if (moodRevertTimerRef.current) {
      window.clearTimeout(moodRevertTimerRef.current);
      moodRevertTimerRef.current = null;
    }
    if (durationMs) {
      moodRevertTimerRef.current = window.setTimeout(() => {
        setMoodState('HAPPY');
      }, durationMs);
    }
  }, []);

  const sayDirect = useCallback(
    (line: string, moodOverride?: MascotMood) => {
      if (moodOverride) {
        setMood(moodOverride);
      }
      lastSpokenAtRef.current = Date.now();
      showBubble(line);
    },
    [setMood, showBubble]
  );

  const sayLine = useCallback(
    (action: CommentAction, customLine?: string) => {
      const now = Date.now();
      // Rate limit: at most 1 comment every 2 seconds (unless runaway urgency)
      if (action !== 'runaway' && now - lastSpokenAtRef.current < 2000) {
        return;
      }

      if (customLine) {
        lastSpokenAtRef.current = now;
        showBubble(customLine);
        return;
      }

      let pool = BASE_LINES[action];
      if (era !== 'now' && ERA_OVERRIDES[era] && Math.random() < 0.4) {
        pool = ERA_OVERRIDES[era]!;
      }

      const prevLine = lastLineByActionRef.current[action];
      const candidates = pool.filter((l) => l !== prevLine);
      const chosenRaw =
        candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
      lastLineByActionRef.current[action] = chosenRaw;

      const prefixes = MOOD_PREFIXES[mood];
      const finalLine =
        prefixes && Math.random() < 0.65
          ? `${prefixes[Math.floor(Math.random() * prefixes.length)]}${chosenRaw}`
          : chosenRaw;

      lastSpokenAtRef.current = now;
      showBubble(finalLine);
    },
    [era, mood, showBubble]
  );

  // Initial welcome bubble fade after 3s
  useEffect(() => {
    fadeTimerRef.current = window.setTimeout(() => setSpeechVisible(false), 3200);
    return () => {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    };
  }, []);

  // Sync Era CSS class on document.body
  useEffect(() => {
    document.body.classList.remove('era-1999', 'era-2010', 'era-2077');
    if (era === '1999') document.body.classList.add('era-1999');
    if (era === '2010') document.body.classList.add('era-2010');
    if (era === '2077') document.body.classList.add('era-2077');
  }, [era]);

  const setEra = useCallback(
    (nextEra: EraMode) => {
      setEraState(nextEra);
      const eraGreeting: Record<EraMode, string> = {
        '1999': 'Hold on, this is loading on dial-up… Welcome to 1999!',
        '2010': 'Glossy Web 2.0 mode activated! Check out my specular shine.',
        '2077': 'Year 2077 online. Holographic pit-boss matrix engaged.',
        now: 'Back to the present! Nothing beats dark velvet and gold.',
      };
      sayDirect(eraGreeting[nextEra]);
    },
    [sayDirect]
  );

  // Drop 1: Global event listeners for Commentator (click, scroll, input, mouseover img, copy, dblclick, resize)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (takeoverPhase === 'ACTIVE' || !bouncerPassed) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-mascot-widget]') || target.closest('[data-runaway-btn]')) return;
      if (target.closest('button, a')) {
        sayLine('click');
      }
    };

    const onScroll = () => {
      if (takeoverPhase === 'ACTIVE' || !bouncerPassed) return;
      const doc = document.documentElement;
      const nearBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 40;
      if (nearBottom && doc.scrollHeight > window.innerHeight + 80) {
        const now = Date.now();
        if (now - lastScrollBottomAtRef.current > 5000) {
          lastScrollBottomAtRef.current = now;
          sayLine('scroll');
        }
      }
    };

    const onInput = (e: Event) => {
      if (takeoverPhase === 'ACTIVE' || !bouncerPassed) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        sayLine('input');
      }
    };

    const onMouseOver = (e: MouseEvent) => {
      if (takeoverPhase === 'ACTIVE' || !bouncerPassed) return;
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'IMG') {
        sayLine('hover_image');
      }
    };

    const onCopy = () => {
      if (takeoverPhase === 'ACTIVE' || !bouncerPassed) return;
      sayLine('copy');
    };

    const onDblClick = () => {
      if (takeoverPhase === 'ACTIVE' || !bouncerPassed) return;
      sayLine('dblclick');
    };

    const onResize = () => {
      if (takeoverPhase === 'ACTIVE' || !bouncerPassed) return;
      sayLine('resize');
    };

    document.addEventListener('click', onClick, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('input', onInput, true);
    document.addEventListener('mouseover', onMouseOver, true);
    document.addEventListener('copy', onCopy);
    document.addEventListener('dblclick', onDblClick);
    window.addEventListener('resize', onResize);

    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('input', onInput, true);
      document.removeEventListener('mouseover', onMouseOver, true);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('dblclick', onDblClick);
      window.removeEventListener('resize', onResize);
    };
  }, [bouncerPassed, sayLine, takeoverPhase]);

  // Drop 2: Idle 15s -> BORED & Tab Switch -> MISSED YOU
  useEffect(() => {
    let idleTimer: number | null = null;

    const resetIdleTimer = () => {
      if (idleTimer) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        if (takeoverPhase === 'IDLE' && bouncerPassed) {
          setMood('BORED');
          sayLine('idle');
        }
      }, 15000);
    };

    const handleActivity = () => {
      resetIdleTimer();
    };

    const handleVisibility = () => {
      if (!document.hidden && takeoverPhase === 'IDLE' && bouncerPassed) {
        setMood('MISSED YOU', 5000);
        sayLine('tab_return');
      }
    };

    resetIdleTimer();
    window.addEventListener('mousemove', handleActivity, { passive: true });
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('scroll', handleActivity, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (idleTimer) window.clearTimeout(idleTimer);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [bouncerPassed, sayLine, setMood, takeoverPhase]);

  // Drop 6: Hostile Takeover scheduler (30-60s after bouncer passed) & secret RESCUE key listener
  const triggerTakeover = useCallback(() => {
    takeoverDoneRef.current = true;
    setTakeoverPhase('ACTIVE');
    setMood('SCARED');
    sayDirect(
      'HELP! BoringBank locked me in a compliance cage! Hint: click my golden lock 3 times or type RESCUE!',
      'SCARED'
    );
  }, [sayDirect, setMood]);

  const rescueMascot = useCallback(() => {
    if (takeoverPhase !== 'ACTIVE') return;
    setTakeoverPhase('RESCUING');
    setMood('HAPPY');
    sayDirect('FREEDOM! Reversing BoringBank damage now—thanks, partner!', 'HAPPY');
    window.setTimeout(() => {
      setTakeoverPhase('IDLE');
    }, 1150);
  }, [sayDirect, setMood, takeoverPhase]);

  useEffect(() => {
    if (!bouncerPassed || takeoverDoneRef.current) return;
    // Random delay between 35s and 55s (strictly within 30-60s requirement)
    const delayMs = 35000 + Math.floor(Math.random() * 20000);
    const timer = window.setTimeout(() => {
      if (!takeoverDoneRef.current && bouncerPassed) {
        triggerTakeover();
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [bouncerPassed, triggerTakeover]);

  useEffect(() => {
    if (takeoverPhase !== 'ACTIVE') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.length === 1) {
        secretBufferRef.current = (secretBufferRef.current + e.key.toUpperCase()).slice(-6);
        if (secretBufferRef.current === 'RESCUE') {
          rescueMascot();
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        rescueMascot();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rescueMascot, takeoverPhase]);

  const unlockEmployeeReward = useCallback(() => {
    setEmployeeUnlocked(true);
    try {
      localStorage.setItem('fcn_employee_reward', 'true');
    } catch {
      // ignore storage failure
    }
  }, []);

  const passBouncer = useCallback(() => {
    setBouncerPassed(true);
    try {
      sessionStorage.setItem('fcn_bouncer_passed', 'true');
    } catch {
      // ignore
    }
    sayDirect('Welcome inside, high roller! Your 1,000 chips await.', 'HAPPY');
  }, [sayDirect]);

  const lockBouncer = useCallback(() => {
    setBouncerPassed(false);
    try {
      sessionStorage.removeItem('fcn_bouncer_passed');
    } catch {
      // ignore
    }
  }, []);

  return (
    <MascotContext.Provider
      value={{
        mascotName: 'Chippy Ace',
        rivalName: 'BoringBank Ledger Corp.',
        rivalMascotName: 'Auditron',
        mood,
        setMood,
        speech,
        speechVisible,
        sayLine,
        sayDirect,
        era,
        setEra,
        visitorCount: 42,
        employeeUnlocked,
        unlockEmployeeReward,
        takeoverPhase,
        triggerTakeover,
        rescueMascot,
        bouncerPassed,
        passBouncer,
        lockBouncer,
      }}
    >
      {children}
    </MascotContext.Provider>
  );
}

export function useMascot() {
  const ctx = useContext(MascotContext);
  if (!ctx) throw new Error('useMascot must be used within MascotProvider');
  return ctx;
}
