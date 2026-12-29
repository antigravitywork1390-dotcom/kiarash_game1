import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  Link2,
  Palette,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
} from 'lucide-react';
import {
  INITIAL_APP_STATE,
  type AppDataState,
  type Article,
  type DefaultThemePreference,
  type EditorialPick,
  type GameItem,
  type MascotHeroSettings,
  type MediaItem,
  type SiteChromeSettings,
  type SiteLinkItem,
  type ThemeSeoSettings,
  type TrailerItem,
} from '../data/initialData';
import {
  PERSIAN_FONTS,
  applyPersianFontToDocument,
  resolvePersianFont,
} from '../lib/fonts';
import {
  getAbsoluteUrl,
  getArticleUrl,
  getGameUrl,
  getPickUrl,
  getTrailerUrl,
  makeSlug,
  navigateTo,
  sanitizeSiteHref,
} from '../lib/routing';
import { SiteCustomizerTab } from './SiteCustomizerTab';
import { MediaLibraryTab } from './MediaLibraryTab';
import { MascotStage, type MascotMotionMode } from './MascotStage';

export type KiarashEditorSection =
  | 'appearance'
  | 'links'
  | 'fonts'
  | 'media'
  | 'mascot'
  | 'theme';

interface KiarashEditorTabProps {
  data: AppDataState;
  initialSection?: KiarashEditorSection;
  onUpdateSiteChrome: (next: SiteChromeSettings) => void;
  onUpdateMascotHero: (next: MascotHeroSettings) => void;
  onUpdateThemeSeo: (next: ThemeSeoSettings) => void;
  onUpdateArticle: (id: string, patch: Partial<Article>) => void;
  onUpdateGame: (id: string, patch: Partial<GameItem>) => void;
  onUpdateTrailer: (id: string, patch: Partial<TrailerItem>) => void;
  onUpdatePick: (id: string, patch: Partial<EditorialPick>) => void;
  onAddMedia: (item: MediaItem) => void;
  onDeleteMedia: (id: string) => void;
  onResetDefaults: () => void;
  onBackToSite: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'err') => void;
}

const SECTIONS: { id: KiarashEditorSection; label: string; icon: typeof Type }[] = [
  { id: 'appearance', label: 'ظاهر و متن‌ها', icon: SlidersHorizontal },
  { id: 'links', label: 'لینک‌ها و نامک‌ها', icon: Link2 },
  { id: 'fonts', label: 'فونت سایت', icon: Type },
  { id: 'media', label: 'رسانه و ویدیو', icon: FolderOpen },
  { id: 'mascot', label: 'کاراکتر و هیرو', icon: Sparkles },
  { id: 'theme', label: 'تم و معرفی سایت', icon: Palette },
];

type LinkListKey = 'navLinks' | 'footerLinks' | 'quickLinks';

export function KiarashEditorTab({
  data,
  initialSection = 'appearance',
  onUpdateSiteChrome,
  onUpdateMascotHero,
  onUpdateThemeSeo,
  onUpdateArticle,
  onUpdateGame,
  onUpdateTrailer,
  onUpdatePick,
  onAddMedia,
  onDeleteMedia,
  onResetDefaults,
  onBackToSite,
  onNotify,
}: KiarashEditorTabProps) {
  const [section, setSection] = useState<KiarashEditorSection>(initialSection);

  // Sync section when user jumps in from overview cards
  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const currentChrome = data.siteChrome || INITIAL_APP_STATE.siteChrome;

  // Links draft state
  const [linksDraft, setLinksDraft] = useState<{
    heroPrimaryHref: string;
    heroSecondaryHref: string;
    navLinks: SiteLinkItem[];
    footerLinks: SiteLinkItem[];
    quickLinks: SiteLinkItem[];
  }>({
    heroPrimaryHref: currentChrome.heroPrimaryHref || '/games',
    heroSecondaryHref: currentChrome.heroSecondaryHref || '/trailers',
    navLinks: currentChrome.navLinks || INITIAL_APP_STATE.siteChrome.navLinks,
    footerLinks: currentChrome.footerLinks || INITIAL_APP_STATE.siteChrome.footerLinks,
    quickLinks: currentChrome.quickLinks || INITIAL_APP_STATE.siteChrome.quickLinks,
  });

  useEffect(() => {
    setLinksDraft({
      heroPrimaryHref: currentChrome.heroPrimaryHref || '/games',
      heroSecondaryHref: currentChrome.heroSecondaryHref || '/trailers',
      navLinks: currentChrome.navLinks || INITIAL_APP_STATE.siteChrome.navLinks,
      footerLinks: currentChrome.footerLinks || INITIAL_APP_STATE.siteChrome.footerLinks,
      quickLinks: currentChrome.quickLinks || INITIAL_APP_STATE.siteChrome.quickLinks,
    });
  }, [currentChrome]);

  // Item permalink drafts
  const [articleSlugs, setArticleSlugs] = useState<Record<string, string>>({});
  const [gameSlugs, setGameSlugs] = useState<Record<string, string>>({});
  const [trailerSlugs, setTrailerSlugs] = useState<Record<string, string>>({});
  const [pickSlugs, setPickSlugs] = useState<Record<string, string>>({});
  const [slugGroup, setSlugGroup] = useState<'articles' | 'games' | 'trailers' | 'picks'>('articles');

  // Mascot & hero draft
  const [mascotDraft, setMascotDraft] = useState<MascotHeroSettings>(data.mascotHero);
  const [previewMode, setPreviewMode] = useState<MascotMotionMode>('float');
  useEffect(() => {
    setMascotDraft(data.mascotHero);
  }, [data.mascotHero]);

  // Theme & site info draft
  const [seoDraft, setSeoDraft] = useState<ThemeSeoSettings>(data.themeSeo);
  useEffect(() => {
    setSeoDraft(data.themeSeo);
  }, [data.themeSeo]);

  const activeFont = resolvePersianFont(data.themeSeo.fontFamily);

  const inputCls =
    'px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary';

  const handleLinkChange = (
    listKey: LinkListKey,
    idx: number,
    field: 'label' | 'href',
    val: string,
  ) => {
    setLinksDraft((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  const handleAddLink = (listKey: LinkListKey) => {
    setLinksDraft((prev) => ({
      ...prev,
      [listKey]: [
        ...prev[listKey],
        { id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, label: 'لینک جدید', href: '/' },
      ],
    }));
  };

  const handleRemoveLink = (listKey: LinkListKey, idx: number) => {
    setLinksDraft((prev) => ({
      ...prev,
      [listKey]: prev[listKey].filter((_, i) => i !== idx),
    }));
  };

  const handleMoveLink = (listKey: LinkListKey, idx: number, dir: -1 | 1) => {
    setLinksDraft((prev) => {
      const next = [...prev[listKey]];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, [listKey]: next };
    });
  };

  const handleSaveLinks = () => {
    onUpdateSiteChrome({
      ...currentChrome,
      heroPrimaryHref: sanitizeSiteHref(linksDraft.heroPrimaryHref),
      heroSecondaryHref: sanitizeSiteHref(linksDraft.heroSecondaryHref),
      navLinks: linksDraft.navLinks
        .filter((l) => l.label.trim())
        .map((l) => ({ ...l, label: l.label.trim(), href: sanitizeSiteHref(l.href) })),
      footerLinks: linksDraft.footerLinks
        .filter((l) => l.label.trim())
        .map((l) => ({ ...l, label: l.label.trim(), href: sanitizeSiteHref(l.href) })),
      quickLinks: linksDraft.quickLinks
        .filter((l) => l.label.trim())
        .map((l) => ({ ...l, label: l.label.trim(), href: sanitizeSiteHref(l.href) })),
    });
    onNotify('تمامی لینک‌ها، منوی بالا، فوتر و دکمه‌های صفحه اول ذخیره و روی سایت اعمال شد.');
  };

  const handleCopyFullUrl = async (path: string) => {
    try {
      await navigator.clipboard.writeText(getAbsoluteUrl(path));
      onNotify('نشانی کامل برگه کپی شد.');
    } catch {
      onNotify('کپی نشانی انجام نشد.', 'err');
    }
  };

  const handleSelectFont = (fontId: string) => {
    const chosen = applyPersianFontToDocument(fontId);
    const nextSeo: ThemeSeoSettings = { ...seoDraft, fontFamily: chosen.id };
    setSeoDraft(nextSeo);
    onUpdateThemeSeo(nextSeo);
    onNotify(`فونت تمام بخش‌های فارسی سایت به «${chosen.label}» تغییر کرد.`);
  };

  const renderLinkEditorCard = (title: string, desc: string, listKey: LinkListKey) => {
    const items = linksDraft[listKey];
    return (
      <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-headline text-title-md text-light-primary dark:text-dark-primary">
              {title}
            </h3>
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              {desc}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleAddLink(listKey)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-label text-label-sm cursor-pointer hover:bg-light-primary/20"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن لینک</span>
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <input
                type="text"
                value={item.label}
                onChange={(e) => handleLinkChange(listKey, idx, 'label', e.target.value)}
                placeholder="نام نمایشی لینک"
                className="md:col-span-4 px-3 py-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              />
              <input
                type="text"
                dir="ltr"
                value={item.href}
                onChange={(e) => handleLinkChange(listKey, idx, 'href', e.target.value)}
                placeholder="/articles یا https://..."
                className="md:col-span-5 px-3 py-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm text-left"
              />
              <div className="md:col-span-3 flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => handleMoveLink(listKey, idx, -1)}
                  disabled={idx === 0}
                  aria-label="جابه‌جایی به بالا"
                  className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant disabled:opacity-35 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveLink(listKey, idx, 1)}
                  disabled={idx === items.length - 1}
                  aria-label="جابه‌جایی به پایین"
                  className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant disabled:opacity-35 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const safe = sanitizeSiteHref(item.href);
                    if (safe.startsWith('/')) navigateTo(safe);
                  }}
                  aria-label="باز کردن لینک"
                  title="باز کردن در سایت"
                  className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveLink(listKey, idx)}
                  aria-label="حذف لینک"
                  className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:text-light-error dark:hover:text-dark-error cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <motion.section
      key="tab-kiarash-editor"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-gutter-lg"
    >
      {/* Unified Header Banner */}
      <div className="p-5 sm:p-gutter-lg rounded-2xl bg-gradient-to-l from-light-primary/10 via-light-surface-container-low to-light-surface-container-low dark:from-dark-primary/15 dark:via-dark-surface-container-low dark:to-dark-surface-container-low border border-light-primary/25 dark:border-dark-primary/25 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-headline-md flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </span>
              <span>ویرایشگر کیارش</span>
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              همه تنظیمات ظاهر، متن‌ها، لینک‌ها، نامک‌های اختصاصی، فونت فارسی، رسانه و کاراکتر سه‌بعدی در یک جای منظم.
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm">
            فونت فعال: <strong className="text-light-primary dark:text-dark-primary">{activeFont.label}</strong>
          </span>
        </div>

        {/* Sub-section Tabs */}
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="بخش‌های ویرایشگر کیارش">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const active = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSection(s.id)}
                className={`relative inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-label text-label-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                    : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary/60 dark:hover:border-dark-primary/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* 1. APPEARANCE & TEXTS */}
        {section === 'appearance' && (
          <SiteCustomizerTab
            key="ke-appearance"
            siteChrome={currentChrome}
            onSave={onUpdateSiteChrome}
            onNotify={(msg) => onNotify(msg)}
          />
        )}

        {/* 2. LINKS & PERMALINKS */}
        {section === 'links' && (
          <motion.div
            key="ke-links"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-gutter-lg"
          >
            {/* Hero CTA Links + Save bar */}
            <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-headline text-title-lg flex items-center gap-2">
                    <Link2 className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                    <span>مدیریت کامل لینک‌های سایت</span>
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    لینک داخلی (مانند <span dir="ltr">/articles</span> یا <span dir="ltr">/games</span>) یا لینک کامل اینترنتی وارد کنید و ترتیب نمایش را تغییر دهید.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveLinks}
                  className="btn-sheen inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره همه لینک‌ها</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <label className="flex flex-col gap-1 font-label text-label-sm">
                  <span>مقصد دکمه اصلی بخش اول ({currentChrome.heroPrimaryCta})</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={linksDraft.heroPrimaryHref}
                    onChange={(e) => setLinksDraft((d) => ({ ...d, heroPrimaryHref: e.target.value }))}
                    placeholder="/games"
                    className={`${inputCls} text-left`}
                  />
                </label>
                <label className="flex flex-col gap-1 font-label text-label-sm">
                  <span>مقصد دکمه دوم بخش اول ({currentChrome.heroSecondaryCta})</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={linksDraft.heroSecondaryHref}
                    onChange={(e) => setLinksDraft((d) => ({ ...d, heroSecondaryHref: e.target.value }))}
                    placeholder="/trailers"
                    className={`${inputCls} text-left`}
                  />
                </label>
              </div>
            </div>

            {renderLinkEditorCard(
              'لینک‌های منوی بالای سایت',
              'همین آیتم‌ها در هدر دسکتاپ و منوی موبایل نمایش داده می‌شوند.',
              'navLinks',
            )}

            {renderLinkEditorCard(
              'لینک‌های ستون برگه‌های سایت (فوتر)',
              'فهرست لینک‌های بخش «برگه‌های سایت» در پایین صفحه.',
              'footerLinks',
            )}

            {renderLinkEditorCard(
              'لینک‌های دسترسی سریع (فوتر)',
              'فهرست لینک‌های ستون «دسترسی سریع» در پایین صفحه.',
              'quickLinks',
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveLinks}
                className="btn-sheen inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer shadow-md"
              >
                <Save className="w-4 h-4" />
                <span>ذخیره و اعمال لینک‌های منو و فوتر</span>
              </button>
            </div>

            {/* Per-item Permalink / Slug Manager */}
            <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
              <div>
                <h3 className="font-headline text-title-lg">لینک و نامک اختصاصی تک‌تک مطالب و برگه‌ها</h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  نامک هر مقاله، بازی، تریلر یا انتخاب سردبیر را مستقیم همین‌جا تغییر دهید و ذخیره کنید.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: 'articles', label: `مقالات (${data.articles.length})` },
                    { key: 'games', label: `بازی‌ها (${data.games.length})` },
                    { key: 'trailers', label: `تریلرها (${data.trailers.length})` },
                    { key: 'picks', label: `انتخاب سردبیر (${data.editorialPicks.length})` },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => setSlugGroup(g.key)}
                    className={`px-3.5 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                      slugGroup === g.key
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2">
                {slugGroup === 'articles' &&
                  data.articles.map((art) => {
                    const currentVal = articleSlugs[art.id] ?? (art.slug || makeSlug(art.title, art.id));
                    const url = getArticleUrl(art);
                    return (
                      <div
                        key={art.id}
                        className="p-3 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-2 items-center"
                      >
                        <span className="lg:col-span-4 font-title text-body-md truncate">{art.shortTitle || art.title}</span>
                        <div className="lg:col-span-5 flex items-center gap-1" dir="ltr">
                          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">/articles/</span>
                          <input
                            type="text"
                            value={currentVal}
                            onChange={(e) => setArticleSlugs((prev) => ({ ...prev, [art.id]: e.target.value }))}
                            className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm text-left"
                          />
                        </div>
                        <div className="lg:col-span-3 flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const nextSlug = makeSlug(currentVal, art.id);
                              onUpdateArticle(art.id, { slug: nextSlug });
                              setArticleSlugs((prev) => ({ ...prev, [art.id]: nextSlug }));
                              onNotify('لینک اختصاصی مقاله ذخیره شد.');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] cursor-pointer"
                          >
                            ذخیره
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyFullUrl(url)}
                            aria-label="کپی لینک"
                            className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTo(url)}
                            aria-label="مشاهده برگه"
                            className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                {slugGroup === 'games' &&
                  data.games.map((game) => {
                    const currentVal = gameSlugs[game.id] ?? (game.slug || makeSlug(game.englishTitle || game.title, game.id));
                    const url = getGameUrl(game);
                    return (
                      <div
                        key={game.id}
                        className="p-3 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-2 items-center"
                      >
                        <span className="lg:col-span-4 font-title text-body-md truncate">{game.shortTitle || game.title}</span>
                        <div className="lg:col-span-5 flex items-center gap-1" dir="ltr">
                          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">/games/</span>
                          <input
                            type="text"
                            value={currentVal}
                            onChange={(e) => setGameSlugs((prev) => ({ ...prev, [game.id]: e.target.value }))}
                            className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm text-left"
                          />
                        </div>
                        <div className="lg:col-span-3 flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const nextSlug = makeSlug(currentVal, game.id);
                              onUpdateGame(game.id, { slug: nextSlug });
                              setGameSlugs((prev) => ({ ...prev, [game.id]: nextSlug }));
                              onNotify('لینک اختصاصی بازی ذخیره شد.');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] cursor-pointer"
                          >
                            ذخیره
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyFullUrl(url)}
                            aria-label="کپی لینک"
                            className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTo(url)}
                            aria-label="مشاهده برگه"
                            className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                {slugGroup === 'trailers' &&
                  data.trailers.map((tr) => {
                    const currentVal = trailerSlugs[tr.id] ?? (tr.slug || makeSlug(tr.title, tr.id));
                    const url = getTrailerUrl(tr);
                    return (
                      <div
                        key={tr.id}
                        className="p-3 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-2 items-center"
                      >
                        <span className="lg:col-span-4 font-title text-body-md truncate">{tr.title}</span>
                        <div className="lg:col-span-5 flex items-center gap-1" dir="ltr">
                          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">/trailers/</span>
                          <input
                            type="text"
                            value={currentVal}
                            onChange={(e) => setTrailerSlugs((prev) => ({ ...prev, [tr.id]: e.target.value }))}
                            className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm text-left"
                          />
                        </div>
                        <div className="lg:col-span-3 flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const nextSlug = makeSlug(currentVal, tr.id);
                              onUpdateTrailer(tr.id, { slug: nextSlug });
                              setTrailerSlugs((prev) => ({ ...prev, [tr.id]: nextSlug }));
                              onNotify('لینک اختصاصی تریلر ذخیره شد.');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] cursor-pointer"
                          >
                            ذخیره
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyFullUrl(url)}
                            aria-label="کپی لینک"
                            className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTo(url)}
                            aria-label="مشاهده برگه"
                            className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                {slugGroup === 'picks' &&
                  data.editorialPicks.map((pk) => {
                    const currentVal = pickSlugs[pk.id] ?? (pk.slug || makeSlug(pk.title, pk.id));
                    const url = getPickUrl(pk);
                    return (
                      <div
                        key={pk.id}
                        className="p-3 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-2 items-center"
                      >
                        <span className="lg:col-span-4 font-title text-body-md truncate">{pk.title}</span>
                        <div className="lg:col-span-5 flex items-center gap-1" dir="ltr">
                          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">/editors-choice/</span>
                          <input
                            type="text"
                            value={currentVal}
                            onChange={(e) => setPickSlugs((prev) => ({ ...prev, [pk.id]: e.target.value }))}
                            className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm text-left"
                          />
                        </div>
                        <div className="lg:col-span-3 flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const nextSlug = makeSlug(currentVal, pk.id);
                              onUpdatePick(pk.id, { slug: nextSlug });
                              setPickSlugs((prev) => ({ ...prev, [pk.id]: nextSlug }));
                              onNotify('لینک اختصاصی برگه انتخاب سردبیر ذخیره شد.');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] cursor-pointer"
                          >
                            ذخیره
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyFullUrl(url)}
                            aria-label="کپی لینک"
                            className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTo(url)}
                            aria-label="مشاهده برگه"
                            className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </motion.div>
        )}

        {/* 3. GLOBAL PERSIAN FONT SWITCHER */}
        {section === 'fonts' && (
          <motion.div
            key="ke-fonts"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-gutter-lg"
          >
            <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-headline text-title-lg flex items-center gap-2">
                  <Type className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                  <span>انتخاب فونت سراسری فارسی</span>
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  با کلیک روی هر کارت، فونت تمام تیترها، منوها، مقالات، دکمه‌ها و پنل بلافاصله تغییر می‌کند و ذخیره می‌شود.
                </p>
              </div>
              <button
                type="button"
                onClick={onBackToSite}
                className="px-4 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-label text-label-sm hover:border-light-primary dark:hover:border-dark-primary cursor-pointer"
              >
                مشاهده نتیجه در صفحه اصلی
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {PERSIAN_FONTS.map((font) => {
                const isSelected = activeFont.id === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    data-font-preview={font.id}
                    onClick={() => handleSelectFont(font.id)}
                    className={`text-right p-5 rounded-2xl border-2 transition-all flex flex-col gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/12 shadow-md'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary/60 dark:hover:border-dark-primary/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-title-lg font-bold block">{font.label}</span>
                        <span className="text-[12px] text-light-primary dark:text-dark-primary">
                          {font.styleTag}
                        </span>
                      </div>
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-transparent'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant/80 dark:border-dark-outline-variant/80 flex flex-col gap-1.5">
                      <span className="text-title-md font-bold leading-snug">{font.sampleHeading}</span>
                      <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                        {font.sampleBody}
                      </span>
                    </div>

                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {font.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* 4. MEDIA & VIDEO */}
        {section === 'media' && (
          <MediaLibraryTab
            key="ke-media"
            mediaItems={data.mediaItems || []}
            onAddMedia={onAddMedia}
            onDeleteMedia={onDeleteMedia}
            onNotify={onNotify}
          />
        )}

        {/* 5. MASCOT & HERO */}
        {section === 'mascot' && (
          <motion.div
            key="ke-mascot"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl"
          >
            <div className="lg:col-span-7 p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
              <h3 className="font-headline text-title-lg">تنظیمات کاراکتر سه‌بعدی و بخش آغازین</h3>
              <label className="flex items-center justify-between p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <span className="font-body text-body-md">حرکت شناور مداوم کاراکتر</span>
                <input
                  type="checkbox"
                  checked={mascotDraft.floatingIdle}
                  onChange={(e) => setMascotDraft((d) => ({ ...d, floatingIdle: e.target.checked }))}
                  className="w-4 h-4 rounded accent-light-primary dark:accent-dark-primary cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <span className="font-body text-body-md">واکنش سه‌بعدی به حرکت نشانگر</span>
                <input
                  type="checkbox"
                  checked={mascotDraft.mouseParallax}
                  onChange={(e) => setMascotDraft((d) => ({ ...d, mouseParallax: e.target.checked }))}
                  className="w-4 h-4 rounded accent-light-primary dark:accent-dark-primary cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <span className="font-body text-body-md">تغییر نورپردازی کاراکتر با تغییر تم</span>
                <input
                  type="checkbox"
                  checked={mascotDraft.themeLighting}
                  onChange={(e) => setMascotDraft((d) => ({ ...d, themeLighting: e.target.checked }))}
                  className="w-4 h-4 rounded accent-light-primary dark:accent-dark-primary cursor-pointer"
                />
              </label>

              <div className="flex flex-col gap-gutter-xs">
                <label className="font-label text-label-sm">پیش‌نمایش حالت حرکت</label>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { key: 'float', label: 'شناور آرام' },
                      { key: 'energy', label: 'پالس انرژی' },
                      { key: 'orbit', label: 'چرخشی سه‌بعدی' },
                      { key: 'bounce', label: 'جهش تعاملی' },
                    ] as { key: MascotMotionMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setPreviewMode(m.key)}
                      className={`px-3 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                        previewMode === m.key
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex flex-col gap-1 font-label text-label-sm">
                <span>تیتر اصلی صفحه اول</span>
                <input
                  type="text"
                  value={mascotDraft.heroHeadline}
                  onChange={(e) => setMascotDraft((d) => ({ ...d, heroHeadline: e.target.value }))}
                  className={inputCls}
                />
              </label>
              <label className="flex flex-col gap-1 font-label text-label-sm">
                <span>توضیح زیرتیتر</span>
                <textarea
                  rows={2}
                  value={mascotDraft.heroDescription}
                  onChange={(e) => setMascotDraft((d) => ({ ...d, heroDescription: e.target.value }))}
                  className={inputCls}
                />
              </label>
              <label className="flex flex-col gap-1 font-label text-label-sm">
                <span>متن خبر ویژه در بالای صفحه</span>
                <input
                  type="text"
                  value={mascotDraft.breakingNews}
                  onChange={(e) => setMascotDraft((d) => ({ ...d, breakingNews: e.target.value }))}
                  className={inputCls}
                />
              </label>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateMascotHero(mascotDraft);
                    onNotify('تنظیمات کاراکتر سه‌بعدی و بخش آغازین ذخیره شد.');
                  }}
                  className="btn-sheen px-gutter-lg py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                >
                  ذخیره تغییرات
                </button>
                <button
                  type="button"
                  onClick={onBackToSite}
                  className="px-gutter-md py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm cursor-pointer"
                >
                  مشاهده در صفحه اصلی
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center justify-center gap-gutter-md overflow-hidden">
              <MascotStage
                floatingIdle={mascotDraft.floatingIdle}
                mouseParallax={mascotDraft.mouseParallax}
                themeLighting={mascotDraft.themeLighting}
                auraTone={mascotDraft.auraTone}
                motionMode={previewMode}
                size="preview"
              />
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                پیش‌نمایش زنده کاراکتر (روی آن کلیک کنید)
              </span>
            </div>
          </motion.div>
        )}

        {/* 6. THEME & SITE INTRO */}
        {section === 'theme' && (
          <motion.div
            key="ke-theme"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-lg"
          >
            <h3 className="font-headline text-title-lg">تنظیمات تم دوگانه و معرفی سایت در جستجوگرها</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1 font-label text-label-sm">
                <span>تم پیش‌فرض برای بازدیدکننده جدید</span>
                <select
                  value={seoDraft.defaultTheme}
                  onChange={(e) =>
                    setSeoDraft((d) => ({
                      ...d,
                      defaultTheme: e.target.value as DefaultThemePreference,
                    }))
                  }
                  className={inputCls}
                >
                  <option value="os">هماهنگ با تنظیم دستگاه کاربر</option>
                  <option value="dark">حالت شب سینمایی</option>
                  <option value="light">حالت روز روشن</option>
                </select>
              </label>

              <div className="flex flex-col gap-1 font-label text-label-sm">
                <span>فونت اصلی فارسی</span>
                <div className="flex gap-2">
                  <select
                    value={activeFont.id}
                    onChange={(e) => handleSelectFont(e.target.value)}
                    className={`flex-1 min-w-0 ${inputCls}`}
                  >
                    {PERSIAN_FONTS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label} — {f.styleTag}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setSection('fonts')}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface hover:border-light-primary dark:hover:border-dark-primary cursor-pointer shrink-0"
                  >
                    پیش‌نمایش
                  </button>
                </div>
              </div>

              <label className="flex flex-col gap-1 font-label text-label-sm md:col-span-2">
                <span>عنوان صفحه اصلی در مرورگر و جستجو</span>
                <input
                  type="text"
                  value={seoDraft.seoTitle}
                  onChange={(e) => setSeoDraft((d) => ({ ...d, seoTitle: e.target.value }))}
                  className={inputCls}
                />
              </label>
              <label className="flex flex-col gap-1 font-label text-label-sm md:col-span-2">
                <span>توضیح کوتاه سایت در نتایج جستجو</span>
                <textarea
                  rows={3}
                  value={seoDraft.seoDescription}
                  onChange={(e) => setSeoDraft((d) => ({ ...d, seoDescription: e.target.value }))}
                  className={inputCls}
                />
              </label>
            </div>

            <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                اعضای خبرنامه:{' '}
                <span className="text-light-primary dark:text-dark-primary tabular-nums">
                  {data.subscribers.length.toLocaleString('fa-IR')}
                </span>{' '}
                نفر
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => {
                    onResetDefaults();
                    onNotify('تنظیمات و مطالب به حالت اولیه بازگردانی شد.');
                  }}
                  className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm cursor-pointer hover:border-light-error dark:hover:border-dark-error"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>بازنشانی پیش‌فرض‌ها</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateThemeSeo(seoDraft);
                    onNotify('تنظیمات تم و معرفی سایت ذخیره شد.');
                  }}
                  className="btn-sheen px-gutter-lg py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                >
                  ذخیره تنظیمات
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
