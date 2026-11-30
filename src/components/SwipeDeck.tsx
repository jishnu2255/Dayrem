import { useCallback, useEffect } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  PartyPopper,
  RotateCcw,
  Send,
  UserRound,
} from 'lucide-react';
import type { BirthdayComputed } from '../types/birthday';
import { Avatar } from './Avatar';
import { fireConfettiBurst, triggerHaptic } from '../lib/confetti';

interface SwipeDeckProps {
  items: BirthdayComputed[];
  activeIndex: number;
  onIndexChange: (nextIndex: number) => void;
  onSelectFriend: (id: string, openWish?: boolean) => void;
  onAddFriend: () => void;
  showZodiac: boolean;
}

export function SwipeDeck({
  items,
  activeIndex,
  onIndexChange,
  onSelectFriend,
  onAddFriend,
  showZodiac,
}: SwipeDeckProps) {
  const total = items.length;
  const safeIndex = total > 0 ? Math.min(activeIndex, total - 1) : 0;
  const current = items[safeIndex];

  const handleNext = useCallback(() => {
    if (total <= 1) return;
    triggerHaptic(10);
    onIndexChange((safeIndex + 1) % total);
  }, [onIndexChange, safeIndex, total]);

  const handlePrev = useCallback(() => {
    if (total <= 1) return;
    triggerHaptic(10);
    onIndexChange((safeIndex - 1 + total) % total);
  }, [onIndexChange, safeIndex, total]);

  const handleReset = useCallback(() => {
    triggerHaptic(12);
    onIndexChange(0);
  }, [onIndexChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev]);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -70 || info.velocity.x < -380) {
      handleNext();
    } else if (info.offset.x > 70 || info.velocity.x > 380) {
      handlePrev();
    }
  };

  if (total === 0 || !current) {
    return (
      <section
        aria-label="Upcoming birthdays deck"
        className="bg-white border border-[#E6E9F2] rounded-3xl p-8 flex flex-col items-center justify-center text-center min-h-[460px] pearl-card-shadow"
      >
        <div className="w-14 h-14 rounded-2xl bg-[#FFF0F7] text-[#E6007A] flex items-center justify-center mb-4">
          <PartyPopper className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-semibold text-[#111322]">Your celebration deck is empty</h2>
        <p className="text-sm text-[#5A607A] mt-2 max-w-xs">
          Add your first friend or import a spreadsheet to start counting down to every birthday.
        </p>
        <button
          type="button"
          onClick={onAddFriend}
          className="mt-6 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#E6007A] hover:bg-[#CC006B] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Add First Friend
        </button>
      </section>
    );
  }

  const nextCard = total > 1 ? items[(safeIndex + 1) % total] : null;
  const thirdCard = total > 2 ? items[(safeIndex + 2) % total] : null;

  return (
    <section
      aria-label="Upcoming birthdays deck"
      className="flex flex-col h-full justify-between"
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-[#111322] tracking-tight">
            Upcoming Deck
          </h2>
          <p className="text-xs text-[#5A607A] mt-0.5 tabular-nums">
            Card {safeIndex + 1} of {total} · Swipe or use arrow keys
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {safeIndex > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] text-xs font-medium text-[#111322] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#E6007A]" />
              Reset to Next
            </button>
          )}
        </div>
      </div>

      {/* Card Stack Container */}
      <div className="relative flex-1 min-h-[430px] sm:min-h-[450px] flex items-center justify-center">
        {/* Third depth card */}
        {thirdCard && (
          <div
            aria-hidden="true"
            className="absolute inset-x-5 top-5 bottom-0 rounded-3xl bg-white/75 border border-[#E6E9F2] scale-[0.93] translate-y-4 pointer-events-none"
          />
        )}
        {/* Second depth card */}
        {nextCard && (
          <div
            aria-hidden="true"
            className="absolute inset-x-2.5 top-2.5 bottom-1 rounded-3xl bg-white/90 border border-[#E6E9F2] scale-[0.965] translate-y-2 pointer-events-none"
          />
        )}

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.article
            key={current.friend.id}
            drag={total > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.65}
            onDragEnd={handleDragEnd}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, x: -120, rotate: -6, transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            whileDrag={{ rotate: 2, cursor: 'grabbing' }}
            className={`relative z-10 w-full h-full min-h-[430px] rounded-3xl bg-white overflow-hidden flex flex-col justify-between border select-none ${
              current.isToday
                ? 'border-[#FF1E8E]/50 neon-glow-magenta'
                : 'border-[#E6E9F2] pearl-card-shadow'
            }`}
          >
            {/* Portrait Media Top */}
            <div className="relative h-60 sm:h-64 w-full overflow-hidden bg-[#F1F3F9]">
              <Avatar
                name={current.friend.name}
                photoUrl={current.friend.photoUrl}
                accentTone={current.friend.accentTone}
                size="hero"
              />
              {/* Measured contrast scrim for crisp readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#111322]/80 via-[#111322]/20 to-transparent pointer-events-none" />

              {/* Top Overlay: Neon-accented Countdown Pill + Celebrate Trigger */}
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold tabular-nums backdrop-blur-md whitespace-nowrap ${
                    current.isToday
                      ? 'bg-[#E6007A] text-white shadow-[0_0_20px_rgba(255,30,142,0.55)]'
                      : current.isTomorrow
                        ? 'bg-[#00A8C6] text-white shadow-[0_0_18px_rgba(6,214,242,0.45)]'
                        : 'bg-white/92 text-[#111322] border border-white/80'
                  }`}
                >
                  {current.countdownLabel}
                </span>

                {current.isToday && (
                  <button
                    type="button"
                    aria-label={`Launch confetti for ${current.friend.name}`}
                    onClick={() => {
                      triggerHaptic(18);
                      fireConfettiBurst(0.38, 0.35);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-full bg-white/92 hover:bg-white text-[#E6007A] text-xs font-semibold backdrop-blur-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <PartyPopper className="w-3.5 h-3.5" />
                    Celebrate
                  </button>
                )}
              </div>

              {/* Bottom Media Caption */}
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <p className="text-xs font-medium text-white/85 flex items-center gap-1.5">
                  <span>{current.friend.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{current.formattedBirthdayFull}</span>
                  {showZodiac && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {current.zodiac.symbol} {current.zodiac.name}
                      </span>
                    </>
                  )}
                </p>
                <h3 className="text-2xl font-bold tracking-tight mt-0.5 truncate">
                  {current.friend.name}
                </h3>
              </div>
            </div>

            {/* Card Body & Actions */}
            <div className="p-5 flex-1 flex flex-col justify-between gap-4 bg-white">
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-medium text-[#5A607A]">Turning</span>
                    <span
                      className={`text-2xl font-mono font-semibold tabular-nums ${
                        current.isMilestone ? 'text-[#7C3AED]' : 'text-[#111322]'
                      }`}
                    >
                      {current.turningAge}
                    </span>
                    {current.isMilestone && (
                      <span className="text-xs font-semibold text-[#D97706]">
                        · Milestone year
                      </span>
                    )}
                  </div>
                  {current.friend.instagram && (
                    <span className="text-xs text-[#5A607A] font-mono truncate max-w-[140px]">
                      @{current.friend.instagram}
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#5A607A] line-clamp-2 leading-relaxed">
                  {current.friend.notes || 'No notes saved yet. Open profile to add gift ideas or birthday notes.'}
                </p>
              </div>

              <div className="flex items-center gap-2.5 pt-2 border-t border-[#F1F3F9]">
                <button
                  type="button"
                  onClick={() => onSelectFriend(current.friend.id, true)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#E6007A] hover:bg-[#CC006B] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Quick Wish
                </button>
                <button
                  type="button"
                  onClick={() => onSelectFriend(current.friend.id, false)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] text-[#111322] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserRound className="w-4 h-4 text-[#5A607A]" />
                  Profile
                </button>
              </div>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>

      {/* Deck Navigation Controls */}
      <div className="mt-6 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handlePrev}
          disabled={total <= 1}
          aria-label="Previous upcoming birthday card"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] disabled:opacity-40 text-sm font-medium text-[#111322] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </button>

        <div className="flex items-center gap-1.5" aria-hidden="true">
          {items.slice(0, Math.min(total, 7)).map((item, idx) => {
            const isActive = idx === safeIndex % Math.min(total, 7);
            return (
              <span
                key={item.friend.id}
                className={`h-1.5 rounded-full transition-all ${
                  isActive ? 'w-5 bg-[#E6007A]' : 'w-1.5 bg-[#D5DAE8]'
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleNext}
          disabled={total <= 1}
          aria-label="Next upcoming birthday card"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] disabled:opacity-40 text-sm font-medium text-[#111322] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
