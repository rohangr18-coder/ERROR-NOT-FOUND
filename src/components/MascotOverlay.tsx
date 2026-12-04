import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, KeyRound, ShieldAlert, Sparkles } from 'lucide-react';
import { useMascot } from '../context/MascotContext';
import { MascotFace3D, RivalMascotFace3D } from './MascotFace3D';

export function MascotOverlay() {
  const {
    mascotName,
    rivalName,
    rivalMascotName,
    mood,
    speech,
    speechVisible,
    era,
    visitorCount,
    employeeUnlocked,
    takeoverPhase,
    triggerTakeover,
    rescueMascot,
    lockBouncer,
    sayDirect,
  } = useMascot();

  const [dockOpen, setDockOpen] = useState(false);
  const [lockClicks, setLockClicks] = useState(0);

  const handleKeyholeClick = () => {
    const next = lockClicks + 1;
    setLockClicks(next);
    if (next >= 3) {
      setLockClicks(0);
      rescueMascot();
    } else {
      sayDirect(
        `Keep clicking! ${3 - next} more turn${3 - next === 1 ? '' : 's'} on the lock (or type RESCUE)!`,
        'SCARED'
      );
    }
  };

  return (
    <>
      {/* Drop 4: Era 1999 Marquee & Visitor Counter Strip */}
      {era === '1999' && (
        <div className="bg-[#000080] border-b-2 border-[#00ffff] px-4 py-1.5 overflow-hidden text-xs text-[#ffff00] flex items-center justify-between gap-4">
          <div className="flex-1 overflow-hidden whitespace-nowrap">
            <div className="inline-block era-1999-marquee font-bold">
              *** WELCOME TO FEST CASINO NIGHT 1999 *** FREE 1,000 CYBER-CHIPS *** BEST VIEWED IN NETSCAPE NAVIGATOR 800x600 ***
            </div>
          </div>
          <div className="shrink-0 bg-black border border-white px-2 py-0.5 font-mono text-[#00ff00] era-1999-blink">
            You are visitor #{String(visitorCount).padStart(6, '0')}
          </div>
        </div>
      )}

      {/* Drop 4: Era 2010 Web 2.0 Banner */}
      {era === '2010' && (
        <div className="bg-gradient-to-r from-sky-600 via-blue-500 to-indigo-600 px-4 py-1.5 text-center text-xs font-semibold text-white shadow">
          FEST CASINO NIGHT · WEB 2.0 BETA · Now with Glossy Gradients &amp; Drop Shadows!
        </div>
      )}

      {/* Drop 6: Hostile Takeover Rival Banner & Trapped Mascot Rescue */}
      {takeoverPhase === 'ACTIVE' && (
        <div className="fixed inset-x-0 top-28 z-40 mx-auto max-w-4xl px-4 pt-4">
          <div className="rounded-xl border-2 border-[#06B6D4] bg-[#082f49]/95 backdrop-blur-md p-5 shadow-[0_0_35px_rgba(6,182,212,0.45)] flex flex-col md:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <RivalMascotFace3D size="md" />
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-[#22D3EE] flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Hostile Takeover · {rivalName}
                </p>
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  &ldquo;Don&apos;t worry, we fixed it.&rdquo; — {rivalMascotName}
                </h2>
                <p className="text-xs text-cyan-200 mt-0.5">
                  Your reckless college casino has been liquidated into strict corporate spreadsheets.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 rounded-lg border border-cyan-400/40 bg-slate-950/80 px-4 py-2.5">
              <MascotFace3D mood="SCARED" era={era} size="sm" trapped />
              <div className="text-xs text-cyan-100">
                <p className="font-bold text-amber-300">{mascotName} is trapped!</p>
                <p className="text-[11px] text-cyan-200">
                  Hint: Click the keyhole ({lockClicks}/3) or type <span className="font-mono font-bold text-white">RESCUE</span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleKeyholeClick}
                title="Secret Golden Keyhole"
                className="p-2 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 transition-transform active:scale-95"
                aria-label="Click golden keyhole to rescue Chippy Ace"
              >
                <KeyRound className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Persistent Mascot & Commentator Dock (Bottom Left) */}
      <div
        data-mascot-widget="true"
        className="fixed bottom-4 left-4 z-40 flex flex-col items-start gap-2.5 max-w-[calc(100vw-2rem)]"
      >
        {/* Expandable Control Drawer: Extras */}
        {dockOpen && (
          <div className="w-72 rounded-xl border border-white/15 bg-[#14141B]/95 backdrop-blur-md p-4 shadow-2xl space-y-3">
            <div className="flex flex-col gap-1.5 text-xs">
              <Link
                to="/interview"
                onClick={() => setDockOpen(false)}
                className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#F5EFE6] font-medium flex items-center justify-between"
              >
                <span>Interview Showdown</span>
                <span className="text-[#D4AF37]">Play →</span>
              </Link>
              <Link
                to="/reviews"
                onClick={() => setDockOpen(false)}
                className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#F5EFE6] font-medium flex items-center justify-between"
              >
                <span>Feedback Ledger</span>
                <span className="text-[#D4AF37]">View →</span>
              </Link>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDockOpen(false);
                  triggerTakeover();
                }}
                className="flex-1 py-1.5 px-2.5 rounded-md border border-cyan-500/40 bg-cyan-950/50 hover:bg-cyan-900/50 text-[11px] font-semibold text-cyan-200"
              >
                Test Takeover
              </button>
              <button
                type="button"
                onClick={() => {
                  setDockOpen(false);
                  lockBouncer();
                }}
                className="flex-1 py-1.5 px-2.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-[#F5EFE6]"
              >
                Test Bouncer
              </button>
            </div>
          </div>
        )}

        {/* Mascot + Speech Bubble Row */}
        <div className="flex items-end gap-3">
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDockOpen((prev) => !prev)}
              className="group relative focus:outline-none"
              aria-label="Toggle Chippy Ace controls and Time Machine"
            >
              <MascotFace3D
                mood={mood}
                era={era}
                size="md"
                employeeUnlocked={employeeUnlocked}
                trapped={takeoverPhase === 'ACTIVE'}
              />
            </button>
            <button
              type="button"
              onClick={() => setDockOpen((prev) => !prev)}
              className="mt-1 inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#14141B]/95 px-2 py-0.5 text-[10px] font-semibold text-[#F5EFE6] shadow"
            >
              <span>{mascotName}</span>
              <span className="text-[#D4AF37]">· {mood}</span>
              {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            </button>
          </div>

          {/* Speech Bubble (fades out after 3 seconds) */}
          {speech && (
            <div
              className={`max-w-[250px] sm:max-w-xs rounded-xl border border-[#D4AF37]/35 bg-[#16161D]/95 px-3.5 py-2.5 text-xs leading-relaxed text-[#F5EFE6] shadow-xl transition-opacity duration-500 ${
                speechVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <div className="flex items-center gap-1 text-[10px] font-semibold text-[#D4AF37] mb-0.5">
                <Sparkles className="w-3 h-3" />
                <span>{mascotName}</span>
              </div>
              <p>{speech}</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
