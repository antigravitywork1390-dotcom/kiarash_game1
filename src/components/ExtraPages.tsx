import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  Bell,
  BellRing,
  Bookmark,
  Calendar,
  Check,
  ChevronLeft,
  Scale,
  Trash2,
} from 'lucide-react';
import type { AppDataState } from '../data/initialData';
import {
  bookmarkKey,
  computeReaderBadges,
  type BookmarkTargetType,
} from '../lib/engagement';
import {
  getArticleUrl,
  getGameUrl,
  getPickUrl,
  getTrailerUrl,
  navigateTo,
} from '../lib/routing';
import { playUiSound } from '../lib/sound';
import { ResilientImage } from './ResilientImage';
import { AnimatedSectionHeading } from './MotionPrimitives';

function go(e: React.MouseEvent<HTMLAnchorElement>, path: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  navigateTo(path);
}

function SimpleBreadcrumb({ label }: { label: string }) {
  return (
    <nav
      aria-label="مسیر صفحه"
      className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-6"
    >
      <a href="/" onClick={(e) => go(e, '/')} className="hover:text-light-primary dark:hover:text-dark-primary">
        صفحه اصلی
      </a>
      <ChevronLeft className="w-3.5 h-3.5 opacity-60" />
      <span className="text-light-on-surface dark:text-dark-on-surface font-bold">{label}</span>
    </nav>
  );
}

/* ==================== GAME COMPARISON STUDIO ==================== */
interface CompareGamesPageProps {
  data: AppDataState;
  onRecordCompare: () => void;
}

export function CompareGamesPage({ data, onRecordCompare }: CompareGamesPageProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const first = params.get('a');
      const second = params.get('b');
      const matched = [first, second].filter(
        (id): id is string => Boolean(id && data.games.some((g) => g.id === id)),
      );
      if (matched.length >= 2) return matched;
    }
    return data.games.slice(0, 2).map((g) => g.id);
  });

  useEffect(() => {
    onRecordCompare();
  }, [onRecordCompare]);

  const games = selectedIds
    .map((id) => data.games.find((g) => g.id === id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  const setSlot = (index: number, id: string) => {
    setSelectedIds((prev) => {
      const next = [...prev];
      next[index] = id;
      return next;
    });
    playUiSound('click');
  };

  const addThirdSlot = () => {
    if (selectedIds.length >= 3 || data.games.length < 3) return;
    const candidate = data.games.find((g) => !selectedIds.includes(g.id)) || data.games[2];
    if (candidate) setSelectedIds((prev) => [...prev, candidate.id]);
  };

  const removeThirdSlot = () => {
    setSelectedIds((prev) => prev.slice(0, 2));
  };

  const highestScore = games.length > 0 ? Math.max(...games.map((g) => g.score)) : 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-8">
      <SimpleBreadcrumb label="مقایسه بازی‌ها" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <AnimatedSectionHeading
          instant
          kicker="بررسی کنار هم"
          title="مقایسه‌گر تخصصی بازی‌ها"
        />
        {selectedIds.length < 3 && data.games.length >= 3 ? (
          <button
            type="button"
            onClick={addThirdSlot}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Scale className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            <span>افزودن بازی سوم</span>
          </button>
        ) : selectedIds.length === 3 ? (
          <button
            type="button"
            onClick={removeThirdSlot}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm cursor-pointer"
          >
            حذف ستون سوم
          </button>
        ) : null}
      </div>

      {/* Selector Row */}
      <div
        className={`grid grid-cols-1 gap-4 ${
          selectedIds.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
        }`}
      >
        {selectedIds.map((id, idx) => (
          <label
            key={idx}
            className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2 font-label text-label-sm"
          >
            <span>بازی {idx === 0 ? 'اول' : idx === 1 ? 'دوم' : 'سوم'}</span>
            <select
              value={id}
              onChange={(e) => setSlot(idx, e.target.value)}
              className="min-h-[44px] px-3 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
            >
              {data.games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title} ({g.score.toFixed(1)})
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {/* Visual Cards */}
      <div
        className={`grid grid-cols-1 gap-gutter-lg ${
          games.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
        }`}
      >
        {games.map((game, idx) => {
          const isWinner = games.length > 1 && game.score === highestScore;
          return (
            <div
              key={`${game.id}-${idx}`}
              className={`rounded-2xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low border flex flex-col ${
                isWinner
                  ? 'border-light-primary dark:border-dark-primary shadow-md'
                  : 'border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <div className="relative aspect-[616/353] overflow-hidden">
                <ResilientImage
                  src={game.image}
                  alt={game.title}
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="p-5 flex flex-col gap-4 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-label text-[12px] text-light-primary dark:text-dark-primary">
                      {game.genreLabel}
                      {isWinner && ' · برترین امتیاز'}
                    </span>
                    <h2 className="font-headline text-title-lg mt-0.5">{game.title}</h2>
                  </div>
                  <span className="font-display text-headline-lg text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                    {game.score.toFixed(1)}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, game.score * 10)}%` }}
                      transition={{ duration: 0.4 }}
                      className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
                    />
                  </div>
                </div>

                <dl className="divide-y divide-light-outline-variant/70 dark:divide-dark-outline-variant/70 font-body text-body-md">
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">پلتفرم‌ها</dt>
                    <dd className="text-left font-label text-[13px]">{game.platformText}</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">سازنده</dt>
                    <dd className="font-label text-[13px]">{game.developer}</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">تاریخ انتشار</dt>
                    <dd className="font-label text-[13px]">{game.releaseDate}</dd>
                  </div>
                </dl>

                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant flex-1">
                  {game.summary}
                </p>

                <a
                  href={getGameUrl(game)}
                  onClick={(e) => go(e, getGameUrl(game))}
                  className="btn-sheen min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
                >
                  <span>مشاهده برگه کامل</span>
                  <ArrowLeft className="w-4 h-4" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}

/* ==================== RELEASE CALENDAR PAGE ==================== */
interface ReleaseCalendarPageProps {
  data: AppDataState;
  onToggleReminder: (releaseId: string) => void;
}

export function ReleaseCalendarPage({ data, onToggleReminder }: ReleaseCalendarPageProps) {
  const [monthFilter, setMonthFilter] = useState('all');
  const releases = data.releaseCalendar || [];
  const months = useMemo(
    () => Array.from(new Set(releases.map((r) => r.monthLabel))),
    [releases],
  );
  const filtered = useMemo(
    () => (monthFilter === 'all' ? releases : releases.filter((r) => r.monthLabel === monthFilter)),
    [releases, monthFilter],
  );

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-8">
      <SimpleBreadcrumb label="تقویم انتشار بازی‌ها" />
      <div className="flex flex-col gap-4">
        <AnimatedSectionHeading
          instant
          kicker="برنامه انتشارهای پیش‌رو"
          title="تقویم انتشار بازی‌های آینده"
        />
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
          تاریخ انتشار بازی‌های مورد انتظار را دنبال کنید و با زدن دکمهٔ «یادآور» آن‌ها را در فهرست شخصی‌تان نگه دارید.
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMonthFilter('all')}
            className={`px-4 py-2 rounded-xl font-label text-label-sm cursor-pointer ${
              monthFilter === 'all'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            همه ماه‌ها ({releases.length.toLocaleString('fa-IR')})
          </button>
          {months.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMonthFilter(m)}
              className={`px-4 py-2 rounded-xl font-label text-label-sm cursor-pointer ${
                monthFilter === m
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {filtered.length === 0 ? (
          <div className="p-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-center">
            هنوز بازی جدیدی برای این بازه ثبت نشده است.
          </div>
        ) : (
          filtered.map((rel) => {
            const active = (data.reminders || []).includes(rel.id);
            return (
              <div
                key={rel.id}
                className="p-5 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-light-primary/60 dark:hover:border-dark-primary/60 transition-colors"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-20 shrink-0 p-2.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-center">
                    <Calendar className="w-4 h-4 mx-auto text-light-primary dark:text-dark-primary mb-1" />
                    <span className="block font-label text-[12px] font-bold leading-snug">
                      {rel.dayLabel}
                    </span>
                  </div>
                  <div className="min-w-0 flex flex-col gap-1">
                    <span className="font-label text-[12px] text-light-primary dark:text-dark-primary">
                      {rel.genreLabel} · {rel.statusLabel}
                    </span>
                    <h2 className="font-headline text-title-lg">{rel.title}</h2>
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {rel.platforms}
                    </span>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {rel.note}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onToggleReminder(rel.id);
                    playUiSound('bookmark');
                  }}
                  className={`shrink-0 min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-label text-label-sm cursor-pointer transition-colors ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                  }`}
                >
                  {active ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                  <span>{active ? 'یادآور فعال است' : 'تنظیم یادآور'}</span>
                </button>
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}

/* ==================== SAVED LIBRARY & READER BADGES ==================== */
interface SavedLibraryPageProps {
  data: AppDataState;
  onToggleBookmark: (type: BookmarkTargetType, id: string) => void;
  onToggleReminder: (releaseId: string) => void;
}

export function SavedLibraryPage({
  data,
  onToggleBookmark,
  onToggleReminder,
}: SavedLibraryPageProps) {
  const bookmarks = data.bookmarks || [];
  const reminders = (data.releaseCalendar || []).filter((r) => (data.reminders || []).includes(r.id));
  const badges = computeReaderBadges(data.readerStats, bookmarks.length, reminders.length);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const resolved = useMemo(() => {
    return bookmarks
      .map((bm) => {
        if (bm.type === 'article') {
          const item = data.articles.find((a) => a.id === bm.id);
          return item
            ? { key: bm.key, type: bm.type, id: bm.id, title: item.shortTitle || item.title, meta: `مقاله · ${item.readTime}`, image: item.image, href: getArticleUrl(item) }
            : null;
        }
        if (bm.type === 'game') {
          const item = data.games.find((g) => g.id === bm.id);
          return item
            ? { key: bm.key, type: bm.type, id: bm.id, title: item.title, meta: `بازی · امتیاز ${item.score.toFixed(1)}`, image: item.image, href: getGameUrl(item) }
            : null;
        }
        if (bm.type === 'trailer') {
          const item = data.trailers.find((t) => t.id === bm.id);
          return item
            ? { key: bm.key, type: bm.type, id: bm.id, title: item.title, meta: `تریلر · ${item.duration}`, image: item.image, href: getTrailerUrl(item) }
            : null;
        }
        const item = data.editorialPicks.find((p) => p.id === bm.id);
        return item
          ? { key: bm.key, type: bm.type, id: bm.id, title: item.title, meta: `انتخاب سردبیر · ${item.readTime}`, image: item.image, href: getPickUrl(item) }
          : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [bookmarks, data]);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-10">
      <SimpleBreadcrumb label="ذخیره‌شده‌ها و مدال‌ها" />
      <AnimatedSectionHeading
        instant
        kicker="کتابخانه شخصی شما"
        title="ذخیره‌شده‌ها و مدال‌های خواننده"
      />

      {/* Achievements / Reader Badges */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-headline-md flex items-center gap-2">
            <Award className="w-5 h-5 text-light-primary dark:text-dark-primary" />
            <span>مدال‌های تعامل شما</span>
          </h2>
          <span className="font-label text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
            {unlockedCount.toLocaleString('fa-IR')} از {badges.length.toLocaleString('fa-IR')} مدال باز شده
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`p-4 rounded-xl border flex flex-col gap-1.5 ${
                badge.unlocked
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/12'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low opacity-85'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-title-md">{badge.title}</span>
                {badge.unlocked ? (
                  <span className="inline-flex items-center gap-1 font-label text-[12px] text-light-primary dark:text-dark-primary">
                    <Check className="w-4 h-4" />
                    <span>کسب شد</span>
                  </span>
                ) : (
                  <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {badge.progressText}
                  </span>
                )}
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {badge.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bookmarks */}
      <section className="flex flex-col gap-4">
        <h2 className="font-headline text-headline-md flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-light-primary dark:text-dark-primary" />
          <span>موارد ذخیره‌شده ({resolved.length.toLocaleString('fa-IR')})</span>
        </h2>
        {resolved.length === 0 ? (
          <div className="p-8 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-center flex flex-col items-center gap-3">
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              هنوز مقاله، بازی یا تریلری ذخیره نکرده‌اید. روی آیکون نشانک در کنار هر کارت کلیک کنید.
            </p>
            <a
              href="/games"
              onClick={(e) => go(e, '/games')}
              className="px-5 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
            >
              مشاهده بازی‌ها
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {resolved.map((item) => (
              <div
                key={item.key}
                className="rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col"
              >
                <a href={item.href} onClick={(e) => go(e, item.href)} className="aspect-[616/353] overflow-hidden block">
                  <ResilientImage src={item.image} alt={item.title} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                </a>
                <div className="p-4 flex items-center justify-between gap-3">
                  <a href={item.href} onClick={(e) => go(e, item.href)} className="min-w-0 flex-1">
                    <span className="block font-label text-[12px] text-light-primary dark:text-dark-primary">
                      {item.meta}
                    </span>
                    <span className="block font-title text-title-md truncate mt-0.5">{item.title}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleBookmark(item.type, item.id);
                      playUiSound('click');
                    }}
                    aria-label="حذف از ذخیره‌شده‌ها"
                    className="p-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:text-light-error dark:hover:text-dark-error cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reminders */}
      {reminders.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="font-headline text-headline-md flex items-center gap-2">
            <BellRing className="w-5 h-5 text-light-primary dark:text-dark-primary" />
            <span>یادآورهای فعال انتشار</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {reminders.map((rel) => (
              <div
                key={rel.id}
                className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3"
              >
                <div>
                  <span className="font-label text-[12px] text-light-primary dark:text-dark-primary">
                    {rel.dayLabel} · {rel.genreLabel}
                  </span>
                  <h3 className="font-title text-title-md">{rel.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onToggleReminder(rel.id);
                    playUiSound('click');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] hover:text-light-error dark:hover:text-dark-error cursor-pointer"
                >
                  لغو یادآور
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export function isItemBookmarked(
  data: AppDataState,
  type: BookmarkTargetType,
  id: string,
): boolean {
  const k = bookmarkKey(type, id);
  return (data.bookmarks || []).some((b) => b.key === k);
}
