import { useEffect, useRef, useState } from 'react';
import { Camera, Crop, Trash2, Upload, X } from 'lucide-react';
import type { Friend, FriendCategory } from '../types/birthday';
import { FRIEND_CATEGORIES } from '../types/birthday';
import { normalizeInstagramHandle, parseIsoDateParts } from '../utils/birthdayMath';
import { Avatar } from './Avatar';
import { triggerHaptic } from '../lib/confetti';

interface FriendFormModalProps {
  isOpen: boolean;
  editingFriend: Friend | null;
  defaultDob?: string;
  onClose: () => void;
  onSave: (friend: Friend) => void;
}

const REMINDER_OPTIONS = [
  { value: 0, label: 'On birthday' },
  { value: 1, label: '1 day before' },
  { value: 3, label: '3 days before' },
  { value: 7, label: '7 days before' },
];

const ACCENT_TONES: Array<'magenta' | 'cyan' | 'violet' | 'gold'> = [
  'magenta',
  'cyan',
  'violet',
  'gold',
];

export function FriendFormModal({
  isOpen,
  editingFriend,
  defaultDob,
  onClose,
  onSave,
}: FriendFormModalProps) {
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [category, setCategory] = useState<FriendCategory>('Close Friends');
  const [instagram, setInstagram] = useState('');
  const [notes, setNotes] = useState('');
  const [giftsRaw, setGiftsRaw] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [accentTone, setAccentTone] = useState<'magenta' | 'cyan' | 'violet' | 'gold'>('magenta');
  const [useGlobalReminder, setUseGlobalReminder] = useState(true);
  const [customOffsets, setCustomOffsets] = useState<number[]>([0, 1]);
  const [customTime, setCustomTime] = useState('09:00');
  const [error, setError] = useState<string | null>(null);

  // Built-in interactive crop & compression state
  const [pendingRawImage, setPendingRawImage] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffsetX, setCropOffsetX] = useState(0);
  const [cropOffsetY, setCropOffsetY] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setPendingRawImage(null);
    setCropZoom(1);
    setCropOffsetX(0);
    setCropOffsetY(0);

    if (editingFriend) {
      setName(editingFriend.name);
      setDob(editingFriend.dob);
      setCategory(editingFriend.category);
      setInstagram(editingFriend.instagram ?? '');
      setNotes(editingFriend.notes);
      setGiftsRaw(editingFriend.gifts.map((g) => g.label).join(', '));
      setPhotoUrl(editingFriend.photoUrl);
      setAccentTone(editingFriend.accentTone ?? 'magenta');
      setUseGlobalReminder(editingFriend.reminder.useGlobal);
      setCustomOffsets(editingFriend.reminder.offsets);
      setCustomTime(editingFriend.reminder.time);
    } else {
      setName('');
      setDob(defaultDob ?? '');
      setCategory('Close Friends');
      setInstagram('');
      setNotes('');
      setGiftsRaw('');
      setPhotoUrl(undefined);
      setAccentTone(ACCENT_TONES[Math.floor(Math.random() * ACCENT_TONES.length)]);
      setUseGlobalReminder(true);
      setCustomOffsets([0, 1, 3]);
      setCustomTime('09:00');
    }
  }, [isOpen, editingFriend, defaultDob]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePhotoSelected = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingRawImage(reader.result);
        setCropZoom(1);
        setCropOffsetX(0);
        setCropOffsetY(0);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const applyCroppedPhoto = () => {
    if (!pendingRawImage) return;
    const img = new Image();
    img.onload = () => {
      const outputSize = 360;
      const canvas = document.createElement('canvas');
      canvas.width = outputSize;
      canvas.height = outputSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const minDim = Math.min(img.width, img.height);
      const cropSize = minDim / cropZoom;
      const maxShiftX = (img.width - cropSize) / 2;
      const maxShiftY = (img.height - cropSize) / 2;
      const sx = (img.width - cropSize) / 2 + (cropOffsetX / 100) * maxShiftX;
      const sy = (img.height - cropSize) / 2 + (cropOffsetY / 100) * maxShiftY;

      ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, outputSize, outputSize);
      const compressed = canvas.toDataURL('image/jpeg', 0.82);
      setPhotoUrl(compressed);
      setPendingRawImage(null);
      triggerHaptic(10);
    };
    img.src = pendingRawImage;
  };

  const toggleCustomOffset = (val: number) => {
    setCustomOffsets((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter your friend’s full name.');
      return;
    }

    const parsedDob = parseIsoDateParts(dob);
    if (!parsedDob) {
      setError('Please select a valid date of birth.');
      return;
    }

    const today = new Date();
    const dobDate = new Date(parsedDob.year, parsedDob.month - 1, parsedDob.day);
    if (dobDate > today) {
      setError('Date of birth cannot be in the future.');
      return;
    }

    const nowIso = new Date().toISOString();
    const existingGiftsMap = new Map(
      (editingFriend?.gifts ?? []).map((g) => [g.label.toLowerCase(), g])
    );

    const parsedGifts = giftsRaw
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label, idx) => {
        const existing = existingGiftsMap.get(label.toLowerCase());
        return (
          existing ?? {
            id: `gift-${Date.now()}-${idx}`,
            label,
            checked: false,
          }
        );
      });

    const saved: Friend = {
      id: editingFriend?.id ?? `friend-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      dob,
      category,
      photoUrl,
      accentTone,
      instagram: normalizeInstagramHandle(instagram) || undefined,
      notes: notes.trim(),
      gifts: parsedGifts,
      reminder: {
        useGlobal: useGlobalReminder,
        offsets: customOffsets.length > 0 ? customOffsets : [0],
        time: customTime || '09:00',
      },
      createdAt: editingFriend?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    triggerHaptic(14);
    onSave(saved);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="friend-form-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111322]/45 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-[#E6E9F2]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6E9F2] flex items-center justify-between">
          <h2 id="friend-form-title" className="text-lg font-semibold text-[#111322]">
            {editingFriend ? 'Edit Friend' : 'Add Friend'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="w-10 h-10 rounded-xl hover:bg-[#F8F9FC] flex items-center justify-center text-[#5A607A] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form id="friend-crud-form" onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* Profile Photo Picker + Built-in Square Cropper */}
          <div className="space-y-3">
            <span className="block text-xs font-medium text-[#5A607A]">Profile Photo</span>
            {pendingRawImage ? (
              <div className="rounded-2xl border border-[#E6E9F2] bg-[#F8F9FC] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111322] flex items-center gap-1.5">
                    <Crop className="w-3.5 h-3.5 text-[#E6007A]" />
                    Crop & Compress Square Thumbnail
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingRawImage(null)}
                    className="text-xs text-[#5A607A] hover:text-[#111322] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="w-40 h-40 mx-auto rounded-2xl overflow-hidden border-2 border-[#E6007A] bg-white relative">
                  <img
                    src={pendingRawImage}
                    alt="Crop preview"
                    className="w-full h-full object-cover"
                    style={{
                      transform: `scale(${cropZoom}) translate(${-cropOffsetX * 0.25}%, ${-cropOffsetY * 0.25}%)`,
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-[#5A607A]">Zoom ({cropZoom.toFixed(1)}x)</span>
                    <input
                      type="range"
                      min={1}
                      max={2.4}
                      step={0.1}
                      value={cropZoom}
                      onChange={(e) => setCropZoom(Number(e.target.value))}
                      className="w-full accent-[#E6007A]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#5A607A]">Pan X</span>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={cropOffsetX}
                      onChange={(e) => setCropOffsetX(Number(e.target.value))}
                      className="w-full accent-[#E6007A]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#5A607A]">Pan Y</span>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={cropOffsetY}
                      onChange={(e) => setCropOffsetY(Number(e.target.value))}
                      className="w-full accent-[#E6007A]"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={applyCroppedPhoto}
                  className="w-full py-2 min-h-[40px] rounded-xl bg-[#111322] hover:bg-[#232742] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Apply Cropped Photo
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Avatar
                  name={name || 'New Friend'}
                  photoUrl={photoUrl}
                  accentTone={accentTone}
                  size="xl"
                />
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] text-xs font-semibold text-[#111322] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {photoUrl ? <Camera className="w-3.5 h-3.5 text-[#E6007A]" /> : <Upload className="w-3.5 h-3.5 text-[#E6007A]" />}
                      {photoUrl ? 'Change Photo' : 'Upload Photo'}
                    </button>
                    {photoUrl && (
                      <button
                        type="button"
                        onClick={() => setPhotoUrl(undefined)}
                        className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#5A607A]">
                    Automatically cropped to 360px square and compressed for instant loading.
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePhotoSelected(e.target.files?.[0])}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Full Name & DOB */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A607A]">Full Name *</span>
              <input
                type="text"
                required
                placeholder="e.g. Priya Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white px-3.5 text-sm text-[#111322] focus:border-[#E6007A] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A607A]">Date of Birth *</span>
              <input
                type="date"
                required
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white px-3.5 text-sm font-mono text-[#111322] focus:border-[#E6007A] focus:outline-none"
              />
            </label>
          </div>

          {/* Category & Instagram */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A607A]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FriendCategory)}
                className="w-full min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white px-3.5 text-sm text-[#111322] focus:border-[#E6007A] focus:outline-none"
              >
                {FRIEND_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A607A]">Instagram Handle or Link</span>
              <input
                type="text"
                placeholder="@handle or instagram.com/..."
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white px-3.5 text-sm text-[#111322] focus:border-[#E6007A] focus:outline-none"
              />
            </label>
          </div>

          {/* Notes */}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#5A607A]">Personal Details & Notes</span>
            <textarea
              rows={2}
              placeholder="Favorite coffee, hobbies, relationship notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#E6E9F2] bg-white px-3.5 py-2.5 text-sm text-[#111322] focus:border-[#E6007A] focus:outline-none"
            />
          </label>

          {/* Gift Ideas */}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#5A607A]">
              Gift Ideas (comma-separated)
            </span>
            <input
              type="text"
              placeholder="Vinyl record, Pour-over kettle, Handwritten note"
              value={giftsRaw}
              onChange={(e) => setGiftsRaw(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white px-3.5 text-sm text-[#111322] focus:border-[#E6007A] focus:outline-none"
            />
          </label>

          {/* Per-Friend Reminder Schedule */}
          <div className="rounded-2xl bg-[#F8F9FC] border border-[#E6E9F2] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#111322]">Reminder Schedule</span>
              <label className="inline-flex items-center gap-2 text-xs text-[#5A607A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useGlobalReminder}
                  onChange={(e) => setUseGlobalReminder(e.target.checked)}
                  className="w-4 h-4 accent-[#E6007A] cursor-pointer"
                />
                Use global defaults
              </label>
            </div>

            {!useGlobalReminder && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap gap-2">
                  {REMINDER_OPTIONS.map((opt) => {
                    const active = customOffsets.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleCustomOffset(opt.value)}
                        className={`px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#111322] text-white'
                            : 'bg-white border border-[#E6E9F2] text-[#5A607A] hover:text-[#111322]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <label className="flex items-center gap-3 text-xs text-[#5A607A]">
                  <span>Notify at</span>
                  <input
                    type="time"
                    value={customTime}
                    onChange={(e) => setCustomTime(e.target.value)}
                    className="rounded-lg border border-[#E6E9F2] bg-white px-2.5 py-1.5 font-mono text-[#111322]"
                  />
                </label>
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F8F9FC] border-t border-[#E6E9F2] flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F1F3F9] text-sm font-medium text-[#111322] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="friend-crud-form"
            className="px-5 py-2 min-h-[44px] rounded-xl bg-[#E6007A] hover:bg-[#CC006B] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {editingFriend ? 'Save Changes' : 'Save Friend'}
          </button>
        </div>
      </div>
    </div>
  );
}
