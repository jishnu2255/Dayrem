import { useRef, useState } from 'react';
import {
  Bell,
  Check,
  Code2,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  Smartphone,
  Upload,
} from 'lucide-react';
import type { AppSettings, BirthdayComputed, Friend, UpcomingAlert } from '../types/birthday';
import { FLUTTER_KIT_SECTIONS } from '../data/flutterKit';
import { exportBackupJson, exportFriendsToExcel } from '../lib/excelService';
import { Avatar } from './Avatar';
import { triggerHaptic } from '../lib/confetti';

interface RemindersAndKitViewProps {
  friends: Friend[];
  upcomingSorted: BirthdayComputed[];
  alerts: UpcomingAlert[];
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onRestoreBackup: (friends: Friend[], settings?: AppSettings) => void;
  onSelectFriend: (id: string) => void;
  onNotify: (message: string) => void;
}

type SubTab = 'reminders' | 'widget' | 'backup' | 'flutter';

const OFFSET_OPTIONS = [
  { value: 0, label: 'On the birthday' },
  { value: 1, label: '1 day before' },
  { value: 3, label: '3 days before' },
  { value: 7, label: '7 days before' },
];

export function RemindersAndKitView({
  friends,
  upcomingSorted,
  alerts,
  settings,
  onUpdateSettings,
  onRestoreBackup,
  onSelectFriend,
  onNotify,
}: RemindersAndKitViewProps) {
  const [subTab, setSubTab] = useState<SubTab>('reminders');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notifStatus, setNotifStatus] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const toggleGlobalOffset = (val: number) => {
    const exists = settings.globalReminderOffsets.includes(val);
    const nextOffsets = exists
      ? settings.globalReminderOffsets.filter((x) => x !== val)
      : [...settings.globalReminderOffsets, val].sort((a, b) => a - b);
    onUpdateSettings({
      ...settings,
      globalReminderOffsets: nextOffsets.length > 0 ? nextOffsets : [0],
    });
  };

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onNotify('Browser notifications are not supported in this environment.');
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      setNotifStatus(permission);
      if (permission === 'granted') {
        onUpdateSettings({ ...settings, browserNotificationsEnabled: true });
        const next = upcomingSorted[0];
        new Notification('Lumina Birthday Reminders Enabled', {
          body: next
            ? `Next up: ${next.friend.name} (${next.countdownLabel})`
            : 'You will be alerted ahead of upcoming birthdays.',
        });
        onNotify('Browser notifications enabled.');
      } else {
        onNotify('Notification permission was not granted. In-app reminders remain active.');
      }
    } catch {
      onNotify('Could not request notification permission in this embedded frame.');
    }
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    setRestoreError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { friends?: Friend[]; settings?: AppSettings };
      if (!Array.isArray(parsed.friends)) {
        setRestoreError('Backup file is missing a valid friends list.');
        return;
      }
      const validFriends = parsed.friends.filter(
        (f) => f && typeof f.id === 'string' && typeof f.name === 'string' && typeof f.dob === 'string'
      );
      if (validFriends.length === 0) {
        setRestoreError('No valid friend records were found in that JSON backup.');
        return;
      }
      triggerHaptic(14);
      onRestoreBackup(validFriends, parsed.settings);
      onNotify(`Restored ${validFriends.length} friends from backup.`);
    } catch {
      setRestoreError('Could not parse JSON backup file.');
    }
  };

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const nextOne = upcomingSorted[0];
  const nextThree = upcomingSorted.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111322]">
            Reminders & Companion Kit
          </h1>
          <p className="text-sm text-[#5A607A] mt-1">
            Configure notification schedules, preview home widgets, back up your database, and access Flutter native setup.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Reminders and kit sections"
          className="inline-flex items-center gap-1 p-1 bg-white border border-[#E6E9F2] rounded-2xl overflow-x-auto max-w-full"
        >
          {(
            [
              { id: 'reminders', label: 'Reminders', icon: Bell },
              { id: 'widget', label: 'Home Widget', icon: Smartphone },
              { id: 'backup', label: 'Backup', icon: Database },
              { id: 'flutter', label: 'Flutter Kit', icon: Code2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#111322] text-white'
                    : 'text-[#5A607A] hover:text-[#111322] hover:bg-[#F8F9FC]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: REMINDERS */}
      {subTab === 'reminders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Global Schedule Controls */}
          <section className="lg:col-span-7 bg-white border border-[#E6E9F2] rounded-3xl p-6 space-y-6 pearl-card-shadow">
            <div>
              <h2 className="text-lg font-semibold text-[#111322]">Global Reminder Schedule</h2>
              <p className="text-xs text-[#5A607A] mt-1">
                Applies to all friends using default reminders. Individual friends can override these in Edit Friend.
              </p>
            </div>

            <div className="space-y-3">
              <span className="block text-xs font-semibold text-[#5A607A]">Notify me</span>
              <div className="flex flex-wrap gap-2">
                {OFFSET_OPTIONS.map((opt) => {
                  const active = settings.globalReminderOffsets.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleGlobalOffset(opt.value)}
                      aria-pressed={active}
                      className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#E6007A] text-white'
                          : 'bg-[#F8F9FC] border border-[#E6E9F2] text-[#5A607A] hover:text-[#111322]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F1F3F9]">
              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#5A607A]">Preferred Reminder Time</span>
                <input
                  type="time"
                  value={settings.globalReminderTime}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, globalReminderTime: e.target.value })
                  }
                  className="min-h-[42px] rounded-xl border border-[#E6E9F2] bg-white px-3.5 font-mono text-sm text-[#111322]"
                />
              </label>

              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-[#5A607A]">Display Preferences</span>
                <label className="flex items-center gap-2.5 text-sm text-[#111322] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showZodiac}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, showZodiac: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#E6007A] cursor-pointer"
                  />
                  Show zodiac signs on cards & profiles
                </label>
                <label className="flex items-center gap-2.5 text-sm text-[#111322] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.confettiOnToday}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, confettiOnToday: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#E6007A] cursor-pointer"
                  />
                  Celebration confetti on Today birthdays
                </label>
              </div>
            </div>

            {/* Browser Notifications */}
            <div className="pt-4 border-t border-[#F1F3F9] flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#111322]">Browser Push Notifications</p>
                <p className="text-xs text-[#5A607A] mt-0.5">
                  Permission status:{' '}
                  <span className="font-mono text-[#111322]">{notifStatus}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleRequestNotifications()}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-xl bg-[#111322] hover:bg-[#232742] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5 text-[#06D6F2]" />
                {notifStatus === 'granted' ? 'Send Test Notification' : 'Enable Browser Alerts'}
              </button>
            </div>
          </section>

          {/* In-App Reminder Center */}
          <section className="lg:col-span-5 bg-white border border-[#E6E9F2] rounded-3xl p-6 space-y-4 pearl-card-shadow">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#111322]">Active Reminder Center</h2>
              <span className="text-xs font-mono font-semibold text-[#E6007A] tabular-nums">
                {alerts.length} active
              </span>
            </div>

            {alerts.length === 0 ? (
              <p className="text-sm text-[#5A607A] py-4">
                No friends match your active reminder window today. Enable 7 days before or add an upcoming birthday to preview live alerts.
              </p>
            ) : (
              <ul className="divide-y divide-[#F1F3F9]">
                {alerts.map((alert) => (
                  <li key={alert.id} className="py-3 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onSelectFriend(alert.friend.id)}
                      className="w-full flex items-center gap-3 text-left group cursor-pointer"
                    >
                      <Avatar
                        name={alert.friend.name}
                        photoUrl={alert.friend.photoUrl}
                        accentTone={alert.friend.accentTone}
                        size="sm"
                        highlightRing={alert.daysRemaining === 0}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#111322] group-hover:text-[#E6007A] transition-colors">
                          {alert.message}
                        </p>
                        <p className="text-xs text-[#5A607A] font-mono tabular-nums mt-0.5">
                          Scheduled {alert.reminderTime} · {alert.friend.category}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: LIVE NATIVE HOME SCREEN WIDGET PREVIEW */}
      {subTab === 'widget' && (
        <div className="bg-white border border-[#E6E9F2] rounded-3xl p-6 sm:p-8 space-y-6 pearl-card-shadow">
          <div>
            <h2 className="text-lg font-semibold text-[#111322]">
              Home Screen Widget Preview (iOS WidgetKit & Android AppWidget)
            </h2>
            <p className="text-sm text-[#5A607A] mt-1">
              Live preview synced directly to your database. Every CRUD update automatically refreshes widget payloads via <code className="font-mono text-xs text-[#111322]">home_widget</code>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start bg-[#F8F9FC] border border-[#E6E9F2] rounded-3xl p-6">
            {/* Small 2x2 Widget */}
            <div className="md:col-span-5 flex flex-col items-center">
              <p className="text-xs font-medium text-[#5A607A] mb-3">Small Widget (2 × 2)</p>
              <div className="w-48 h-48 rounded-[28px] bg-white border border-[#E6E9F2] p-4 flex flex-col justify-between neon-glow-magenta">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#E6007A]">Next up</span>
                  {nextOne && (
                    <Avatar
                      name={nextOne.friend.name}
                      photoUrl={nextOne.friend.photoUrl}
                      accentTone={nextOne.friend.accentTone}
                      size="sm"
                      highlightRing={nextOne.isToday}
                    />
                  )}
                </div>

                {nextOne ? (
                  <div>
                    <p className="text-lg font-display font-bold text-[#111322] leading-tight truncate">
                      {nextOne.friend.name}
                    </p>
                    <p className="text-xs text-[#5A607A] mt-0.5 tabular-nums">
                      {nextOne.formattedBirthdayShort} · Turning {nextOne.turningAge}
                    </p>
                    <p className="text-xs font-mono font-semibold text-[#00A8C6] mt-2 tabular-nums">
                      {nextOne.countdownLabel}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#5A607A]">No birthdays saved</p>
                )}
              </div>
            </div>

            {/* Medium 4x2 Widget */}
            <div className="md:col-span-7 flex flex-col items-center">
              <p className="text-xs font-medium text-[#5A607A] mb-3">Medium Widget (4 × 2)</p>
              <div className="w-full max-w-sm rounded-[28px] bg-white border border-[#E6E9F2] p-5 pearl-card-shadow">
                <div className="flex items-center justify-between mb-3.5">
                  <span className="text-xs font-display font-bold text-[#111322]">Lumina</span>
                  <span className="text-xs font-mono text-[#00A8C6] font-semibold tabular-nums">
                    Upcoming ({friends.length})
                  </span>
                </div>

                <ul className="space-y-2.5">
                  {nextThree.map((item) => (
                    <li key={item.friend.id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          name={item.friend.name}
                          photoUrl={item.friend.photoUrl}
                          accentTone={item.friend.accentTone}
                          size="sm"
                          highlightRing={item.isToday}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#111322] truncate">
                            {item.friend.name}
                          </p>
                          <p className="text-[11px] text-[#5A607A] tabular-nums">
                            {item.formattedBirthdayShort} · Turning {item.turningAge}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-mono font-semibold tabular-nums whitespace-nowrap ${
                          item.isToday ? 'text-[#E6007A]' : 'text-[#111322]'
                        }`}
                      >
                        {item.countdownLabel}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BACKUP & EXPORT */}
      {subTab === 'backup' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white border border-[#E6E9F2] rounded-3xl p-6 space-y-4 pearl-card-shadow">
            <h2 className="text-lg font-semibold text-[#111322]">Export Your Data</h2>
            <p className="text-sm text-[#5A607A] leading-relaxed">
              Download a full portable backup of all {friends.length} friends, gift checklists, photos, and reminder settings whenever switching devices or browsers.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  exportBackupJson(friends, settings);
                  onNotify('JSON backup downloaded.');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#111322] hover:bg-[#232742] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#06D6F2]" />
                Export JSON Backup
              </button>

              <button
                type="button"
                onClick={() => {
                  exportFriendsToExcel(friends);
                  onNotify('Excel spreadsheet exported.');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] text-sm font-semibold text-[#111322] transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#E6007A]" />
                Export Excel (.xlsx)
              </button>
            </div>
          </section>

          <section className="bg-white border border-[#E6E9F2] rounded-3xl p-6 space-y-4 pearl-card-shadow">
            <h2 className="text-lg font-semibold text-[#111322]">Restore From JSON Backup</h2>
            <p className="text-sm text-[#5A607A] leading-relaxed">
              Restore a previously exported Lumina <code className="font-mono text-xs">.json</code> backup file directly into local storage.
            </p>
            {restoreError && (
              <p role="alert" className="text-xs text-red-600 font-medium">
                {restoreError}
              </p>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] text-sm font-semibold text-[#111322] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#7C3AED]" />
                Choose Backup JSON
              </button>
              <input
                ref={restoreInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  void handleRestoreFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: FLUTTER MULTI-PLATFORM SETUP KIT */}
      {subTab === 'flutter' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E6E9F2] rounded-3xl p-6 pearl-card-shadow">
            <h2 className="text-lg font-semibold text-[#111322]">
              Flutter iOS, Android & Web Setup Guide
            </h2>
            <p className="text-sm text-[#5A607A] mt-1">
              Copy-ready configuration for deploying the companion Flutter codebase with Drift SQLite + WASM, Riverpod, local notifications, and native WidgetKit / AppWidget extensions.
            </p>
          </div>

          {FLUTTER_KIT_SECTIONS.map((section) => (
            <section
              key={section.id}
              className="bg-white border border-[#E6E9F2] rounded-3xl overflow-hidden pearl-card-shadow"
            >
              <div className="px-6 py-4 border-b border-[#E6E9F2] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#111322]">{section.title}</h3>
                  <p className="text-xs text-[#5A607A] mt-0.5">{section.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyCode(section.id, section.code)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl border border-[#E6E9F2] bg-[#F8F9FC] hover:bg-white text-xs font-semibold text-[#111322] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedId === section.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#00A8C6]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#5A607A]" />
                      Copy {section.filename}
                    </>
                  )}
                </button>
              </div>
              <pre className="p-5 bg-[#111322] text-[#E6E9F2] text-xs font-mono overflow-x-auto leading-relaxed">
                <code>{section.code}</code>
              </pre>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
