import type {
  AppSettings,
  BirthdayComputed,
  DashboardMetrics,
  Friend,
  UpcomingAlert,
  WishTemplateId,
} from '../types/birthday';

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const MILESTONE_AGES = new Set([18, 21, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100]);

export interface CivilDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month - 1] ?? 30;
}

export function parseIsoDateParts(iso: string): CivilDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > getDaysInMonth(year, month)) return null;
  return { year, month, day };
}

export function toLocalCivilDate(date: Date = new Date()): CivilDate {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

export function formatIsoCivilDate(d: CivilDate): string {
  const yyyy = String(d.year).padStart(4, '0');
  const mm = String(d.month).padStart(2, '0');
  const dd = String(d.day).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function toUtcDayNumber(d: CivilDate): number {
  return Math.floor(Date.UTC(d.year, d.month - 1, d.day) / 86_400_000);
}

/**
 * Resolves the birthday date in a specific calendar year, mapping Feb 29 to Feb 28
 * on non-leap years so leap-day friends are never skipped.
 */
export function resolveBirthdayInYear(birthMonth: number, birthDay: number, targetYear: number): CivilDate {
  if (birthMonth === 2 && birthDay === 29 && !isLeapYear(targetYear)) {
    return { year: targetYear, month: 2, day: 28 };
  }
  return { year: targetYear, month: birthMonth, day: birthDay };
}

export function getNextBirthdayDate(dob: string, ref: CivilDate): CivilDate {
  const parsed = parseIsoDateParts(dob);
  if (!parsed) return ref;

  const thisYearBday = resolveBirthdayInYear(parsed.month, parsed.day, ref.year);
  if (toUtcDayNumber(thisYearBday) >= toUtcDayNumber(ref)) {
    return thisYearBday;
  }
  return resolveBirthdayInYear(parsed.month, parsed.day, ref.year + 1);
}

export function getDaysRemaining(dob: string, ref: CivilDate): number {
  const next = getNextBirthdayDate(dob, ref);
  return Math.max(0, toUtcDayNumber(next) - toUtcDayNumber(ref));
}

export function formatCountdownLabel(daysRemaining: number): string {
  if (daysRemaining === 0) return 'Today! 🎉';
  if (daysRemaining === 1) return 'Tomorrow';
  return `${daysRemaining} days left`;
}

export function getCurrentAge(dob: string, ref: CivilDate): number {
  const parsed = parseIsoDateParts(dob);
  if (!parsed) return 0;
  let age = ref.year - parsed.year;
  const birthdayThisYear = resolveBirthdayInYear(parsed.month, parsed.day, ref.year);
  if (toUtcDayNumber(ref) < toUtcDayNumber(birthdayThisYear)) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function getTurningAge(dob: string, ref: CivilDate): number {
  const parsed = parseIsoDateParts(dob);
  if (!parsed) return 0;
  const next = getNextBirthdayDate(dob, ref);
  return Math.max(0, next.year - parsed.year);
}

export function isMilestoneAge(age: number): boolean {
  return MILESTONE_AGES.has(age);
}

export function getZodiacSign(month: number, day: number): { name: string; symbol: string } {
  const md = month * 100 + day;
  if (md >= 321 && md <= 419) return { name: 'Aries', symbol: '♈' };
  if (md >= 420 && md <= 520) return { name: 'Taurus', symbol: '♉' };
  if (md >= 521 && md <= 620) return { name: 'Gemini', symbol: '♊' };
  if (md >= 621 && md <= 722) return { name: 'Cancer', symbol: '♋' };
  if (md >= 723 && md <= 822) return { name: 'Leo', symbol: '♌' };
  if (md >= 823 && md <= 922) return { name: 'Virgo', symbol: '♍' };
  if (md >= 923 && md <= 1022) return { name: 'Libra', symbol: '♎' };
  if (md >= 1023 && md <= 1121) return { name: 'Scorpio', symbol: '♏' };
  if (md >= 1122 && md <= 1221) return { name: 'Sagittarius', symbol: '♐' };
  if (md >= 1222 || md <= 119) return { name: 'Capricorn', symbol: '♑' };
  if (md >= 120 && md <= 218) return { name: 'Aquarius', symbol: '♒' };
  return { name: 'Pisces', symbol: '♓' };
}

export function computeFriendBirthday(friend: Friend, ref: CivilDate): BirthdayComputed {
  const parsed = parseIsoDateParts(friend.dob) ?? { year: ref.year - 25, month: ref.month, day: ref.day };
  const nextBirthday = getNextBirthdayDate(friend.dob, ref);
  const daysRemaining = getDaysRemaining(friend.dob, ref);
  const currentAge = getCurrentAge(friend.dob, ref);
  const turningAge = getTurningAge(friend.dob, ref);
  const nextJsDate = new Date(nextBirthday.year, nextBirthday.month - 1, nextBirthday.day);
  const dow = DAY_SHORT[nextJsDate.getDay()];
  const monthLabel = MONTH_SHORT[parsed.month - 1];

  return {
    friend,
    daysRemaining,
    countdownLabel: formatCountdownLabel(daysRemaining),
    isToday: daysRemaining === 0,
    isTomorrow: daysRemaining === 1,
    currentAge,
    turningAge,
    isMilestone: isMilestoneAge(turningAge),
    nextBirthday,
    formattedBirthdayShort: `${monthLabel} ${parsed.day}`,
    formattedBirthdayFull: `${dow}, ${MONTH_SHORT[nextBirthday.month - 1]} ${nextBirthday.day}`,
    zodiac: getZodiacSign(parsed.month, parsed.day),
  };
}

export function sortFriendsByUpcoming(friends: Friend[], ref: CivilDate): BirthdayComputed[] {
  return friends
    .map((friend) => computeFriendBirthday(friend, ref))
    .sort((a, b) => {
      if (a.daysRemaining !== b.daysRemaining) {
        return a.daysRemaining - b.daysRemaining;
      }
      return a.friend.name.localeCompare(b.friend.name);
    });
}

export function computeDashboardMetrics(friends: Friend[], ref: CivilDate): DashboardMetrics {
  const sorted = sortFriendsByUpcoming(friends, ref);
  let thisMonthCount = 0;
  let remainingThisYearCount = 0;
  let todayCount = 0;

  for (const item of sorted) {
    const parsed = parseIsoDateParts(item.friend.dob);
    if (parsed && parsed.month === ref.month) {
      thisMonthCount += 1;
    }
    if (item.nextBirthday.year === ref.year) {
      remainingThisYearCount += 1;
    }
    if (item.isToday) {
      todayCount += 1;
    }
  }

  return {
    thisMonthCount,
    remainingThisYearCount,
    nextUpcoming: sorted[0] ?? null,
    totalFriends: friends.length,
    todayCount,
  };
}

export function getBirthdaysInMonth(
  friends: Friend[],
  year: number,
  month: number,
  ref: CivilDate
): Map<number, BirthdayComputed[]> {
  const map = new Map<number, BirthdayComputed[]>();
  for (const friend of friends) {
    const parsed = parseIsoDateParts(friend.dob);
    if (!parsed) continue;
    const resolved = resolveBirthdayInYear(parsed.month, parsed.day, year);
    if (resolved.month === month) {
      const computed = computeFriendBirthday(friend, ref);
      const list = map.get(resolved.day) ?? [];
      list.push(computed);
      map.set(resolved.day, list);
    }
  }
  return map;
}

export function getUpcomingAlerts(
  friends: Friend[],
  settings: AppSettings,
  ref: CivilDate
): UpcomingAlert[] {
  const sorted = sortFriendsByUpcoming(friends, ref);
  const alerts: UpcomingAlert[] = [];

  for (const item of sorted) {
    const offsets = item.friend.reminder.useGlobal
      ? settings.globalReminderOffsets
      : item.friend.reminder.offsets;
    const time = item.friend.reminder.useGlobal
      ? settings.globalReminderTime
      : item.friend.reminder.time;

    if (offsets.includes(item.daysRemaining)) {
      const msg =
        item.daysRemaining === 0
          ? `${item.friend.name} turns ${item.turningAge} today!`
          : item.daysRemaining === 1
            ? `${item.friend.name}'s birthday is tomorrow (turning ${item.turningAge}).`
            : `${item.friend.name}'s birthday is in ${item.daysRemaining} days (turning ${item.turningAge}).`;

      alerts.push({
        id: `${item.friend.id}-${item.daysRemaining}`,
        friend: item.friend,
        daysRemaining: item.daysRemaining,
        matchedOffset: item.daysRemaining,
        reminderTime: time,
        message: msg,
      });
    }
  }

  return alerts;
}

export function normalizeInstagramHandle(raw?: string): string {
  if (!raw) return '';
  let value = raw.trim();
  if (!value) return '';
  value = value
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@+/, '')
    .split(/[/?#]/)[0]
    .trim();
  return value.replace(/[^a-zA-Z0-9._]/g, '');
}

export function getInstagramUrl(handle?: string): string | null {
  const clean = normalizeInstagramHandle(handle);
  if (!clean) return null;
  return `https://instagram.com/${encodeURIComponent(clean)}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function buildWishMessage(
  templateId: WishTemplateId,
  friendName: string,
  turningAge: number
): string {
  const firstName = friendName.trim().split(/\s+/)[0] || 'friend';
  switch (templateId) {
    case 'heartfelt':
      return `Happy ${turningAge}th birthday, ${firstName}! Wishing you a year filled with warmth, laughter, and unforgettable memories. So grateful to have you in my life!`;
    case 'party':
      return `Happy Birthday ${firstName}! Turning ${turningAge} looks amazing on you — hope tonight is full of good music, great company, and lots of cake!`;
    case 'short':
      return `Happy ${turningAge}th birthday, ${firstName}! Have the absolute best day today!`;
    case 'milestone':
      return `Cheers to ${turningAge} years, ${firstName}! Here is to an extraordinary new chapter ahead — let's celebrate properly soon!`;
  }
}

export function offsetCivilDate(base: CivilDate, deltaDays: number): CivilDate {
  const d = new Date(Date.UTC(base.year, base.month - 1, base.day + deltaDays));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}
