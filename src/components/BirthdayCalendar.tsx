import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { BirthdayComputed, Friend } from '../types/birthday';
import {
  type CivilDate,
  formatIsoCivilDate,
  getBirthdaysInMonth,
  getDaysInMonth,
} from '../utils/birthdayMath';
import { Avatar } from './Avatar';

interface BirthdayCalendarProps {
  friends: Friend[];
  today: CivilDate;
  onSelectFriend: (id: string) => void;
  onAddFriendForDate: (isoDate: string) => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function BirthdayCalendar({
  friends,
  today,
  onSelectFriend,
  onAddFriendForDate,
}: BirthdayCalendarProps) {
  const [viewYear, setViewYear] = useState(today.year);
  const [viewMonth, setViewMonth] = useState(today.month);
  const [selectedDay, setSelectedDay] = useState<number>(today.day);

  const birthdaysByDay = useMemo(
    () => getBirthdaysInMonth(friends, viewYear, viewMonth, today),
    [friends, viewYear, viewMonth, today]
  );

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstWeekday = new Date(viewYear, viewMonth - 1, 1).getDay();

  const monthTotal = useMemo(() => {
    let count = 0;
    birthdaysByDay.forEach((list) => {
      count += list.length;
    });
    return count;
  }, [birthdaysByDay]);

  const selectedBirthdays: BirthdayComputed[] = birthdaysByDay.get(selectedDay) ?? [];

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  const jumpToToday = () => {
    setViewYear(today.year);
    setViewMonth(today.month);
    setSelectedDay(today.day);
  };

  const selectedIsoForNewFriend = formatIsoCivilDate({
    year: 1998,
    month: viewMonth,
    day: Math.min(selectedDay, daysInMonth),
  });

  const isViewingTodayMonth = viewYear === today.year && viewMonth === today.month;

  return (
    <section
      aria-label="Birthday calendar"
      className="bg-white border border-[#E6E9F2] rounded-3xl p-5 sm:p-6 flex flex-col justify-between h-full pearl-card-shadow"
    >
      <div>
        {/* Calendar Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-[#111322] tracking-tight">
              {MONTH_NAMES[viewMonth - 1]} {viewYear}
            </h2>
            <p className="text-xs text-[#5A607A] mt-0.5 tabular-nums">
              {monthTotal === 0
                ? 'No birthdays this month'
                : `${monthTotal} ${monthTotal === 1 ? 'birthday' : 'birthdays'} in ${MONTH_NAMES[viewMonth - 1]}`}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {!isViewingTodayMonth && (
              <button
                type="button"
                onClick={jumpToToday}
                className="px-3 py-1.5 min-h-[40px] rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] text-xs font-medium text-[#111322] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Today
              </button>
            )}
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="w-10 h-10 rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] flex items-center justify-center text-[#111322] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="w-10 h-10 rounded-xl border border-[#E6E9F2] bg-white hover:bg-[#F8F9FC] flex items-center justify-center text-[#111322] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center mb-2">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="text-xs font-medium text-[#5A607A] py-1"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {Array.from({ length: firstWeekday }).map((_, idx) => (
            <div key={`pad-${idx}`} className="aspect-square" />
          ))}

          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
            const list = birthdaysByDay.get(day) ?? [];
            const hasBirthdays = list.length > 0;
            const isToday = isViewingTodayMonth && day === today.day;
            const isSelected = day === selectedDay;

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                aria-label={`${MONTH_NAMES[viewMonth - 1]} ${day}, ${viewYear}${
                  hasBirthdays ? `, ${list.length} birthday${list.length > 1 ? 's' : ''}` : ''
                }`}
                aria-pressed={isSelected}
                className={`relative aspect-square min-h-[42px] rounded-2xl flex flex-col items-center justify-center text-sm font-mono tabular-nums transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#111322] text-white font-semibold shadow-sm'
                    : isToday
                      ? 'bg-[#FFF0F7] text-[#E6007A] font-semibold ring-1 ring-[#E6007A]/50'
                      : hasBirthdays
                        ? 'bg-[#F8F9FC] hover:bg-[#FFF0F7]/70 text-[#111322] font-semibold ring-1 ring-[#00A8C6]/45'
                        : 'text-[#111322] hover:bg-[#F8F9FC]'
                }`}
              >
                <span>{day}</span>
                {hasBirthdays && (
                  <span
                    aria-hidden="true"
                    className="flex items-center gap-0.5 mt-0.5"
                  >
                    {list.slice(0, 3).map((b, idx) => (
                      <span
                        key={b.friend.id}
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected
                            ? idx === 0
                              ? 'bg-[#FF4DA6]'
                              : 'bg-[#06D6F2]'
                            : b.isToday
                              ? 'bg-[#E6007A]'
                              : 'bg-[#00A8C6]'
                        }`}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Date Panel */}
      <div className="mt-5 pt-4 border-t border-[#E6E9F2]">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#00A8C6]" />
            <h3 className="text-sm font-semibold text-[#111322]">
              {MONTH_NAMES[viewMonth - 1]} {selectedDay}
            </h3>
            <span className="text-xs text-[#5A607A] tabular-nums">
              · {selectedBirthdays.length === 0
                ? 'No celebrations'
                : `${selectedBirthdays.length} ${selectedBirthdays.length === 1 ? 'celebration' : 'celebrations'}`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onAddFriendForDate(selectedIsoForNewFriend)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-medium text-[#E6007A] hover:bg-[#FFF0F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add on date
          </button>
        </div>

        {selectedBirthdays.length === 0 ? (
          <p className="text-xs text-[#5A607A] py-2">
            Tap any highlighted date above to preview birthdays, or add someone born on {MONTH_NAMES[viewMonth - 1]} {selectedDay}.
          </p>
        ) : (
          <ul className="space-y-2">
            {selectedBirthdays.map((item) => (
              <li key={item.friend.id}>
                <button
                  type="button"
                  onClick={() => onSelectFriend(item.friend.id)}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-[#F8F9FC] hover:bg-[#FFF0F7]/60 transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      name={item.friend.name}
                      photoUrl={item.friend.photoUrl}
                      accentTone={item.friend.accentTone}
                      size="sm"
                      highlightRing={item.isToday}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111322] truncate">
                        {item.friend.name}
                      </p>
                      <p className="text-xs text-[#5A607A] truncate">
                        Turning {item.turningAge} · {item.friend.category}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                      item.isToday ? 'text-[#E6007A]' : 'text-[#00A8C6]'
                    }`}
                  >
                    {item.countdownLabel}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
