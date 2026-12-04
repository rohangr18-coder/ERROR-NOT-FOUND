import { useEffect, useState } from 'react';
import type { EraMode, MascotMood } from '../types/mascot';

interface MascotFace3DProps {
  mood: MascotMood;
  era?: EraMode;
  size?: 'sm' | 'md' | 'lg';
  employeeUnlocked?: boolean;
  trapped?: boolean;
}

export function MascotFace3D({
  mood,
  era = 'now',
  size = 'md',
  employeeUnlocked = false,
  trapped = false,
}: MascotFace3DProps) {
  const [animClass, setAnimClass] = useState('animate-mascot-bounce');

  useEffect(() => {
    if (mood === 'ANNOYED' || mood === 'SCARED' || mood === 'PANICKING') {
      setAnimClass('animate-mascot-shake');
    } else if (mood === 'MISSED YOU' || mood === 'HAPPY') {
      setAnimClass('animate-mascot-spin');
    } else {
      setAnimClass('animate-mascot-bounce');
    }
    const t = window.setTimeout(() => setAnimClass(''), 600);
    return () => window.clearTimeout(t);
  }, [mood]);

  const dim =
    size === 'lg'
      ? 'w-24 h-24'
      : size === 'sm'
      ? 'w-14 h-14'
      : 'w-16 h-16';

  // Era-driven outer shell styling
  const shellStyle =
    era === '1999'
      ? 'bg-[#ffff00] border-4 border-[#000080] rounded-none shadow-[4px_4px_0_#ff00ff]'
      : era === '2010'
      ? 'bg-[linear-gradient(180deg,#fde047_0%,#f59e0b_55%,#b45309_100%)] border-2 border-white rounded-full shadow-[0_8px_18px_rgba(37,99,235,0.45),inset_0_2px_4px_rgba(255,255,255,0.9)]'
      : era === '2077'
      ? 'bg-[radial-gradient(circle_at_30%_30%,#00fff0_0%,#11052c_75%)] border-2 border-[#00fff0] rounded-full shadow-[0_0_20px_rgba(0,255,240,0.75)]'
      : mood === 'ANNOYED'
      ? 'bg-[radial-gradient(circle_at_30%_25%,#dc2626_0%,#7f1d1d_75%)] border-2 border-[#D4AF37] rounded-full shadow-xl'
      : mood === 'SCARED' || mood === 'PANICKING'
      ? 'bg-[radial-gradient(circle_at_30%_25%,#a1a1aa_0%,#27272a_80%)] border-2 border-[#EF4444] rounded-full shadow-xl'
      : 'bg-[radial-gradient(circle_at_30%_25%,#991B1B_0%,#18080B_85%)] border-2 border-[#D4AF37] rounded-full shadow-xl';

  // 3D tilt by mood
  const transform3D =
    mood === 'BORED'
      ? 'perspective(500px) rotateX(14deg) rotateY(-18deg)'
      : mood === 'ANNOYED'
      ? 'perspective(500px) rotateX(-10deg) rotateY(16deg)'
      : mood === 'SMUG'
      ? 'perspective(500px) rotateX(-14deg) rotateY(-20deg)'
      : mood === 'MISSED YOU'
      ? 'perspective(500px) rotateX(-8deg) rotateY(-12deg)'
      : mood === 'SCARED' || mood === 'PANICKING'
      ? 'perspective(500px) rotateX(12deg) rotateY(10deg)'
      : 'perspective(500px) rotateX(4deg) rotateY(-8deg)';

  // Eyes & Mouth per mood
  const renderFaceFeatures = () => {
    if (era === '2077') {
      return (
        <>
          {/* Cyber Visor */}
          <div
            className="w-[70%] h-2.5 bg-[#00fff0] rounded-xs shadow-[0_0_8px_#00fff0]"
            style={{ transform: 'translateZ(14px)' }}
          />
          <div
            className="mt-2 w-6 h-1 bg-[#ff00aa] rounded-full"
            style={{ transform: 'translateZ(12px)' }}
          />
        </>
      );
    }

    if (mood === 'SMUG') {
      return (
        <>
          {/* Asymmetrical raised eyebrow + half-lidded eyes */}
          <div className="flex items-center gap-3" style={{ transform: 'translateZ(16px)' }}>
            <div className="flex flex-col items-center">
              <span className="w-3 h-0.5 bg-[#D4AF37] -rotate-12 mb-0.5 rounded-full" />
              <span className="w-2.5 h-1.5 bg-[#F5EFE6] rounded-full" />
            </div>
            <div className="flex flex-col items-center">
              <span className="w-3 h-0.5 bg-[#D4AF37] rotate-6 mb-0.5 rounded-full" />
              <span className="w-2.5 h-1 bg-[#F5EFE6] rounded-full" />
            </div>
          </div>
          {/* Crooked smug grin */}
          <div
            className="mt-2 w-5 h-2 border-b-2 border-r-2 border-[#D4AF37] rounded-br-full -rotate-12"
            style={{ transform: 'translateZ(14px)' }}
          />
        </>
      );
    }

    if (mood === 'BORED') {
      return (
        <>
          <div className="flex gap-3" style={{ transform: 'translateZ(14px)' }}>
            <span className="w-2.5 h-1 bg-[#F5EFE6] rounded-full" />
            <span className="w-2.5 h-1 bg-[#F5EFE6] rounded-full" />
          </div>
          <div
            className="mt-2.5 w-5 h-0.5 bg-[#F5EFE6]/80 rounded-full"
            style={{ transform: 'translateZ(12px)' }}
          />
        </>
      );
    }

    if (mood === 'ANNOYED') {
      return (
        <>
          <div className="flex gap-3" style={{ transform: 'translateZ(14px)' }}>
            <span className="w-2.5 h-2 bg-[#F5EFE6] rounded-full rotate-12" />
            <span className="w-2.5 h-2 bg-[#F5EFE6] rounded-full -rotate-12" />
          </div>
          <div
            className="mt-2 w-5 h-2 border-t-2 border-[#F5EFE6] rounded-t-full"
            style={{ transform: 'translateZ(12px)' }}
          />
        </>
      );
    }

    if (mood === 'SCARED' || mood === 'PANICKING') {
      return (
        <>
          <div className="flex gap-2.5" style={{ transform: 'translateZ(14px)' }}>
            <span className="w-3 h-3 bg-white rounded-full flex items-center justify-center">
              <span className="w-1 h-1 bg-black rounded-full" />
            </span>
            <span className="w-3 h-3 bg-white rounded-full flex items-center justify-center">
              <span className="w-1 h-1 bg-black rounded-full" />
            </span>
          </div>
          <div
            className="mt-2 w-3.5 h-3.5 rounded-full border-2 border-[#F5EFE6] bg-[#0B0B0E]"
            style={{ transform: 'translateZ(12px)' }}
          />
        </>
      );
    }

    if (mood === 'NERVOUS' || mood === 'SAD') {
      return (
        <>
          <div className="flex gap-3" style={{ transform: 'translateZ(14px)' }}>
            <span className="w-2 h-2.5 bg-[#F5EFE6] rounded-full" />
            <span className="w-2 h-2.5 bg-[#F5EFE6] rounded-full" />
          </div>
          <div
            className="mt-2.5 w-5 h-1.5 border-t-2 border-[#F5EFE6] rounded-t-full"
            style={{ transform: 'translateZ(12px)' }}
          />
        </>
      );
    }

    if (mood === 'NEUTRAL') {
      return (
        <>
          <div className="flex gap-3" style={{ transform: 'translateZ(14px)' }}>
            <span className="w-2 h-2 bg-[#F5EFE6] rounded-full" />
            <span className="w-2 h-2 bg-[#F5EFE6] rounded-full" />
          </div>
          <div
            className="mt-2.5 w-4 h-0.5 bg-[#F5EFE6] rounded-full"
            style={{ transform: 'translateZ(12px)' }}
          />
        </>
      );
    }

    // HAPPY / MISSED YOU
    return (
      <>
        <div className="flex gap-3" style={{ transform: 'translateZ(14px)' }}>
          <span className="w-2.5 h-2.5 bg-[#F5EFE6] rounded-full shadow-[0_0_6px_rgba(212,175,55,0.6)]" />
          <span className="w-2.5 h-2.5 bg-[#F5EFE6] rounded-full shadow-[0_0_6px_rgba(212,175,55,0.6)]" />
        </div>
        <div
          className="mt-2 w-5 h-2.5 border-b-2 border-[#D4AF37] rounded-b-full"
          style={{ transform: 'translateZ(12px)' }}
        />
      </>
    );
  };

  return (
    <div className={`relative inline-flex items-center justify-center ${animClass}`}>
      {/* CEO / Employee of the Month Crown Reward */}
      {employeeUnlocked && (
        <div
          className="absolute -top-3 z-20 px-1.5 py-0.5 rounded bg-[#D4AF37] text-[#0B0B0E] text-[9px] font-bold tracking-wider shadow"
          title="Employee of the Month CEO Reward"
        >
          CEO
        </div>
      )}

      {/* 3D Chip Body */}
      <div
        className={`${dim} relative flex flex-col items-center justify-center transition-transform duration-300 select-none ${shellStyle}`}
        style={{
          transform: transform3D,
          transformStyle: 'preserve-3d',
        }}
        aria-label={`Chippy Ace looking ${mood.toLowerCase()}`}
      >
        {/* Inner Casino Chip Dashed Rim */}
        <div
          className="absolute inset-1.5 rounded-full border border-dashed border-[#D4AF37]/50 pointer-events-none"
          style={{ transform: 'translateZ(4px)' }}
        />

        {/* 2010 Specular Gloss */}
        {era === '2010' && (
          <div className="absolute top-1 left-2 right-2 h-1/3 rounded-full bg-white/45 pointer-events-none" />
        )}

        {/* Face Features */}
        <div className="relative z-10 flex flex-col items-center justify-center">
          {renderFaceFeatures()}
        </div>

        {/* Trapped Cage Bars Overlay during Hostile Takeover */}
        {trapped && (
          <div
            className="absolute inset-0 rounded-full border-2 border-cyan-400 bg-cyan-950/35 flex justify-evenly pointer-events-none"
            style={{ transform: 'translateZ(20px)' }}
          >
            <span className="w-0.5 h-full bg-cyan-300/80" />
            <span className="w-0.5 h-full bg-cyan-300/80" />
            <span className="w-0.5 h-full bg-cyan-300/80" />
          </div>
        )}
      </div>
    </div>
  );
}

export function RivalMascotFace3D({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dim = size === 'lg' ? 'w-24 h-24' : size === 'sm' ? 'w-12 h-12' : 'w-16 h-16';
  return (
    <div
      className={`${dim} relative rounded-xl border-2 border-[#06B6D4] bg-[linear-gradient(135deg,#083344_0%,#0f172a_100%)] shadow-[0_0_20px_rgba(6,182,212,0.35)] flex flex-col items-center justify-center select-none`}
      style={{
        transform: 'perspective(500px) rotateX(6deg) rotateY(10deg)',
        transformStyle: 'preserve-3d',
      }}
      aria-label="Auditron rival mascot"
    >
      <div className="flex gap-2.5" style={{ transform: 'translateZ(12px)' }}>
        <span className="w-3 h-1.5 bg-[#22D3EE] rounded-xs shadow-[0_0_6px_#22D3EE]" />
        <span className="w-3 h-1.5 bg-[#22D3EE] rounded-xs shadow-[0_0_6px_#22D3EE]" />
      </div>
      <div
        className="mt-2.5 w-6 h-1.5 border border-[#22D3EE]/70 flex items-center justify-evenly"
        style={{ transform: 'translateZ(10px)' }}
      >
        <span className="w-0.5 h-full bg-[#22D3EE]" />
        <span className="w-0.5 h-full bg-[#22D3EE]" />
      </div>
      <div className="mt-1 text-[8px] font-mono text-[#22D3EE] tracking-widest">AUDITRON</div>
    </div>
  );
}
