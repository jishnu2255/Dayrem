import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Gift,
  Instagram,
  MessageCircle,
  PartyPopper,
  Pencil,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { BirthdayComputed, Friend, WishTemplateId } from '../types/birthday';
import { buildWishMessage, getInstagramUrl } from '../utils/birthdayMath';
import { Avatar } from './Avatar';
import { fireConfettiBurst, triggerHaptic } from '../lib/confetti';

interface FriendProfileModalProps {
  item: BirthdayComputed | null;
  initialFocusWish?: boolean;
  showZodiac: boolean;
  onClose: () => void;
  onEdit: (friend: Friend) => void;
  onDelete: (friend: Friend) => void;
  onUpdateFriend: (updated: Friend) => void;
}

const WISH_TEMPLATES: { id: WishTemplateId; label: string }[] = [
  { id: 'heartfelt', label: 'Heartfelt' },
  { id: 'party', label: 'Party' },
  { id: 'short', label: 'Short' },
  { id: 'milestone', label: 'Milestone' },
];

export function FriendProfileModal({
  item,
  initialFocusWish = false,
  showZodiac,
  onClose,
  onEdit,
  onDelete,
  onUpdateFriend,
}: FriendProfileModalProps) {
  const [activeTemplate, setActiveTemplate] = useState<WishTemplateId>('heartfelt');
  const [wishText, setWishText] = useState('');
  const [copiedHandle, setCopiedHandle] = useState(false);
  const [copiedWish, setCopiedWish] = useState(false);
  const [newGiftLabel, setNewGiftLabel] = useState('');
  const [showWishComposer, setShowWishComposer] = useState(initialFocusWish);

  useEffect(() => {
    if (!item) return;
    const defaultTpl: WishTemplateId = item.isMilestone ? 'milestone' : 'heartfelt';
    setActiveTemplate(defaultTpl);
    setWishText(buildWishMessage(defaultTpl, item.friend.name, item.turningAge));
    setShowWishComposer(initialFocusWish || item.isToday);
    setCopiedHandle(false);
    setCopiedWish(false);
    setNewGiftLabel('');
  }, [item?.friend.id, initialFocusWish]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const { friend } = item;
  const igUrl = getInstagramUrl(friend.instagram);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(wishText)}`;

  const handleSelectTemplate = (tpl: WishTemplateId) => {
    setActiveTemplate(tpl);
    setWishText(buildWishMessage(tpl, friend.name, item.turningAge));
    setCopiedWish(false);
  };

  const handleCopyText = async (text: string, which: 'handle' | 'wish') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback copy
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    triggerHaptic(10);
    if (which === 'handle') {
      setCopiedHandle(true);
      setTimeout(() => setCopiedHandle(false), 1800);
    } else {
      setCopiedWish(true);
      setTimeout(() => setCopiedWish(false), 1800);
    }
  };

  const handleToggleGift = (giftId: string) => {
    triggerHaptic(8);
    const updated: Friend = {
      ...friend,
      gifts: friend.gifts.map((g) => (g.id === giftId ? { ...g, checked: !g.checked } : g)),
      updatedAt: new Date().toISOString(),
    };
    onUpdateFriend(updated);
  };

  const handleAddGift = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newGiftLabel.trim();
    if (!cleaned) return;
    triggerHaptic(10);
    const updated: Friend = {
      ...friend,
      gifts: [
        ...friend.gifts,
        { id: `gift-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, label: cleaned, checked: false },
      ],
      updatedAt: new Date().toISOString(),
    };
    onUpdateFriend(updated);
    setNewGiftLabel('');
  };

  const handleRemoveGift = (giftId: string) => {
    const updated: Friend = {
      ...friend,
      gifts: friend.gifts.filter((g) => g.id !== giftId),
      updatedAt: new Date().toISOString(),
    };
    onUpdateFriend(updated);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111322]/45 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[92vh] bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-[#E6E9F2]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hero Header */}
        <div className="relative h-52 sm:h-56 shrink-0 bg-[#F1F3F9]">
          <Avatar
            name={friend.name}
            photoUrl={friend.photoUrl}
            accentTone={friend.accentTone}
            size="hero"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111322]/85 via-[#111322]/30 to-[#111322]/20 pointer-events-none" />

          {/* Top Bar Controls */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold tabular-nums backdrop-blur-md ${
                item.isToday
                  ? 'bg-[#E6007A] text-white shadow-[0_0_20px_rgba(255,30,142,0.55)]'
                  : item.isTomorrow
                    ? 'bg-[#00A8C6] text-white'
                    : 'bg-white/92 text-[#111322]'
              }`}
            >
              {item.countdownLabel}
            </span>

            <div className="flex items-center gap-2">
              {item.isToday && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(16);
                    fireConfettiBurst(0.5, 0.3);
                  }}
                  aria-label="Trigger confetti celebration"
                  className="w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#E6007A] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <PartyPopper className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close friend profile"
                className="w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#111322] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Identity Overlay */}
          <div className="absolute bottom-4 left-5 right-5 text-white">
            <p className="text-xs font-medium text-white/85 flex flex-wrap items-center gap-1.5">
              <span>{friend.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{item.formattedBirthdayFull}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Born {friend.dob}</span>
              {showZodiac && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {item.zodiac.symbol} {item.zodiac.name}
                  </span>
                </>
              )}
            </p>
            <h2 id="profile-modal-title" className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
              {friend.name}
            </h2>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* Quick Stat Strip */}
          <div className="grid grid-cols-3 gap-3 pb-5 border-b border-[#E6E9F2]">
            <div>
              <p className="text-xs text-[#5A607A]">Current Age</p>
              <p className="text-xl font-mono font-semibold text-[#111322] tabular-nums mt-0.5">
                {item.currentAge}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A607A]">Turning</p>
              <p
                className={`text-xl font-mono font-semibold tabular-nums mt-0.5 ${
                  item.isMilestone ? 'text-[#7C3AED]' : 'text-[#111322]'
                }`}
              >
                {item.turningAge}
                {item.isMilestone && (
                  <span className="ml-1.5 text-xs font-sans font-semibold text-[#D97706]">
                    Milestone
                  </span>
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A607A]">Days Left</p>
              <p className="text-xl font-mono font-semibold text-[#E6007A] tabular-nums mt-0.5">
                {item.daysRemaining}
              </p>
            </div>
          </div>

          {/* Instagram & Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {igUrl && friend.instagram ? (
              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href={igUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] rounded-xl bg-[#FFF0F7] hover:bg-[#FFE0F0] text-[#B80061] text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <Instagram className="w-4 h-4" />
                  @{friend.instagram}
                  <ExternalLink className="w-3.5 h-3.5 opacity-75" />
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyText(`@${friend.instagram}`, 'handle')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] text-xs font-medium text-[#111322] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedHandle ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#00A8C6]" />
                      Copied handle
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#5A607A]" />
                      Copy handle
                    </>
                  )}
                </button>
              </div>
            ) : (
              <span className="text-xs text-[#5A607A]">No Instagram handle linked</span>
            )}

            <button
              type="button"
              onClick={() => setShowWishComposer((prev) => !prev)}
              aria-expanded={showWishComposer}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl bg-[#E6007A] hover:bg-[#CC006B] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {showWishComposer ? 'Hide Quick Wish' : 'Quick Wish'}
            </button>
          </div>

          {/* Quick Wish Composer */}
          {showWishComposer && (
            <section
              aria-label="Quick Wish composer"
              className="rounded-2xl bg-[#F8F9FC] border border-[#E6E9F2] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#111322]">Quick Wish Templates</h3>
                <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-[#E6E9F2]">
                  {WISH_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        activeTemplate === tpl.id
                          ? 'bg-[#111322] text-white'
                          : 'text-[#5A607A] hover:text-[#111322]'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <label htmlFor="quick-wish-textarea" className="sr-only">
                Customize birthday message
              </label>
              <textarea
                id="quick-wish-textarea"
                rows={3}
                value={wishText}
                onChange={(e) => {
                  setWishText(e.target.value);
                  setCopiedWish(false);
                }}
                className="w-full rounded-xl border border-[#E6E9F2] bg-white px-3.5 py-2.5 text-sm text-[#111322] leading-relaxed focus:border-[#E6007A] focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyText(wishText, 'wish')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#111322] hover:bg-[#232742] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedWish ? <Check className="w-3.5 h-3.5 text-[#06D6F2]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedWish ? 'Copied Message' : 'Copy Message'}
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F1F3F9] text-[#111322] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#00A8C6]" />
                  Share via WhatsApp
                </a>

                {igUrl && (
                  <a
                    href={igUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F1F3F9] text-[#111322] text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Instagram className="w-3.5 h-3.5 text-[#E6007A]" />
                    Open Instagram
                  </a>
                )}
              </div>
            </section>
          )}

          {/* Notes */}
          <div>
            <h3 className="text-sm font-semibold text-[#111322] mb-1.5">Personal Notes</h3>
            <p className="text-sm text-[#5A607A] leading-relaxed">
              {friend.notes || 'No personal notes added yet.'}
            </p>
          </div>

          {/* Gift Ideas Checklist */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-semibold text-[#111322] flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#7C3AED]" />
                Gift Ideas Checklist
              </h3>
              <span className="text-xs text-[#5A607A] tabular-nums">
                {friend.gifts.filter((g) => g.checked).length} / {friend.gifts.length} ready
              </span>
            </div>

            {friend.gifts.length > 0 && (
              <ul className="space-y-2 mb-3">
                {friend.gifts.map((gift) => (
                  <li
                    key={gift.id}
                    className="flex items-center justify-between gap-2 py-2 px-3 rounded-xl bg-[#F8F9FC]"
                  >
                    <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={gift.checked}
                        onChange={() => handleToggleGift(gift.id)}
                        className="w-4 h-4 accent-[#E6007A] rounded cursor-pointer"
                      />
                      <span
                        className={`text-sm truncate ${
                          gift.checked ? 'line-through text-[#5A607A]' : 'text-[#111322]'
                        }`}
                      >
                        {gift.label}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveGift(gift.id)}
                      aria-label={`Remove gift idea ${gift.label}`}
                      className="w-8 h-8 rounded-lg hover:bg-white text-[#5A607A] hover:text-[#DC2626] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddGift} className="flex items-center gap-2">
              <label htmlFor="new-gift-input" className="sr-only">
                Add a gift idea
              </label>
              <input
                id="new-gift-input"
                type="text"
                placeholder="Add a gift idea..."
                value={newGiftLabel}
                onChange={(e) => setNewGiftLabel(e.target.value)}
                className="flex-1 min-h-[42px] rounded-xl border border-[#E6E9F2] bg-white px-3.5 text-sm text-[#111322] placeholder:text-[#8E95AE] focus:border-[#E6007A] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 min-h-[42px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] text-sm font-medium text-[#111322] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#E6007A]" />
                Add
              </button>
            </form>
          </div>

          {/* Reminder Summary */}
          <div className="text-xs text-[#5A607A] pt-2 border-t border-[#E6E9F2] flex flex-wrap items-center justify-between gap-2">
            <span>
              Reminders:{' '}
              {friend.reminder.useGlobal
                ? 'Using global schedule'
                : `${friend.reminder.offsets
                    .map((d) => (d === 0 ? 'On day' : `${d}d before`))
                    .join(', ')} at ${friend.reminder.time}`}
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-6 py-4 bg-[#F8F9FC] border-t border-[#E6E9F2] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onDelete(friend);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-sm font-medium text-[#DC2626] hover:bg-red-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(friend);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-[#111322] hover:bg-[#232742] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
            Edit Friend
          </button>
        </div>
      </div>
    </div>
  );
}
