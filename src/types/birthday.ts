export type FriendCategory = 'Close Friends' | 'Family' | 'College' | 'Work' | 'Other';

export const FRIEND_CATEGORIES: readonly FriendCategory[] = [
  'Close Friends',
  'Family',
  'College',
  'Work',
  'Other',
] as const;

export interface GiftIdea {
  id: string;
  label: string;
  checked: boolean;
}

export interface FriendReminderConfig {
  useGlobal: boolean;
  offsets: number[]; // e.g. [0, 1, 3, 7] days before
  time: string; // HH:mm 24h format, e.g. "09:00"
}

export interface Friend {
  id: string;
  name: string;
  dob: string; // Strictly YYYY-MM-DD (timezone-safe local civil date)
  category: FriendCategory;
  photoUrl?: string; // Data URL (compressed WebP/JPEG) or local asset URL
  accentTone?: 'magenta' | 'cyan' | 'violet' | 'gold';
  instagram?: string; // Normalized handle without leading @
  notes: string;
  gifts: GiftIdea[];
  reminder: FriendReminderConfig;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  globalReminderOffsets: number[]; // e.g. [0, 1, 3]
  globalReminderTime: string; // HH:mm
  browserNotificationsEnabled: boolean;
  showZodiac: boolean;
  confettiOnToday: boolean;
}

export interface BirthdayComputed {
  friend: Friend;
  daysRemaining: number;
  countdownLabel: string;
  isToday: boolean;
  isTomorrow: boolean;
  currentAge: number;
  turningAge: number;
  isMilestone: boolean;
  nextBirthday: { year: number; month: number; day: number };
  formattedBirthdayShort: string; // e.g. "Nov 30"
  formattedBirthdayFull: string; // e.g. "Mon, Nov 30"
  zodiac: { name: string; symbol: string };
}

export interface DashboardMetrics {
  thisMonthCount: number;
  remainingThisYearCount: number;
  nextUpcoming: BirthdayComputed | null;
  totalFriends: number;
  todayCount: number;
}

export interface UpcomingAlert {
  id: string;
  friend: Friend;
  daysRemaining: number;
  matchedOffset: number;
  reminderTime: string;
  message: string;
}

export type ImportRowStatus = 'valid' | 'duplicate' | 'invalid';

export interface ImportRowAnalysis {
  rowNumber: number; // 1-based Excel row (header is row 1, first data row is 2)
  rawName: string;
  rawDob: string;
  parsedDob: string | null;
  category: FriendCategory;
  instagram: string;
  notes: string;
  giftLabels: string[];
  status: ImportRowStatus;
  existingFriendId?: string;
  reason?: string;
}

export interface ImportPreviewSummary {
  rows: ImportRowAnalysis[];
  validCount: number;
  duplicateCount: number;
  invalidCount: number;
  skippedEmptyCount: number;
}

export type AppTab = 'dashboard' | 'directory' | 'import' | 'reminders';

export type WishTemplateId = 'heartfelt' | 'party' | 'short' | 'milestone';
