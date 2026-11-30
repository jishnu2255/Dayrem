import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWishMessage,
  computeDashboardMetrics,
  formatCountdownLabel,
  getCurrentAge,
  getDaysRemaining,
  getNextBirthdayDate,
  getTurningAge,
  getZodiacSign,
  isMilestoneAge,
  normalizeInstagramHandle,
  sortFriendsByUpcoming,
} from './birthdayMath';
import type { Friend } from '../types/birthday';

const makeFriend = (id: string, name: string, dob: string): Friend => ({
  id,
  name,
  dob,
  category: 'Close Friends',
  notes: '',
  gifts: [],
  reminder: { useGlobal: true, offsets: [0, 1], time: '09:00' },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

test('getDaysRemaining handles today, tomorrow, future this year, and next-year wrap', () => {
  const ref = { year: 2026, month: 11, day: 30 };

  assert.equal(getDaysRemaining('1998-11-30', ref), 0);
  assert.equal(getDaysRemaining('1996-12-01', ref), 1);
  assert.equal(getDaysRemaining('1995-12-14', ref), 14);
  // Birthday was 19 days ago (Nov 11) -> 346 days left until Nov 11, 2027
  assert.equal(getDaysRemaining('1994-11-11', ref), 346);
});

test('formatCountdownLabel formats Today, Tomorrow, and multi-day labels', () => {
  assert.equal(formatCountdownLabel(0), 'Today! 🎉');
  assert.equal(formatCountdownLabel(1), 'Tomorrow');
  assert.equal(formatCountdownLabel(14), '14 days left');
  assert.equal(formatCountdownLabel(346), '346 days left');
});

test('leap day Feb 29 maps to Feb 28 in non-leap year and Feb 29 in leap year', () => {
  const nonLeapRef = { year: 2026, month: 2, day: 1 };
  assert.deepEqual(getNextBirthdayDate('2000-02-29', nonLeapRef), {
    year: 2026,
    month: 2,
    day: 28,
  });

  const leapRef = { year: 2028, month: 2, day: 1 };
  assert.deepEqual(getNextBirthdayDate('2000-02-29', leapRef), {
    year: 2028,
    month: 2,
    day: 29,
  });
});

test('age calculation and milestone detection work accurately', () => {
  const ref = { year: 2026, month: 11, day: 30 };
  assert.equal(getCurrentAge('1998-11-30', ref), 28);
  assert.equal(getTurningAge('1998-11-30', ref), 28);

  // Turning 30 tomorrow (Dec 1, 1996)
  assert.equal(getCurrentAge('1996-12-01', ref), 29);
  assert.equal(getTurningAge('1996-12-01', ref), 30);
  assert.equal(isMilestoneAge(30), true);
  assert.equal(isMilestoneAge(29), false);
});

test('zodiac signs resolve accurately at cusp boundaries', () => {
  assert.equal(getZodiacSign(11, 30).name, 'Sagittarius');
  assert.equal(getZodiacSign(12, 25).name, 'Capricorn');
  assert.equal(getZodiacSign(3, 21).name, 'Aries');
  assert.equal(getZodiacSign(7, 23).name, 'Leo');
});

test('dashboard metrics and chronological sorting stay consistent', () => {
  const ref = { year: 2026, month: 11, day: 30 };
  const friends = [
    makeFriend('1', 'Later', '1994-11-11'), // 346 days, month 11
    makeFriend('2', 'Today Friend', '1998-11-30'), // 0 days, month 11, remaining this year
    makeFriend('3', 'Dec Friend', '1996-12-15'), // 15 days, month 12, remaining this year
  ];

  const sorted = sortFriendsByUpcoming(friends, ref);
  assert.equal(sorted[0].friend.name, 'Today Friend');
  assert.equal(sorted[1].friend.name, 'Dec Friend');
  assert.equal(sorted[2].friend.name, 'Later');

  const metrics = computeDashboardMetrics(friends, ref);
  assert.equal(metrics.totalFriends, 3);
  assert.equal(metrics.thisMonthCount, 2);
  assert.equal(metrics.remainingThisYearCount, 2);
  assert.equal(metrics.todayCount, 1);
  assert.equal(metrics.nextUpcoming?.friend.name, 'Today Friend');
});

test('normalizeInstagramHandle strips @ and full URLs safely', () => {
  assert.equal(normalizeInstagramHandle('@maya.lin'), 'maya.lin');
  assert.equal(normalizeInstagramHandle('https://www.instagram.com/lucas_r/?hl=en'), 'lucas_r');
  assert.equal(normalizeInstagramHandle('  '), '');
});

test('buildWishMessage interpolates first name and turning age', () => {
  const msg = buildWishMessage('milestone', 'Lucas Rivera', 30);
  assert.match(msg, /Lucas/);
  assert.match(msg, /30/);
});
