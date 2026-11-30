import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeImportRows, excelSerialToIso, parseFlexibleDate } from './importParser';
import type { Friend } from '../types/birthday';

test('parseFlexibleDate parses ISO, DD/MM/YYYY, MM/DD/YYYY, text dates, and Excel serials', () => {
  assert.equal(parseFlexibleDate('1998-11-30'), '1998-11-30');
  assert.equal(parseFlexibleDate('24/08/1995'), '1995-08-24');
  assert.equal(parseFlexibleDate('08/24/1995'), '1995-08-24');
  assert.equal(parseFlexibleDate('Nov 30, 1998'), '1998-11-30');
  assert.equal(parseFlexibleDate('14 March 1996'), '1996-03-14');
  assert.equal(parseFlexibleDate('05-07-1992'), '1992-07-05');

  // Excel serial 36129 = Nov 30, 1998
  assert.equal(excelSerialToIso(36129), '1998-11-30');
  assert.equal(parseFlexibleDate(36129), '1998-11-30');
  assert.equal(parseFlexibleDate('36129'), '1998-11-30');
});

test('parseFlexibleDate rejects impossible and malformed dates safely', () => {
  assert.equal(parseFlexibleDate('2000-02-31'), null);
  assert.equal(parseFlexibleDate('not-a-date'), null);
  assert.equal(parseFlexibleDate('2099-05-12'), null);
  assert.equal(parseFlexibleDate(''), null);
});

test('analyzeImportRows skips empty rows, detects duplicates, and flags invalid entries', () => {
  const existing: Friend[] = [
    {
      id: 'existing-1',
      name: 'Maya Lin',
      dob: '1998-11-30',
      category: 'Close Friends',
      notes: '',
      gifts: [],
      reminder: { useGlobal: true, offsets: [0, 1], time: '09:00' },
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ];

  const rows = [
    { 'Full Name': 'Rohan Mehta', 'Date of Birth': '15/06/1997', Category: 'College', Instagram: '@rohan.m' },
    { 'Full Name': '', 'Date of Birth': '', Category: '' }, // Empty row -> skipped
    { 'Full Name': 'Maya Lin', 'Date of Birth': '1998-11-30', Category: 'Close Friends' }, // Duplicate existing
    { 'Full Name': 'Broken Date Friend', 'Date of Birth': '31/02/1999', Category: 'Work' }, // Invalid date
    { 'Full Name': '', 'Date of Birth': '1995-04-10', Category: 'Family' }, // Missing name
  ];

  const result = analyzeImportRows(rows, existing);
  assert.equal(result.skippedEmptyCount, 1);
  assert.equal(result.validCount, 1);
  assert.equal(result.duplicateCount, 1);
  assert.equal(result.invalidCount, 2);
  assert.equal(result.rows[0].status, 'valid');
  assert.equal(result.rows[0].parsedDob, '1997-06-15');
  assert.equal(result.rows[0].instagram, 'rohan.m');
  assert.equal(result.rows[1].status, 'duplicate');
  assert.equal(result.rows[1].existingFriendId, 'existing-1');
  assert.equal(result.rows[2].status, 'invalid');
  assert.equal(result.rows[3].status, 'invalid');
});
