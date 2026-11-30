import type { AppSettings, Friend } from '../types/birthday';
import { formatIsoCivilDate, offsetCivilDate, toLocalCivilDate } from '../utils/birthdayMath';

export const DEFAULT_SETTINGS: AppSettings = {
  globalReminderOffsets: [0, 1, 3],
  globalReminderTime: '09:00',
  browserNotificationsEnabled: false,
  showZodiac: true,
  confettiOnToday: true,
};

/**
 * Generates deterministic, realistic friends anchored relative to the user's current
 * local date so Today, Tomorrow, This Month, and full 365-day countdown states are
 * always live and richly populated on first launch.
 */
export function buildSeedFriends(referenceDate: Date = new Date()): Friend[] {
  const today = toLocalCivilDate(referenceDate);
  const nowIso = referenceDate.toISOString();

  const dobFromOffset = (deltaDays: number, turningAge: number): string => {
    const target = offsetCivilDate(today, deltaDays);
    return formatIsoCivilDate({
      year: target.year - turningAge,
      month: target.month,
      day: target.day,
    });
  };

  return [
    {
      id: 'seed-maya',
      name: 'Maya Lin',
      dob: dobFromOffset(0, 28),
      category: 'Close Friends',
      photoUrl: '/src/assets/images/friend_maya_1796031690721.jpg',
      accentTone: 'magenta',
      instagram: 'mayalin.studio',
      notes: 'Obsessed with specialty pour-over coffee, ceramic mugs, and weekend jazz vinyl.',
      gifts: [
        { id: 'g-maya-1', label: 'Handmade speckled matcha bowl', checked: true },
        { id: 'g-maya-2', label: 'Single-origin Ethiopian beans', checked: false },
      ],
      reminder: { useGlobal: true, offsets: [0, 1, 3], time: '09:00' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-lucas',
      name: 'Lucas Rivera',
      dob: dobFromOffset(1, 30),
      category: 'College',
      photoUrl: '/src/assets/images/friend_lucas_1796031691341.jpg',
      accentTone: 'cyan',
      instagram: 'lucasrivera.co',
      notes: 'Big 30th milestone! Loves architectural photography books and coastal road trips.',
      gifts: [
        { id: 'g-lucas-1', label: 'Analog 35mm film 3-pack', checked: true },
        { id: 'g-lucas-2', label: 'Dinner toast reservation', checked: false },
      ],
      reminder: { useGlobal: false, offsets: [0, 1, 7], time: '08:30' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-amara',
      name: 'Amara Okafor',
      dob: dobFromOffset(4, 25),
      category: 'Close Friends',
      photoUrl: '/src/assets/images/friend_amara_1796031691795.jpg',
      accentTone: 'violet',
      instagram: 'amara.okafor',
      notes: 'Quarter-century celebration! Collects niche cedarwood perfumes and minimalist gold jewelry.',
      gifts: [
        { id: 'g-amara-1', label: 'Discovery fragrance set', checked: false },
        { id: 'g-amara-2', label: 'Handwritten card with polaroids', checked: false },
      ],
      reminder: { useGlobal: true, offsets: [0, 1, 3], time: '09:00' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-sora',
      name: 'Sora Takahashi',
      dob: dobFromOffset(9, 27),
      category: 'Work',
      photoUrl: '/src/assets/images/friend_sora_1796031694050.jpg',
      accentTone: 'gold',
      instagram: 'sora.builds',
      notes: 'Product designer & mechanical keyboard enthusiast. Prefers dark chocolate over cake.',
      gifts: [
        { id: 'g-sora-1', label: 'Artisan brass keycap', checked: false },
      ],
      reminder: { useGlobal: true, offsets: [0, 1, 3], time: '09:00' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-elena',
      name: 'Elena Rossi',
      dob: dobFromOffset(16, 32),
      category: 'Family',
      photoUrl: '/src/assets/images/friend_elena_1796031694900.jpg',
      accentTone: 'magenta',
      instagram: 'elenarossi.kitchen',
      notes: 'Cousin Elena — passionate home baker, loves Italian olive oil and linen aprons.',
      gifts: [
        { id: 'g-elena-1', label: 'Stoneware tart dish', checked: false },
        { id: 'g-elena-2', label: 'Sicilian pistachio cream jar', checked: true },
      ],
      reminder: { useGlobal: false, offsets: [0, 3, 7], time: '10:00' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-devon',
      name: 'Devon Brooks',
      dob: dobFromOffset(24, 29),
      category: 'College',
      photoUrl: '/src/assets/images/friend_devon_1796031694538.jpg',
      accentTone: 'cyan',
      instagram: 'devonbrooks.run',
      notes: 'Training for Berlin Marathon. Always up for ramen or Saturday morning trail runs.',
      gifts: [
        { id: 'g-devon-1', label: 'Lightweight running cap', checked: false },
      ],
      reminder: { useGlobal: true, offsets: [0, 1, 3], time: '09:00' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-priya',
      name: 'Ananya Verma',
      dob: dobFromOffset(47, 26),
      category: 'Close Friends',
      accentTone: 'violet',
      instagram: 'ananyaverma.art',
      notes: 'Watercolor illustrator. Loves stationery shops, chai flights, and indie cinema.',
      gifts: [
        { id: 'g-ananya-1', label: 'Cold-press cotton sketchbook', checked: false },
      ],
      reminder: { useGlobal: true, offsets: [0, 1, 3], time: '09:00' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-claire',
      name: 'Claire Bennett',
      dob: dobFromOffset(88, 34),
      category: 'Family',
      accentTone: 'gold',
      instagram: 'clairebennett.home',
      notes: 'Older sister! Loves botanical prints, eucalyptus candles, and weekend brunch.',
      gifts: [
        { id: 'g-claire-1', label: 'Framed botanical print', checked: false },
      ],
      reminder: { useGlobal: false, offsets: [0, 1, 7], time: '08:00' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-mateo',
      name: 'Mateo Silva',
      dob: dobFromOffset(135, 31),
      category: 'Work',
      accentTone: 'cyan',
      instagram: 'mateosilva.dev',
      notes: 'Tech lead on mobile team. Collects vintage soccer jerseys and espresso tampers.',
      gifts: [
        { id: 'g-mateo-1', label: 'Specialty espresso roast tin', checked: false },
      ],
      reminder: { useGlobal: true, offsets: [0, 1, 3], time: '09:00' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-hannah',
      name: 'Hannah Park',
      dob: dobFromOffset(196, 28),
      category: 'College',
      accentTone: 'magenta',
      instagram: 'hannahpark.lens',
      notes: 'Documentary filmmaker. Always appreciates thoughtful handwritten notes.',
      gifts: [],
      reminder: { useGlobal: true, offsets: [0, 1, 3], time: '09:00' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-omar',
      name: 'Omar Farooq',
      dob: dobFromOffset(265, 35),
      category: 'Other',
      accentTone: 'violet',
      instagram: 'omarfarooq.music',
      notes: 'Vinyl DJ and sound engineer. Huge fan of Japanese ambient records.',
      gifts: [
        { id: 'g-omar-1', label: 'Record store gift voucher', checked: false },
      ],
      reminder: { useGlobal: true, offsets: [0, 1, 3], time: '09:00' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-chloe',
      name: 'Chloe Moreau',
      dob: dobFromOffset(346, 27),
      category: 'Close Friends',
      accentTone: 'gold',
      instagram: 'chloemoreau.paris',
      notes: 'Just celebrated! Remember to plan a rooftop picnic next year.',
      gifts: [
        { id: 'g-chloe-1', label: 'Silk scarf in pearl ivory', checked: false },
      ],
      reminder: { useGlobal: true, offsets: [0, 1, 3], time: '09:00' },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}
