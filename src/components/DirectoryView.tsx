import { useMemo, useState } from 'react';
import { Instagram, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { BirthdayComputed, Friend, FriendCategory } from '../types/birthday';
import { FRIEND_CATEGORIES } from '../types/birthday';
import { getInstagramUrl, parseIsoDateParts } from '../utils/birthdayMath';
import { Avatar } from './Avatar';

interface DirectoryViewProps {
  items: BirthdayComputed[];
  showZodiac: boolean;
  onSelectFriend: (id: string) => void;
  onEditFriend: (friend: Friend) => void;
  onDeleteFriend: (friend: Friend) => void;
  onAddFriend: () => void;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

type SortMode = 'upcoming' | 'name' | 'age';

export function DirectoryView({
  items,
  showZodiac,
  onSelectFriend,
  onEditFriend,
  onDeleteFriend,
  onAddFriend,
}: DirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | FriendCategory>('All');
  const [monthFilter, setMonthFilter] = useState<number>(0); // 0 = all months
  const [sortMode, setSortMode] = useState<SortMode>('upcoming');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (categoryFilter !== 'All' && item.friend.category !== categoryFilter) {
        return false;
      }
      if (monthFilter > 0) {
        const parts = parseIsoDateParts(item.friend.dob);
        if (!parts || parts.month !== monthFilter) return false;
      }
      if (q) {
        const hay = [
          item.friend.name,
          item.friend.notes,
          item.friend.instagram ?? '',
          item.friend.category,
          ...item.friend.gifts.map((g) => g.label),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === 'name') {
      return [...list].sort((a, b) => a.friend.name.localeCompare(b.friend.name));
    }
    if (sortMode === 'age') {
      return [...list].sort((a, b) => b.turningAge - a.turningAge);
    }
    return list;
  }, [items, query, categoryFilter, monthFilter, sortMode]);

  const hasActiveFilters = query.trim() !== '' || categoryFilter !== 'All' || monthFilter !== 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111322]">
            Friends Directory
          </h1>
          <p className="text-sm text-[#5A607A] mt-1 tabular-nums">
            Showing {filtered.length} of {items.length} saved friends
          </p>
        </div>

        <button
          type="button"
          onClick={onAddFriend}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#E6007A] hover:bg-[#CC006B] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Friend
        </button>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white border border-[#E6E9F2] rounded-3xl p-4 sm:p-5 space-y-4 pearl-card-shadow">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8E95AE] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="directory-search" className="sr-only">
              Search friends by name, notes, Instagram, or gift ideas
            </label>
            <input
              id="directory-search"
              type="search"
              placeholder="Search by name, notes, Instagram handle, or gift ideas..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E6E9F2] bg-[#F8F9FC] focus:bg-white pl-10 pr-9 text-sm text-[#111322] placeholder:text-[#8E95AE] focus:border-[#E6007A] focus:outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg hover:bg-[#E6E9F2] flex items-center justify-center text-[#5A607A] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="month-filter" className="sr-only">
              Filter by birth month
            </label>
            <select
              id="month-filter"
              value={monthFilter}
              onChange={(e) => setMonthFilter(Number(e.target.value))}
              className="min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white px-3 text-sm text-[#111322] focus:border-[#E6007A] focus:outline-none"
            >
              <option value={0}>All Months</option>
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>

            <label htmlFor="sort-mode" className="sr-only">
              Sort friends
            </label>
            <select
              id="sort-mode"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="min-h-[44px] rounded-xl border border-[#E6E9F2] bg-white px-3 text-sm text-[#111322] focus:border-[#E6007A] focus:outline-none"
            >
              <option value="upcoming">Sort: Next Upcoming</option>
              <option value="name">Sort: Name A–Z</option>
              <option value="age">Sort: Turning Age</option>
            </select>
          </div>
        </div>

        {/* Category Segmented Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['All', ...FRIEND_CATEGORIES] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 min-h-[38px] rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#111322] text-white'
                    : 'bg-[#F8F9FC] text-[#5A607A] hover:text-[#111322] hover:bg-[#F1F3F9]'
                }`}
              >
                {cat}
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategoryFilter('All');
                setMonthFilter(0);
              }}
              className="ml-auto px-3 py-1.5 min-h-[38px] text-xs font-medium text-[#E6007A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Results List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E6E9F2] rounded-3xl p-10 text-center">
          <h2 className="text-lg font-semibold text-[#111322]">No matching friends found</h2>
          <p className="text-sm text-[#5A607A] mt-1">
            {hasActiveFilters
              ? 'Try clearing your search or choosing another month or category.'
              : 'Start building your celebration list by adding your first friend.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategoryFilter('All');
                setMonthFilter(0);
              }}
              className="mt-4 px-4 py-2 min-h-[42px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] text-sm font-medium text-[#111322] cursor-pointer"
            >
              Clear Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddFriend}
              className="mt-4 px-4 py-2 min-h-[42px] rounded-xl bg-[#E6007A] text-white text-sm font-semibold cursor-pointer"
            >
              Add First Friend
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#E6E9F2] rounded-3xl overflow-hidden pearl-card-shadow">
          <ul className="divide-y divide-[#F1F3F9]">
            {filtered.map((item) => {
              const igUrl = getInstagramUrl(item.friend.instagram);
              return (
                <li
                  key={item.friend.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-3.5 hover:bg-[#F8F9FC]/80 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectFriend(item.friend.id)}
                    className="flex items-center gap-3.5 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <Avatar
                      name={item.friend.name}
                      photoUrl={item.friend.photoUrl}
                      accentTone={item.friend.accentTone}
                      size="md"
                      highlightRing={item.isToday}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm sm:text-base font-semibold text-[#111322] truncate">
                          {item.friend.name}
                        </span>
                        {item.isMilestone && (
                          <span className="text-xs font-semibold text-[#D97706] whitespace-nowrap shrink-0">
                            · Turning {item.turningAge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5A607A] mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span>{item.friend.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.formattedBirthdayShort}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Turning {item.turningAge}</span>
                        {showZodiac && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {item.zodiac.symbol} {item.zodiac.name}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-14 sm:pl-0 shrink-0">
                    <span
                      className={`text-xs font-mono font-semibold tabular-nums whitespace-nowrap ${
                        item.isToday
                          ? 'text-[#E6007A]'
                          : item.isTomorrow
                            ? 'text-[#00A8C6]'
                            : 'text-[#111322]'
                      }`}
                    >
                      {item.countdownLabel}
                    </span>

                    <div className="flex items-center gap-1">
                      {igUrl && (
                        <a
                          href={igUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open Instagram for ${item.friend.name}`}
                          className="w-9 h-9 rounded-xl hover:bg-[#FFF0F7] text-[#5A607A] hover:text-[#E6007A] flex items-center justify-center transition-colors"
                        >
                          <Instagram className="w-4 h-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditFriend(item.friend)}
                        aria-label={`Edit ${item.friend.name}`}
                        className="w-9 h-9 rounded-xl hover:bg-[#F1F3F9] text-[#5A607A] hover:text-[#111322] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteFriend(item.friend)}
                        aria-label={`Delete ${item.friend.name}`}
                        className="w-9 h-9 rounded-xl hover:bg-red-50 text-[#5A607A] hover:text-[#DC2626] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
