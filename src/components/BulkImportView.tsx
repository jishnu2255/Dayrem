import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type { Friend, ImportPreviewSummary } from '../types/birthday';
import { analyzeImportRows } from '../utils/importParser';
import {
  DEMO_BULK_SAMPLE_ROWS,
  downloadSampleExcelTemplate,
  parseSpreadsheetFile,
} from '../lib/excelService';
import { triggerHaptic } from '../lib/confetti';

interface BulkImportViewProps {
  existingFriends: Friend[];
  onCommitImport: (
    newFriends: Friend[],
    updatedFriends: Friend[],
    summaryMessage: string
  ) => void;
}

const TONES: Array<'magenta' | 'cyan' | 'violet' | 'gold'> = ['magenta', 'cyan', 'violet', 'gold'];

export function BulkImportView({ existingFriends, onCommitImport }: BulkImportViewProps) {
  const [preview, setPreview] = useState<ImportPreviewSummary | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [duplicatePolicy, setDuplicatePolicy] = useState<'skip' | 'update'>('skip');
  const [isDragging, setIsDragging] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setParseError(null);
    try {
      const rawRows = await parseSpreadsheetFile(file);
      if (rawRows.length === 0) {
        setParseError('The selected file has no readable rows. Download the sample template to check column headers.');
        setPreview(null);
        return;
      }
      const analyzed = analyzeImportRows(rawRows, existingFriends);
      setFileName(file.name);
      setPreview(analyzed);
    } catch {
      setParseError('Could not read that spreadsheet. Please upload a valid .xlsx, .xls, or .csv file.');
      setPreview(null);
    }
  };

  const handleLoadDemoSample = () => {
    setParseError(null);
    const analyzed = analyzeImportRows(DEMO_BULK_SAMPLE_ROWS, existingFriends);
    setFileName('sample_birthdays_demo.xlsx');
    setPreview(analyzed);
  };

  const handleConfirmImport = () => {
    if (!preview) return;
    const nowIso = new Date().toISOString();
    const existingMap = new Map(existingFriends.map((f) => [f.id, f]));

    const newFriends: Friend[] = [];
    const updatedFriends: Friend[] = [];

    preview.rows.forEach((row, index) => {
      if (row.status === 'valid' && row.parsedDob) {
        newFriends.push({
          id: `imp-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
          name: row.rawName,
          dob: row.parsedDob,
          category: row.category,
          accentTone: TONES[index % TONES.length],
          instagram: row.instagram || undefined,
          notes: row.notes,
          gifts: row.giftLabels.map((label, gi) => ({
            id: `imp-gift-${Date.now()}-${index}-${gi}`,
            label,
            checked: false,
          })),
          reminder: { useGlobal: true, offsets: [0, 1, 3], time: '09:00' },
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      } else if (
        row.status === 'duplicate' &&
        duplicatePolicy === 'update' &&
        row.existingFriendId &&
        row.parsedDob
      ) {
        const prev = existingMap.get(row.existingFriendId);
        if (prev) {
          const existingGiftLabels = new Set(prev.gifts.map((g) => g.label.toLowerCase()));
          const mergedGifts = [
            ...prev.gifts,
            ...row.giftLabels
              .filter((lbl) => !existingGiftLabels.has(lbl.toLowerCase()))
              .map((label, gi) => ({
                id: `upd-gift-${Date.now()}-${gi}`,
                label,
                checked: false,
              })),
          ];

          updatedFriends.push({
            ...prev,
            dob: row.parsedDob,
            category: row.category,
            instagram: row.instagram || prev.instagram,
            notes: row.notes || prev.notes,
            gifts: mergedGifts,
            updatedAt: nowIso,
          });
        }
      }
    });

    const totalImported = newFriends.length + updatedFriends.length;
    if (totalImported === 0) {
      setParseError('No rows eligible to import with your current duplicate setting.');
      return;
    }

    triggerHaptic(16);
    const parts: string[] = [];
    if (newFriends.length > 0) parts.push(`Added ${newFriends.length} new`);
    if (updatedFriends.length > 0) parts.push(`updated ${updatedFriends.length} existing`);
    onCommitImport(newFriends, updatedFriends, `${parts.join(' and ')} friends.`);
    setPreview(null);
    setFileName('');
  };

  const actionableCount = preview
    ? preview.validCount +
      (duplicatePolicy === 'update'
        ? preview.rows.filter((r) => r.status === 'duplicate' && r.existingFriendId).length
        : 0)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111322]">
            Smart Bulk Import
          </h1>
          <p className="text-sm text-[#5A607A] mt-1">
            Import friends from Excel (.xlsx, .xls) or CSV with automatic multi-format date parsing and duplicate detection.
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadSampleExcelTemplate()}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] text-sm font-semibold text-[#111322] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#00A8C6]" />
          Download Excel Template
        </button>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`rounded-3xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors ${
          isDragging
            ? 'border-[#E6007A] bg-[#FFF0F7]/70'
            : 'border-[#D5DAE8] bg-white hover:border-[#00A8C6]/70'
        }`}
      >
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F8F9FC] border border-[#E6E9F2] text-[#E6007A] flex items-center justify-center mb-4">
          <FileSpreadsheet className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-semibold text-[#111322]">
          Drop your Excel or CSV file here
        </h2>
        <p className="text-sm text-[#5A607A] mt-1 max-w-lg mx-auto">
          Supports DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD, text dates (e.g. Nov 30, 1998), and Excel serial date numbers. Empty rows are skipped automatically.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#E6007A] hover:bg-[#CC006B] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Choose Spreadsheet File
          </button>

          <button
            type="button"
            onClick={handleLoadDemoSample}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] text-sm font-medium text-[#111322] transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 text-[#7C3AED]" />
            Load Sample Preview
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>

      {parseError && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{parseError}</span>
        </div>
      )}

      {/* Import Preview Screen */}
      {preview && (
        <section
          aria-label="Import preview"
          className="bg-white border border-[#E6E9F2] rounded-3xl overflow-hidden pearl-card-shadow"
        >
          <div className="p-5 sm:p-6 border-b border-[#E6E9F2] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#111322]">
                Import Preview · {fileName}
              </h2>
              <p className="text-xs text-[#5A607A] mt-1 flex flex-wrap items-center gap-2 tabular-nums">
                <span className="font-semibold text-[#16A34A]">{preview.validCount} valid</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#D97706]">
                  {preview.duplicateCount} duplicate{preview.duplicateCount === 1 ? '' : 's'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#DC2626]">{preview.invalidCount} invalid</span>
                <span aria-hidden="true">·</span>
                <span>{preview.skippedEmptyCount} empty rows skipped</span>
              </p>
            </div>

            {preview.duplicateCount > 0 && (
              <div className="flex items-center gap-1 p-1 bg-[#F8F9FC] rounded-xl border border-[#E6E9F2]">
                <button
                  type="button"
                  onClick={() => setDuplicatePolicy('skip')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    duplicatePolicy === 'skip'
                      ? 'bg-[#111322] text-white'
                      : 'text-[#5A607A] hover:text-[#111322]'
                  }`}
                >
                  Skip duplicates
                </button>
                <button
                  type="button"
                  onClick={() => setDuplicatePolicy('update')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    duplicatePolicy === 'update'
                      ? 'bg-[#111322] text-white'
                      : 'text-[#5A607A] hover:text-[#111322]'
                  }`}
                >
                  Update existing
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E6E9F2] bg-[#F8F9FC] text-xs font-semibold text-[#5A607A]">
                  <th className="py-3 px-4">Row</th>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Parsed Date</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Instagram</th>
                  <th className="py-3 px-4">Validation Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F9]">
                {preview.rows.map((row) => (
                  <tr key={row.rowNumber} className="hover:bg-[#F8F9FC]/70">
                    <td className="py-3 px-4 font-mono text-xs text-[#5A607A] tabular-nums">
                      #{row.rowNumber}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#111322]">{row.rawName}</td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums">
                      {row.parsedDob ? (
                        <span className="text-[#111322]">{row.parsedDob}</span>
                      ) : (
                        <span className="text-[#DC2626]">{row.rawDob}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5A607A]">{row.category}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#5A607A]">
                      {row.instagram ? `@${row.instagram}` : '—'}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {row.status === 'valid' && (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#16A34A]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Ready to import
                        </span>
                      )}
                      {row.status === 'duplicate' && (
                        <span className="font-medium text-[#D97706]">
                          Duplicate ({duplicatePolicy === 'update' ? 'Will update' : 'Will skip'}) — {row.reason}
                        </span>
                      )}
                      {row.status === 'invalid' && (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#DC2626]">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {row.reason}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-5 sm:px-6 bg-[#F8F9FC] border-t border-[#E6E9F2] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setPreview(null);
                setFileName('');
              }}
              className="px-4 py-2 min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F1F3F9] text-sm font-medium text-[#111322] cursor-pointer"
            >
              Discard Preview
            </button>

            <button
              type="button"
              disabled={actionableCount === 0}
              onClick={handleConfirmImport}
              className="px-5 py-2 min-h-[44px] rounded-xl bg-[#E6007A] hover:bg-[#CC006B] disabled:opacity-45 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              Import {actionableCount} {actionableCount === 1 ? 'Friend' : 'Friends'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
