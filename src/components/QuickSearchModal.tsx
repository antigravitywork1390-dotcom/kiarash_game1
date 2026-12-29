import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Dices, Film, Gamepad2, Newspaper, Search, Sparkles, X } from 'lucide-react';
import type { AppDataState } from '../data/initialData';
import { getArticleUrl, getGameUrl, getPickUrl, getTrailerUrl, navigateTo } from '../lib/routing';
import { playUiSound } from '../lib/sound';
import { ResilientImage } from './ResilientImage';

interface QuickSearchModalProps {
  open: boolean;
  data: AppDataState;
  onClose: () => void;
}

interface SearchHit {
  key: string;
  kind: 'game' | 'article' | 'trailer' | 'pick';
  kindLabel: string;
  title: string;
  subtitle: string;
  image: string;
  href: string;
  badge?: string;
}

export function QuickSearchModal({ open, data, onClose }: QuickSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const allHits = useMemo<SearchHit[]>(() => {
    const games: SearchHit[] = data.games.map((g) => ({
      key: `g:${g.id}`,
      kind: 'game',
      kindLabel: 'بازی',
      title: g.title,
      subtitle: `${g.genreLabel} · ${g.platformText}`,
      image: g.image,
      href: getGameUrl(g),
      badge: g.score.toFixed(1),
    }));
    const articles: SearchHit[] = data.articles
      .filter((a) => a.status === 'published')
      .map((a) => ({
        key: `a:${a.id}`,
        kind: 'article',
        kindLabel: 'مقاله',
        title: a.shortTitle || a.title,
        subtitle: `${a.category} · ${a.readTime}`,
        image: a.image,
        href: getArticleUrl(a),
      }));
    const trailers: SearchHit[] = data.trailers.map((t) => ({
      key: `t:${t.id}`,
      kind: 'trailer',
      kindLabel: 'تریلر',
      title: t.title,
      subtitle: `${t.duration} · ${t.tag}`,
      image: t.image,
      href: getTrailerUrl(t),
    }));
    const picks: SearchHit[] = data.editorialPicks.map((p) => ({
      key: `p:${p.id}`,
      kind: 'pick',
      kindLabel: 'انتخاب سردبیر',
      title: p.title,
      subtitle: `${p.category} · ${p.author}`,
      image: p.image,
      href: getPickUrl(p),
    }));
    return [...games, ...articles, ...trailers, ...picks];
  }, [data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allHits.slice(0, 8);
    return allHits
      .filter(
        (h) =>
          h.title.toLowerCase().includes(q) ||
          h.subtitle.toLowerCase().includes(q) ||
          h.kindLabel.includes(q),
      )
      .slice(0, 12);
  }, [allHits, query]);

  const jumpTo = (href: string) => {
    playUiSound('click');
    onClose();
    navigateTo(href);
  };

  const handleRandom = () => {
    if (allHits.length === 0) return;
    const pick = allHits[Math.floor(Math.random() * allHits.length)];
    playUiSound('chime');
    onClose();
    navigateTo(pick.href);
  };

  const iconFor = (kind: SearchHit['kind']) => {
    if (kind === 'game') return <Gamepad2 className="w-3.5 h-3.5" />;
    if (kind === 'trailer') return <Film className="w-3.5 h-3.5" />;
    if (kind === 'pick') return <Sparkles className="w-3.5 h-3.5" />;
    return <Newspaper className="w-3.5 h-3.5" />;
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="quick-search-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-dark-scrim/70 backdrop-blur-md flex items-start justify-center pt-14 sm:pt-20 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="جستجوی سریع"
        >
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden flex flex-col max-h-[80dvh]"
          >
            <div className="p-3.5 sm:p-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-3">
              <Search className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جستجو در بازی‌ها، مقالات، تریلرها و نقدها..."
                className="flex-1 min-w-0 bg-transparent text-body-lg focus:outline-none text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="پاک کردن جستجو"
                  className="w-8 h-8 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] cursor-pointer hover:border-light-primary dark:hover:border-dark-primary"
              >
                بستن
              </button>
            </div>

            <div className="p-2.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low dark:bg-dark-surface/60 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: 'مقایسه بازی‌ها', href: '/compare' },
                  { label: 'تقویم انتشار', href: '/calendar' },
                  { label: 'ذخیره‌شده‌ها', href: '/saved' },
                ].map((link) => (
                  <button
                    key={link.href}
                    type="button"
                    onClick={() => jumpTo(link.href)}
                    className="px-3 py-1 rounded-lg bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] hover:border-light-primary dark:hover:border-dark-primary cursor-pointer"
                  >
                    {link.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleRandom}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-label text-[12px] cursor-pointer hover:bg-light-primary/20"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>پیشنهاد تصادفی</span>
              </button>
            </div>

            <div className="overflow-y-auto p-2 flex flex-col gap-1">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-body-md">
                  موردی با این عبارت پیدا نشد.
                </div>
              ) : (
                filtered.map((hit) => (
                  <button
                    key={hit.key}
                    type="button"
                    onClick={() => jumpTo(hit.href)}
                    className="w-full p-2.5 rounded-xl hover:bg-light-surface-container dark:hover:bg-dark-surface flex items-center gap-3 text-right transition-colors cursor-pointer group"
                  >
                    <div className="w-16 h-11 rounded-lg overflow-hidden shrink-0 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                      <ResilientImage
                        src={hit.image}
                        alt={hit.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 font-label text-[11px] text-light-primary dark:text-dark-primary">
                        {iconFor(hit.kind)}
                        <span>{hit.kindLabel}</span>
                        {hit.badge && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums font-bold">امتیاز {hit.badge}</span>
                          </>
                        )}
                      </div>
                      <span className="block font-title text-title-md truncate group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                        {hit.title}
                      </span>
                      <span className="block font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {hit.subtitle}
                      </span>
                    </div>
                    <ArrowLeft className="w-4 h-4 text-light-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
