import type {
  Friend,
  FriendCategory,
  ImportPreviewSummary,
  ImportRowAnalysis,
} from '../types/birthday';
import { FRIEND_CATEGORIES } from '../types/birthday';
import {
  formatIsoCivilDate,
  getDaysInMonth,
  normalizeInstagramHandle,
  toLocalCivilDate,
} from './birthdayMath';

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

function isValidCivilParts(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 1900 || year > new Date().getFullYear()) return false;
  if (month < 1 || month > 12) return false;
  const maxDay = getDaysInMonth(year, month);
  if (day < 1 || day > maxDay) return false;
  const today = toLocalCivilDate();
  if (
    year > today.year ||
    (year === today.year && month > today.month) ||
    (year === today.year && month === today.month && day > today.day)
  ) {
    return false;
  }
  return true;
}

/**
 * Converts an Excel 1900-system serial date number (e.g. 35400) to YYYY-MM-DD.
 * Accounts for Excel's classic 1900 leap-year bug (serial >= 60 subtracts 1 day).
 */
export function excelSerialToIso(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 1 || serial > 65000) return null;
  const wholeDays = Math.floor(serial);
  // Excel epoch: Dec 30, 1899 (adjusting for the non-existent Feb 29, 1900)
  const utcMs = Date.UTC(1899, 11, 30) + wholeDays * 86_400_000;
  const dt = new Date(utcMs);
  const year = dt.getUTCFullYear();
  const month = dt.getUTCMonth() + 1;
  const day = dt.getUTCDate();
  if (!isValidCivilParts(year, month, day)) return null;
  return formatIsoCivilDate({ year, month, day });
}

/**
 * Parses multiple real-world date formats safely without timezone drift:
 * - Excel serial numbers (number or numeric string like "36130")
 * - JS Date instances
 * - YYYY-MM-DD / YYYY/MM/DD
 * - DD/MM/YYYY or MM/DD/YYYY (intelligently disambiguated, defaulting to DD/MM/YYYY when <= 12)
 * - Text dates: "Nov 30, 1998", "30 Nov 1998", "14-Mar-1996", "March 14 1996"
 */
export function parseFlexibleDate(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const year = raw.getFullYear();
    const month = raw.getMonth() + 1;
    const day = raw.getDate();
    return isValidCivilParts(year, month, day) ? formatIsoCivilDate({ year, month, day }) : null;
  }

  if (typeof raw === 'number') {
    return excelSerialToIso(raw);
  }

  const str = String(raw).trim();
  if (!str) return null;

  // Numeric string representing Excel serial number (e.g. 35400)
  if (/^\d{4,5}(\.\d+)?$/.test(str)) {
    const num = Number(str);
    if (num >= 1 && num <= 65000) {
      return excelSerialToIso(num);
    }
  }

  // ISO-like YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
  const isoMatch = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(str);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    return isValidCivilParts(year, month, day) ? formatIsoCivilDate({ year, month, day }) : null;
  }

  // Numeric slash/dash/dot: DD/MM/YYYY or MM/DD/YYYY
  const dmyOrMdy = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(str);
  if (dmyOrMdy) {
    const a = Number(dmyOrMdy[1]);
    const b = Number(dmyOrMdy[2]);
    const year = Number(dmyOrMdy[3]);

    // Unambiguous DD/MM/YYYY when first part > 12
    if (a > 12 && b >= 1 && b <= 12) {
      return isValidCivilParts(year, b, a) ? formatIsoCivilDate({ year, month: b, day: a }) : null;
    }
    // Unambiguous MM/DD/YYYY when second part > 12
    if (b > 12 && a >= 1 && a <= 12) {
      return isValidCivilParts(year, a, b) ? formatIsoCivilDate({ year, month: a, day: b }) : null;
    }
    // Both <= 12: default to DD/MM/YYYY (most common international Excel format)
    if (isValidCivilParts(year, b, a)) {
      return formatIsoCivilDate({ year, month: b, day: a });
    }
    return null;
  }

  // Text date: "Nov 30, 1998" or "November 30 1998"
  const mdyText = /^([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/.exec(str);
  if (mdyText) {
    const month = MONTH_NAME_MAP[mdyText[1].toLowerCase()];
    const day = Number(mdyText[2]);
    const year = Number(mdyText[3]);
    if (month && isValidCivilParts(year, month, day)) {
      return formatIsoCivilDate({ year, month, day });
    }
    return null;
  }

  // Text date: "30 Nov 1998" or "30-Nov-1998"
  const dmyText = /^(\d{1,2})(?:st|nd|rd|th)?[\s-]+([A-Za-z]+)[\s,-]+(\d{4})$/.exec(str);
  if (dmyText) {
    const day = Number(dmyText[1]);
    const month = MONTH_NAME_MAP[dmyText[2].toLowerCase()];
    const year = Number(dmyText[3]);
    if (month && isValidCivilParts(year, month, day)) {
      return formatIsoCivilDate({ year, month, day });
    }
    return null;
  }

  return null;
}

export function normalizeCategory(raw: unknown): FriendCategory {
  if (!raw) return 'Close Friends';
  const cleaned = String(raw).trim().toLowerCase();
  if (!cleaned) return 'Close Friends';
  for (const cat of FRIEND_CATEGORIES) {
    if (cat.toLowerCase() === cleaned) return cat;
  }
  if (cleaned.includes('friend')) return 'Close Friends';
  if (cleaned.includes('fam')) return 'Family';
  if (cleaned.includes('col') || cleaned.includes('uni') || cleaned.includes('school')) return 'College';
  if (cleaned.includes('work') || cleaned.includes('office') || cleaned.includes('team')) return 'Work';
  return 'Other';
}

function pickField(record: Record<string, unknown>, aliases: string[]): unknown {
  const entries = Object.entries(record);
  for (const alias of aliases) {
    const target = alias.toLowerCase().replace(/[^a-z0-9]/g, '');
    const found = entries.find(
      ([key]) => key.toLowerCase().replace(/[^a-z0-9]/g, '') === target
    );
    if (found && found[1] !== undefined && found[1] !== null && String(found[1]).trim() !== '') {
      return found[1];
    }
  }
  return '';
}

function isRowEmpty(record: Record<string, unknown>): boolean {
  return Object.values(record).every((val) => val === null || val === undefined || String(val).trim() === '');
}

export function analyzeImportRows(
  rawRows: Record<string, unknown>[],
  existingFriends: Friend[]
): ImportPreviewSummary {
  const existingByName = new Map<string, Friend>();
  for (const friend of existingFriends) {
    existingByName.set(friend.name.trim().toLowerCase(), friend);
  }

  const seenInBatch = new Set<string>();
  const rows: ImportRowAnalysis[] = [];
  let validCount = 0;
  let duplicateCount = 0;
  let invalidCount = 0;
  let skippedEmptyCount = 0;

  rawRows.forEach((record, index) => {
    const rowNumber = index + 2; // Header is row 1
    if (isRowEmpty(record)) {
      skippedEmptyCount += 1;
      return;
    }

    const rawNameVal = pickField(record, ['Full Name', 'Name', 'Friend', 'Friend Name', 'Person']);
    const rawDobVal = pickField(record, ['Date of Birth', 'DOB', 'Birthday', 'Birthdate', 'Birth Date']);
    const rawCategoryVal = pickField(record, ['Category', 'Tag', 'Group', 'Circle', 'Relation']);
    const rawInstagramVal = pickField(record, ['Instagram', 'IG', 'Instagram Handle', 'Instagram Link', 'Handle']);
    const rawNotesVal = pickField(record, ['Notes', 'Details', 'Note', 'Personal Notes', 'Bio']);
    const rawGiftsVal = pickField(record, ['Gift Ideas', 'Gifts', 'Wishlist', 'Gift']);

    const rawName = String(rawNameVal ?? '').trim();
    const rawDob = rawDobVal instanceof Date ? rawDobVal.toISOString().slice(0, 10) : String(rawDobVal ?? '').trim();
    const parsedDob = parseFlexibleDate(rawDobVal);
    const category = normalizeCategory(rawCategoryVal);
    const instagram = normalizeInstagramHandle(String(rawInstagramVal ?? ''));
    const notes = String(rawNotesVal ?? '').trim();
    const giftLabels = String(rawGiftsVal ?? '')
      .split(/[,;|]/)
      .map((item) => item.trim())
      .filter(Boolean);

    if (!rawName) {
      invalidCount += 1;
      rows.push({
        rowNumber,
        rawName: '(Missing name)',
        rawDob,
        parsedDob,
        category,
        instagram,
        notes,
        giftLabels,
        status: 'invalid',
        reason: 'Full Name is required.',
      });
      return;
    }

    if (!parsedDob) {
      invalidCount += 1;
      rows.push({
        rowNumber,
        rawName,
        rawDob: rawDob || '(Empty)',
        parsedDob: null,
        category,
        instagram,
        notes,
        giftLabels,
        status: 'invalid',
        reason: rawDob
          ? `Could not parse date "${rawDob}". Use YYYY-MM-DD, DD/MM/YYYY, or text date.`
          : 'Date of Birth is required.',
      });
      return;
    }

    const normalizedKey = rawName.toLowerCase();
    const existing = existingByName.get(normalizedKey);
    if (existing) {
      duplicateCount += 1;
      rows.push({
        rowNumber,
        rawName,
        rawDob,
        parsedDob,
        category,
        instagram,
        notes,
        giftLabels,
        status: 'duplicate',
        existingFriendId: existing.id,
        reason: `Matches existing friend "${existing.name}" (${existing.dob}).`,
      });
      return;
    }

    if (seenInBatch.has(normalizedKey)) {
      duplicateCount += 1;
      rows.push({
        rowNumber,
        rawName,
        rawDob,
        parsedDob,
        category,
        instagram,
        notes,
        giftLabels,
        status: 'duplicate',
        reason: 'Duplicate entry inside the uploaded file.',
      });
      return;
    }

    seenInBatch.add(normalizedKey);
    validCount += 1;
    rows.push({
      rowNumber,
      rawName,
      rawDob,
      parsedDob,
      category,
      instagram,
      notes,
      giftLabels,
      status: 'valid',
    });
  });

  return {
    rows,
    validCount,
    duplicateCount,
    invalidCount,
    skippedEmptyCount,
  };
}
