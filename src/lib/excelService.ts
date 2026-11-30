import * as XLSX from 'xlsx';
import type { AppSettings, Friend } from '../types/birthday';

export async function parseSpreadsheetFile(file: File): Promise<Record<string, unknown>[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', raw: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const worksheet = workbook.Sheets[firstSheetName];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: '',
    raw: true,
  });
}

export function downloadSampleExcelTemplate(): void {
  const sampleRows = [
    {
      'Full Name': 'Rohan Mehta',
      'Date of Birth': '1997-06-15',
      Category: 'College',
      Instagram: '@rohan.mehta',
      Notes: 'Loves single-origin coffee and weekend cycling',
      'Gift Ideas': 'AeroPress filter pack, Insulated bottle',
    },
    {
      'Full Name': 'Sofia Alvarez',
      'Date of Birth': '24/08/1995',
      Category: 'Close Friends',
      Instagram: 'sofia.alvarez',
      Notes: 'Collects art books and vinyl records',
      'Gift Ideas': 'Architecture monograph, Scented candle',
    },
    {
      'Full Name': 'Liam O Connor',
      'Date of Birth': 'Nov 12, 1994',
      Category: 'Work',
      Instagram: '@liam.design',
      Notes: 'Design lead — fan of mechanical pencils',
      'Gift Ideas': 'Dot-grid notebook',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  worksheet['!cols'] = [
    { wch: 22 },
    { wch: 16 },
    { wch: 16 },
    { wch: 20 },
    { wch: 42 },
    { wch: 36 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Birthdays');
  XLSX.writeFile(workbook, 'lumina_birthdays_template.xlsx');
}

export function exportFriendsToExcel(friends: Friend[]): void {
  const rows = friends.map((f) => ({
    'Full Name': f.name,
    'Date of Birth': f.dob,
    Category: f.category,
    Instagram: f.instagram ? `@${f.instagram}` : '',
    Notes: f.notes,
    'Gift Ideas': f.gifts.map((g) => g.label).join(', '),
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 22 },
    { wch: 14 },
    { wch: 16 },
    { wch: 20 },
    { wch: 44 },
    { wch: 36 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Friends');
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `lumina_birthdays_${stamp}.xlsx`);
}

export function exportBackupJson(friends: Friend[], settings: AppSettings): void {
  const payload = {
    app: 'Lumina Birthday Reminder',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    friends,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lumina_backup_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const DEMO_BULK_SAMPLE_ROWS: Record<string, unknown>[] = [
  {
    'Full Name': 'Rohan Mehta',
    'Date of Birth': '15/06/1997',
    Category: 'College',
    Instagram: '@rohan.mehta',
    Notes: 'Loves pour-over coffee and cycling',
    'Gift Ideas': 'Travel mug, Specialty beans',
  },
  {
    'Full Name': 'Sofia Alvarez',
    'Date of Birth': 'Nov 19, 1995',
    Category: 'Close Friends',
    Instagram: 'https://instagram.com/sofia.alvarez',
    Notes: 'Architecture book collector',
    'Gift Ideas': 'Design annual',
  },
  {
    'Full Name': 'Noah Kim',
    'Date of Birth': 35400, // Excel serial date -> 1996-12-01
    Category: 'Work',
    Instagram: '@noahkim.io',
    Notes: 'Frontend engineer who bakes sourdough',
    'Gift Ideas': 'Bread lame tool',
  },
  {
    'Full Name': '',
    'Date of Birth': '',
    Category: '',
    Instagram: '',
    Notes: '',
    'Gift Ideas': '',
  },
  {
    'Full Name': 'Maya Lin',
    'Date of Birth': '1998-11-30',
    Category: 'Close Friends',
    Instagram: '@mayalin.studio',
    Notes: 'Updated note: also loves pistachio gelato!',
    'Gift Ideas': 'Gelato voucher',
  },
  {
    'Full Name': 'Samir Patel',
    'Date of Birth': '31/02/1994',
    Category: 'Family',
    Instagram: '@samir.p',
    Notes: 'Invalid leap day date test',
    'Gift Ideas': '',
  },
];
