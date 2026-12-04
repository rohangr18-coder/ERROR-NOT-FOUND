import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Crown } from 'lucide-react';
import { RunawayButton } from '../components/RunawayButton';
import { useAuth } from '../context/AuthContext';
import { useRealtimeLeaderboard } from '../hooks/useRealtimeCasino';
import { formatChips } from '../utils/format';

const GAMES_SHOWCASE = [
  {
    id: 'blackjack',
    title: 'Blackjack',
    image: '/src/assets/images/game_blackjack_felt_1796370190353.jpg',
    alt: 'Crimson and charcoal velvet blackjack table surface with gold markings',
    rules: 'Reach 21 without busting. Hit or Stand against a dealer drawing to 17. Pays 2x stake.',
    to: '/games/blackjack',
  },
  {
    id: 'dice-duel',
    title: 'Dice Duel',
    image: '/src/assets/images/game_dice_duel_1796370192931.jpg',
    alt: 'Two ivory casino dice with inlaid gold pips resting on dark slate',
    rules: 'Two ivory dice per side. Highest combined roll takes the pot at 2x stake.',
    to: '/games/dice-duel',
  },
  {
    id: 'high-card',
    title: 'High Card',
    image: '/src/assets/images/game_high_card_1796370194328.jpg',
    alt: 'Ace of Spades and King of Hearts ivory cards beside matte black and gold chips',
    rules: 'Single-draw showdown from a 52-card deck. Higher rank wins 2x stake instantly.',
    to: '/games/high-card',
  },
];

const HOW_TO_PLAY = [
  {
    step: '01. Claim Your Starting Stack',
    detail:
      'Register with your college email to receive 1,000 virtual festival chips and a verified player ID.',
  },
  {
    step: '02. Take a Seat at Live Tables',
    detail:
      'Browse real-time table availability across Blackjack, Dice Duel, and High Card lounges.',
  },
  {
    step: '03. Climb the Festival Leaderboard',
    detail:
      'Every verified round settles atomically to your ledger and updates the live top-10 rankings.',
  },
];

export function LandingPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { entries: leaderboard, loading: lbLoading } = useRealtimeLeaderboard(5);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
                College Fest Virtual Entertainment · Zero Real Money
              </p>
              <h1 className="mt-4 font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.08] tracking-tight text-[#F5EFE6]">
                THE NIGHT IS YOURS. THE CHIPS ARE YOURS.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#A8A29E] leading-relaxed max-w-xl">
                Step onto the festival floor with 1,000 complimentary virtual chips. Compete across Blackjack, Dice Duel, and High Card tables while live rankings update in real time.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {profile ? (
                  <RunawayButton
                    onClick={() => navigate('/dashboard')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-sm font-semibold text-[#F5EFE6] transition-colors whitespace-nowrap"
                  >
                    Enter Player Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </RunawayButton>
                ) : (
                  <>
                    <RunawayButton
                      onClick={() => navigate('/register')}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-sm font-semibold text-[#F5EFE6] transition-colors whitespace-nowrap"
                    >
                      Register Now
                      <ArrowRight className="w-4 h-4" />
                    </RunawayButton>
                    <Link
                      to="/login"
                      className="inline-flex items-center px-6 py-3 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-sm font-semibold text-[#F5EFE6] transition-colors whitespace-nowrap"
                    >
                      Login
                    </Link>
                  </>
                )}
              </div>

              <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#A8A29E]">
                <span>1,000 Starting Chips</span>
                <span aria-hidden="true">·</span>
                <span>Server-Verified RNG</span>
                <span aria-hidden="true">·</span>
                <span>No Real-Money Deposits</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-white/10 bg-[#16161D]">
                <img
                  src="/src/assets/images/hero_casino_night_1796370220080.jpg"
                  alt="Luxury festival casino table with crimson velvet felt, playing cards, dice, and gold poker chips"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0E]/85 via-[#0B0B0E]/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#D4AF37] font-medium">Main Festival Floor</p>
                    <p className="font-display text-lg font-semibold text-[#F5EFE6]">
                      Three Tables · Live Standings
                    </p>
                  </div>
                  <Link
                    to="/tables"
                    className="text-xs font-semibold text-[#F5EFE6] hover:text-[#D4AF37] transition-colors whitespace-nowrap"
                  >
                    View Tables →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Available Games Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
              Festival Games
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#F5EFE6]">
              Three Ways to Play
            </h2>
          </div>
          <Link
            to={profile ? '/games/blackjack' : '/register'}
            className="text-sm font-medium text-[#D4AF37] hover:text-[#E5C158] transition-colors whitespace-nowrap"
          >
            {profile ? 'Open Game Lounge →' : 'Claim 1,000 Chips to Play →'}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {GAMES_SHOWCASE.map((game) => (
            <div
              key={game.id}
              className="group rounded-xl border border-white/10 bg-[#16161D] overflow-hidden flex flex-col transition-colors hover:border-[#D4AF37]/40"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#111116]">
                <img
                  src={game.image}
                  alt={game.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#F5EFE6]">{game.title}</h3>
                  <p className="mt-2 text-sm text-[#A8A29E] leading-relaxed">{game.rules}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
                  <span className="text-xs text-[#A8A29E]">2x Winning Payout</span>
                  <Link
                    to={profile ? game.to : '/register'}
                    className="text-sm font-semibold text-[#D4AF37] hover:text-[#E5C158] transition-colors"
                  >
                    Play Now →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How to Play & Live Leaderboard Preview */}
      <section className="border-t border-white/10 bg-[#111116]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* How to Play */}
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37]">
              How to Play
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#F5EFE6]">
              From Sign-Up to High Roller
            </h2>
            <div className="mt-8 space-y-6">
              {HOW_TO_PLAY.map((item) => (
                <div key={item.step} className="pb-6 border-b border-white/10 last:border-b-0 last:pb-0">
                  <h3 className="text-base font-semibold text-[#F5EFE6]">{item.step}</h3>
                  <p className="mt-1.5 text-sm text-[#A8A29E] leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Live Leaderboard Preview */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-white/10 bg-[#16161D] p-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <Crown className="w-5 h-5 text-[#D4AF37]" />
                  <h2 className="font-display text-2xl font-bold text-[#F5EFE6]">
                    Live Leaderboard
                  </h2>
                </div>
                <Link
                  to="/leaderboard"
                  className="text-xs font-semibold text-[#D4AF37] hover:text-[#E5C158] transition-colors whitespace-nowrap"
                >
                  Full Standings →
                </Link>
              </div>

              {lbLoading ? (
                <div className="py-10 space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-10 rounded-lg bg-white/5 animate-pulse" />
                  ))}
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-[#A8A29E]">
                    No players ranked yet. Register to claim the #1 spot with 1,000 chips.
                  </p>
                  {!profile && (
                    <Link
                      to="/register"
                      className="mt-4 inline-flex px-4 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-xs font-semibold text-[#F5EFE6] transition-colors"
                    >
                      Register First Player
                    </Link>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-white/10 mt-2">
                  {leaderboard.map((entry, idx) => (
                    <div
                      key={entry.uid}
                      className="py-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span
                          className={`font-mono-tabular w-6 text-sm font-bold ${
                            idx === 0
                              ? 'text-[#D4AF37]'
                              : idx === 1
                              ? 'text-[#E7DEC8]'
                              : idx === 2
                              ? 'text-[#CD7F32]'
                              : 'text-[#A8A29E]'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F5EFE6] truncate">
                            {entry.fullName}
                          </p>
                          <p className="font-mono-tabular text-xs text-[#A8A29E]">
                            {entry.playerId} · {entry.wins} wins
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-tabular text-sm font-semibold text-[#D4AF37] whitespace-nowrap">
                        {formatChips(entry.balance)} Chips
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
