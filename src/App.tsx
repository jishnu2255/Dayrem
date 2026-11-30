import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CalendarHeart,
  FileSpreadsheet,
  LayoutDashboard,
  PartyPopper,
  Plus,
  Users,
} from 'lucide-react';
import type { AppSettings, AppTab, Friend } from './types/birthday';
import { DEFAULT_SETTINGS } from './data/seedFriends';
import {
  deleteFriendById,
  loadInitialData,
  saveAllFriends,
  saveFriend,
  saveFriendsBatch,
  saveSettings,
} from './lib/db';
import {
  computeDashboardMetrics,
  getUpcomingAlerts,
  sortFriendsByUpcoming,
  toLocalCivilDate,
} from './utils/birthdayMath';
import { fireConfettiBurst, triggerHaptic } from './lib/confetti';
import { SwipeDeck } from './components/SwipeDeck';
import { BirthdayCalendar } from './components/BirthdayCalendar';
import { DirectoryView } from './components/DirectoryView';
import { BulkImportView } from './components/BulkImportView';
import { RemindersAndKitView } from './components/RemindersAndKitView';
import { FriendProfileModal } from './components/FriendProfileModal';
import { FriendFormModal } from './components/FriendFormModal';
import { UndoSnackbar, type SnackbarState } from './components/UndoSnackbar';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'directory', label: 'Directory', icon: Users },
  { id: 'import', label: 'Bulk Import', icon: FileSpreadsheet },
  { id: 'reminders', label: 'Reminders', icon: Bell },
];

export default function App() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [deckIndex, setDeckIndex] = useState(0);

  // Modals
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [profileOpenWish, setProfileOpenWish] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingFriend, setEditingFriend] = useState<Friend | null>(null);
  const [formDefaultDob, setFormDefaultDob] = useState<string | undefined>(undefined);

  // Undo-Delete & Snackbar state
  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null);
  const deletedFriendRef = useRef<Friend | null>(null);
  const snackbarTimerRef = useRef<number | null>(null);
  const confettiFiredRef = useRef(false);

  const today = useMemo(() => toLocalCivilDate(), []);

  useEffect(() => {
    let active = true;
    loadInitialData().then(({ friends: loadedFriends, settings: loadedSettings }) => {
      if (!active) return;
      setFriends(loadedFriends);
      setSettings(loadedSettings);
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const upcomingSorted = useMemo(
    () => sortFriendsByUpcoming(friends, today),
    [friends, today]
  );

  const metrics = useMemo(
    () => computeDashboardMetrics(friends, today),
    [friends, today]
  );

  const alerts = useMemo(
    () => getUpcomingAlerts(friends, settings, today),
    [friends, settings, today]
  );

  const selectedComputed = useMemo(
    () => upcomingSorted.find((item) => item.friend.id === selectedFriendId) ?? null,
    [upcomingSorted, selectedFriendId]
  );

  // Fire subtle confetti once on opening the app when someone has a birthday today
  useEffect(() => {
    if (!isLoaded || confettiFiredRef.current) return;
    if (settings.confettiOnToday && metrics.todayCount > 0) {
      confettiFiredRef.current = true;
      const timer = window.setTimeout(() => {
        fireConfettiBurst(0.36, 0.32);
      }, 320);
      return () => window.clearTimeout(timer);
    }
  }, [isLoaded, metrics.todayCount, settings.confettiOnToday]);

  const showToast = useCallback((message: string, canUndo = false) => {
    if (snackbarTimerRef.current) {
      window.clearTimeout(snackbarTimerRef.current);
    }
    setSnackbar({ id: String(Date.now()), message, canUndo });
    snackbarTimerRef.current = window.setTimeout(() => {
      setSnackbar(null);
      if (!canUndo) return;
      deletedFriendRef.current = null;
    }, 6000);
  }, []);

  const handleOpenAdd = (presetDob?: string) => {
    setEditingFriend(null);
    setFormDefaultDob(presetDob);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (friend: Friend) => {
    setEditingFriend(friend);
    setFormDefaultDob(undefined);
    setIsFormOpen(true);
  };

  const handleOpenProfile = (id: string, openWish = false) => {
    setSelectedFriendId(id);
    setProfileOpenWish(openWish);
  };

  const handleSaveFriend = async (saved: Friend) => {
    const isEdit = friends.some((f) => f.id === saved.id);
    setFriends((prev) => {
      const next = isEdit ? prev.map((f) => (f.id === saved.id ? saved : f)) : [saved, ...prev];
      return next;
    });
    await saveFriend(saved);
    showToast(isEdit ? `Updated ${saved.name}.` : `Added ${saved.name} to your birthday list.`);
  };

  const handleUpdateFriendInline = async (updated: Friend) => {
    setFriends((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    await saveFriend(updated);
  };

  const handleDeleteFriend = async (friend: Friend) => {
    deletedFriendRef.current = friend;
    setFriends((prev) => prev.filter((f) => f.id !== friend.id));
    setDeckIndex(0);
    await deleteFriendById(friend.id);
    triggerHaptic(14);
    showToast(`Deleted ${friend.name}.`, true);
  };

  const handleUndoDelete = async () => {
    const restored = deletedFriendRef.current;
    if (!restored) return;
    deletedFriendRef.current = null;
    setFriends((prev) => [restored, ...prev]);
    await saveFriend(restored);
    triggerHaptic(10);
    showToast(`Restored ${restored.name}.`, false);
  };

  const handleCommitBulkImport = async (
    newFriends: Friend[],
    updatedFriends: Friend[],
    summaryMessage: string
  ) => {
    const updatedMap = new Map(updatedFriends.map((f) => [f.id, f]));
    setFriends((prev) => {
      const merged = prev.map((f) => updatedMap.get(f.id) ?? f);
      return [...newFriends, ...merged];
    });
    await saveFriendsBatch([...newFriends, ...updatedFriends]);
    showToast(summaryMessage);
    setActiveTab('directory');
  };

  const handleUpdateSettings = async (next: AppSettings) => {
    setSettings(next);
    await saveSettings(next);
  };

  const handleRestoreBackup = async (restoredFriends: Friend[], restoredSettings?: AppSettings) => {
    setFriends(restoredFriends);
    await saveAllFriends(restoredFriends, true);
    if (restoredSettings) {
      const merged = { ...DEFAULT_SETTINGS, ...restoredSettings };
      setSettings(merged);
      await saveSettings(merged);
    }
    setDeckIndex(0);
  };

  const todayCelebrants = upcomingSorted.filter((item) => item.isToday);

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-[#111322] flex flex-col lg:flex-row">
      {/* Desktop Adaptive Sidebar Navigation */}
      <aside
        aria-label="Primary sidebar navigation"
        className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#E6E9F2] px-5 py-6 justify-between z-30"
      >
        <div className="space-y-8">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#E6007A] via-[#7C3AED] to-[#00A8C6] text-white flex items-center justify-center shadow-sm">
              <CalendarHeart className="w-5 h-5" />
            </span>
            <span className="text-xl font-display font-bold tracking-tight text-[#111322] whitespace-nowrap">
              Lumina
            </span>
          </button>

          {/* Primary Nav Links */}
          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#FFF0F7] text-[#B80061] font-semibold'
                      : 'text-[#5A607A] hover:text-[#111322] hover:bg-[#F8F9FC]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? 'text-[#E6007A]' : 'text-[#8E95AE]'}`} />
                    {item.label}
                  </span>
                  {item.id === 'reminders' && alerts.length > 0 && (
                    <span className="text-xs font-mono font-semibold text-[#E6007A] tabular-nums">
                      {alerts.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom CTA */}
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => handleOpenAdd()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[46px] rounded-2xl bg-[#E6007A] hover:bg-[#CC006B] text-white text-sm font-semibold transition-colors neon-glow-magenta whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Friend
          </button>
        </div>
      </aside>

      {/* Mobile Compact Top App Bar (54px height) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-[#E6E9F2] px-4 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#E6007A] via-[#7C3AED] to-[#00A8C6] text-white flex items-center justify-center">
            <CalendarHeart className="w-4 h-4" />
          </span>
          <span className="text-lg font-display font-bold tracking-tight text-[#111322]">
            Lumina
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleOpenAdd()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#E6007A] hover:bg-[#CC006B] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Friend
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {!isLoaded ? (
            <div className="space-y-6 animate-pulse" aria-label="Loading birthdays">
              <div className="h-10 w-56 bg-[#E6E9F2] rounded-xl" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 bg-white border border-[#E6E9F2] rounded-2xl" />
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 h-[480px] bg-white border border-[#E6E9F2] rounded-3xl" />
                <div className="lg:col-span-7 h-[480px] bg-white border border-[#E6E9F2] rounded-3xl" />
              </div>
            </div>
          ) : activeTab === 'dashboard' ? (
            <div className="space-y-6">
              {/* Top Contextual Heading + Today Celebration Banner */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111322]">
                    Celebration Dashboard
                  </h1>
                  <p className="text-sm text-[#5A607A] mt-0.5">
                    Every upcoming birthday sorted across the 365-day cycle.
                  </p>
                </div>

                {todayCelebrants.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(16);
                      fireConfettiBurst(0.65, 0.22);
                      handleOpenProfile(todayCelebrants[0].friend.id, true);
                    }}
                    className="inline-flex items-center gap-2.5 px-4 py-2.5 min-h-[44px] rounded-2xl bg-[#FFF0F7] border border-[#FF1E8E]/30 hover:bg-[#FFE4F2] text-sm font-semibold text-[#B80061] transition-colors cursor-pointer"
                  >
                    <PartyPopper className="w-4 h-4 text-[#E6007A] shrink-0" />
                    <span className="truncate max-w-[260px] sm:max-w-none">
                      Today: {todayCelebrants.map((c) => c.friend.name).join(', ')} — Send Quick Wish
                    </span>
                  </button>
                )}
              </div>

              {/* 4 Live Summary Metric Strip (Single Full-Width Row) */}
              <section
                aria-label="Birthday summary metrics"
                className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4"
              >
                <div className="bg-white border border-[#E6E9F2] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs font-medium text-[#5A607A]">This Month</p>
                  <p className="text-2xl sm:text-3xl font-mono font-semibold text-[#111322] tabular-nums mt-1.5">
                    {metrics.thisMonthCount}
                  </p>
                  <p className="text-xs text-[#5A607A] mt-1">
                    {metrics.todayCount > 0 ? `${metrics.todayCount} celebrating today` : 'Scheduled this month'}
                  </p>
                </div>

                <div className="bg-white border border-[#E6E9F2] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs font-medium text-[#5A607A]">Remaining This Year</p>
                  <p className="text-2xl sm:text-3xl font-mono font-semibold text-[#00A8C6] tabular-nums mt-1.5">
                    {metrics.remainingThisYearCount}
                  </p>
                  <p className="text-xs text-[#5A607A] mt-1">Before Jan 1</p>
                </div>

                <div className="bg-white border border-[#E6E9F2] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs font-medium text-[#5A607A]">Next Upcoming</p>
                  {metrics.nextUpcoming ? (
                    <>
                      <p className="text-2xl sm:text-3xl font-mono font-semibold text-[#E6007A] tabular-nums mt-1.5 truncate">
                        {metrics.nextUpcoming.daysRemaining === 0
                          ? 'Today'
                          : `${metrics.nextUpcoming.daysRemaining}d`}
                      </p>
                      <p className="text-xs text-[#5A607A] mt-1 truncate">
                        {metrics.nextUpcoming.friend.name} · {metrics.nextUpcoming.formattedBirthdayShort}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-2xl sm:text-3xl font-mono font-semibold text-[#111322] mt-1.5">—</p>
                      <p className="text-xs text-[#5A607A] mt-1">Add a friend to begin</p>
                    </>
                  )}
                </div>

                <div className="bg-white border border-[#E6E9F2] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs font-medium text-[#5A607A]">Total Saved</p>
                  <p className="text-2xl sm:text-3xl font-mono font-semibold text-[#7C3AED] tabular-nums mt-1.5">
                    {metrics.totalFriends}
                  </p>
                  <p className="text-xs text-[#5A607A] mt-1">Stored locally</p>
                </div>
              </section>

              {/* Multi-Column Centerpiece: Swipeable Deck + Interactive Calendar */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-5">
                  <SwipeDeck
                    items={upcomingSorted}
                    activeIndex={deckIndex}
                    onIndexChange={setDeckIndex}
                    onSelectFriend={handleOpenProfile}
                    onAddFriend={() => handleOpenAdd()}
                    showZodiac={settings.showZodiac}
                  />
                </div>

                <div className="lg:col-span-7">
                  <BirthdayCalendar
                    friends={friends}
                    today={today}
                    onSelectFriend={(id) => handleOpenProfile(id, false)}
                    onAddFriendForDate={(iso) => handleOpenAdd(iso)}
                  />
                </div>
              </div>
            </div>
          ) : activeTab === 'directory' ? (
            <DirectoryView
              items={upcomingSorted}
              showZodiac={settings.showZodiac}
              onSelectFriend={(id) => handleOpenProfile(id, false)}
              onEditFriend={handleOpenEdit}
              onDeleteFriend={handleDeleteFriend}
              onAddFriend={() => handleOpenAdd()}
            />
          ) : activeTab === 'import' ? (
            <BulkImportView
              existingFriends={friends}
              onCommitImport={handleCommitBulkImport}
            />
          ) : (
            <RemindersAndKitView
              friends={friends}
              upcomingSorted={upcomingSorted}
              alerts={alerts}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onRestoreBackup={handleRestoreBackup}
              onSelectFriend={(id) => handleOpenProfile(id, false)}
              onNotify={(msg) => showToast(msg, false)}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (64px height; combined with 56px top bar = 120px <= 15% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/92 backdrop-blur-md border-t border-[#E6E9F2] grid grid-cols-4 items-center px-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#E6007A] font-semibold' : 'text-[#5A607A]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Dedicated Friend Profile Modal */}
      <FriendProfileModal
        item={selectedComputed}
        initialFocusWish={profileOpenWish}
        showZodiac={settings.showZodiac}
        onClose={() => setSelectedFriendId(null)}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteFriend}
        onUpdateFriend={handleUpdateFriendInline}
      />

      {/* Add / Edit Friend Modal */}
      <FriendFormModal
        isOpen={isFormOpen}
        editingFriend={editingFriend}
        defaultDob={formDefaultDob}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSaveFriend}
      />

      {/* Undo-Delete & Feedback Snackbar */}
      <UndoSnackbar
        snackbar={snackbar}
        onUndo={handleUndoDelete}
        onDismiss={() => setSnackbar(null)}
      />
    </div>
  );
}
