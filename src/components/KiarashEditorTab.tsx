import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Type,
} from 'lucide-react';
import {
  IMAGES,
  IMAGE_OPTIONS,
  INITIAL_APP_STATE,
  type AppDataState,
  type Article,
  type DefaultThemePreference,
  type EditorialPick,
  type GameItem,
  type MascotHeroSettings,
  type MediaItem,
  type ReviewSpotlight,
  type SiteChromeSettings,
  type SiteLinkItem,
  type ThemeSeoSettings,
  type TrailerItem,
  type UpcomingShowcase,
} from '../data/initialData';
import {
  DEFAULT_CALENDAR_RELEASES,
  DEFAULT_ENGAGEMENT_SETTINGS,
  DEFAULT_WEEKLY_POLL,
  type CalendarRelease,
  type EngagementSettings,
  type WeeklyPollSettings,
} from '../lib/engagement';
import {
  PERSIAN_FONTS,
  applyPersianFontToDocument,
  resolvePersianFont,
} from '../lib/fonts';
import {
  COLOR_THEMES,
  resolveColorTheme,
  type ColorThemeId,
} from '../lib/themes';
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
import { MediaPickerModal } from './MediaPickerModal';
import { ResilientImage } from './ResilientImage';
import { MascotStage, type MascotMotionMode } from './MascotStage';

export type KiarashEditorSection =
  | 'appearance'
  | 'cards'
  | 'links'
  | 'fonts'
  | 'media'
  | 'mascot'
  | 'community'
  | 'theme';

interface KiarashEditorTabProps {
  data: AppDataState;
  colorThemeId: ColorThemeId;
  isDark: boolean;
  onSelectColorTheme: (id: ColorThemeId, mode?: 'dark' | 'light') => void;
  onToggleTheme: () => void;
  initialSection?: KiarashEditorSection;
  onUpdateSiteChrome: (next: SiteChromeSettings) => void;
  onUpdateMascotHero: (next: MascotHeroSettings) => void;
  onUpdateThemeSeo: (next: ThemeSeoSettings) => void;
  onUpdateUpcomingShowcase: (next: UpcomingShowcase) => void;
  onUpdateReviewSpotlight: (next: ReviewSpotlight) => void;
  onUpdateWeeklyPoll: (next: WeeklyPollSettings) => void;
  onUpdateReleaseCalendar: (next: CalendarRelease[]) => void;
  onUpdateEngagementSettings: (next: EngagementSettings) => void;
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
  { id: 'cards', label: 'تصاویر و کارت‌ها', icon: ImageIcon },
  { id: 'links', label: 'لینک‌ها و نامک‌ها', icon: Link2 },
  { id: 'fonts', label: 'فونت سایت', icon: Type },
  { id: 'media', label: 'رسانه و ویدیو', icon: FolderOpen },
  { id: 'mascot', label: 'کاراکتر و هیرو', icon: Sparkles },
  { id: 'community', label: 'نظرسنجی و تقویم', icon: BarChart3 },
  { id: 'theme', label: 'تم و معرفی سایت', icon: Palette },
];

type LinkListKey = 'navLinks' | 'footerLinks' | 'quickLinks';

export function KiarashEditorTab({
  data,
  colorThemeId,
  isDark,
  onSelectColorTheme,
  onToggleTheme,
  initialSection = 'appearance',
  onUpdateSiteChrome,
  onUpdateMascotHero,
  onUpdateThemeSeo,
  onUpdateUpcomingShowcase,
  onUpdateReviewSpotlight,
  onUpdateWeeklyPoll,
  onUpdateReleaseCalendar,
  onUpdateEngagementSettings,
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

  // Card image picker modal state
  const [cardPicker, setCardPicker] = useState<{
    open: boolean;
    onPick: (url: string) => void;
  }>({ open: false, onPick: () => {} });
  const [cardsGroup, setCardsGroup] = useState<'banners' | 'articles' | 'games' | 'trailers' | 'picks'>('banners');

  // Weekly poll draft
  const [pollDraft, setPollDraft] = useState<WeeklyPollSettings>(
    data.weeklyPoll || DEFAULT_WEEKLY_POLL,
  );
  useEffect(() => {
    setPollDraft(data.weeklyPoll || DEFAULT_WEEKLY_POLL);
  }, [data.weeklyPoll]);

  // Release calendar draft
  const [calendarDraft, setCalendarDraft] = useState<CalendarRelease[]>(
    data.releaseCalendar || DEFAULT_CALENDAR_RELEASES,
  );
  useEffect(() => {
    setCalendarDraft(data.releaseCalendar || DEFAULT_CALENDAR_RELEASES);
  }, [data.releaseCalendar]);

  const engagementSettings = data.engagementSettings || DEFAULT_ENGAGEMENT_SETTINGS;
  const activeFont = resolvePersianFont(data.themeSeo.fontFamily);
  const activeColorTheme = resolveColorTheme(colorThemeId);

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

        {/* 1B. ALL CARD & BANNER IMAGES EDITOR */}
        {section === 'cards' && (
          <motion.div
            key="ke-cards"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-gutter-lg"
          >
            <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
              <div>
                <h3 className="font-headline text-title-lg flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                  <span>ویرایش تصویر تمامی کارت‌ها و بنرهای سایت</span>
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  تصویر پس‌زمینه هیرو، نقد ویژه، بازی آینده و تک‌تک کارت‌های مقالات، بازی‌ها، تریلرها و انتخاب سردبیر را مستقیم همین‌جا آپلود یا جایگزین کنید.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: 'banners', label: 'بنرهای اصلی (۳)' },
                    { key: 'articles', label: `کارت‌های مقالات (${data.articles.length})` },
                    { key: 'games', label: `کارت‌های بازی‌ها (${data.games.length})` },
                    { key: 'trailers', label: `کارت‌های تریلرها (${data.trailers.length})` },
                    { key: 'picks', label: `انتخاب سردبیر (${data.editorialPicks.length})` },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => setCardsGroup(g.key)}
                    className={`px-3.5 py-1.5 rounded-xl font-label text-label-sm cursor-pointer ${
                      cardsGroup === g.key
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {cardsGroup === 'banners' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                {[
                  {
                    label: 'پس‌زمینه صفحه آغازین (هیرو)',
                    value: currentChrome.heroBgImage || IMAGES.heroBg,
                    defaultUrl: IMAGES.heroBg,
                    onChange: (url: string) => {
                      onUpdateSiteChrome({ ...currentChrome, heroBgImage: url });
                      onNotify('تصویر پس‌زمینه صفحه آغازین به‌روز شد.');
                    },
                  },
                  {
                    label: 'بنر بازی آینده (زمان‌شمار)',
                    value: data.upcomingShowcase.image,
                    defaultUrl: INITIAL_APP_STATE.upcomingShowcase.image,
                    onChange: (url: string) => {
                      onUpdateUpcomingShowcase({ ...data.upcomingShowcase, image: url });
                      onNotify('تصویر بنر بازی آینده به‌روز شد.');
                    },
                  },
                  {
                    label: 'تصویر نقد و بررسی ویژه',
                    value: data.reviewSpotlight.image,
                    defaultUrl: INITIAL_APP_STATE.reviewSpotlight.image,
                    onChange: (url: string) => {
                      onUpdateReviewSpotlight({ ...data.reviewSpotlight, image: url });
                      onNotify('تصویر نقد و بررسی ویژه به‌روز شد.');
                    },
                  },
                ].map((banner) => (
                  <div
                    key={banner.label}
                    className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-black/10">
                      <ResilientImage src={banner.value} alt={banner.label} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-3.5 flex flex-col gap-2">
                      <span className="font-title text-title-md">{banner.label}</span>
                      <select
                        value={IMAGE_OPTIONS.some((o) => o.url === banner.value) ? banner.value : ''}
                        onChange={(e) => e.target.value && banner.onChange(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm"
                      >
                        <option value="">انتخاب از آثار گرافیکی...</option>
                        {IMAGE_OPTIONS.map((opt) => (
                          <option key={opt.url} value={opt.url}>{opt.label}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        dir="ltr"
                        value={banner.value}
                        onChange={(e) => banner.onChange(e.target.value)}
                        placeholder="نشانی تصویر..."
                        className="px-2.5 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[12px] text-left"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCardPicker({ open: true, onPick: banner.onChange })}
                          className="flex-1 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] cursor-pointer"
                        >
                          انتخاب / آپلود
                        </button>
                        <button
                          type="button"
                          onClick={() => banner.onChange(banner.defaultUrl)}
                          className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] cursor-pointer"
                        >
                          پیش‌فرض
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {cardsGroup !== 'banners' && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
                {(cardsGroup === 'articles'
                  ? data.articles.map((item) => ({
                      id: item.id,
                      title: item.shortTitle || item.title,
                      image: item.image,
                      onUpdate: (url: string) => {
                        onUpdateArticle(item.id, { image: url });
                        onNotify(`تصویر مقاله «${item.shortTitle || item.title}» به‌روز شد.`);
                      },
                    }))
                  : cardsGroup === 'games'
                    ? data.games.map((item) => ({
                        id: item.id,
                        title: item.shortTitle || item.title,
                        image: item.image,
                        onUpdate: (url: string) => {
                          onUpdateGame(item.id, { image: url });
                          onNotify(`تصویر بازی «${item.shortTitle || item.title}» به‌روز شد.`);
                        },
                      }))
                    : cardsGroup === 'trailers'
                      ? data.trailers.map((item) => ({
                          id: item.id,
                          title: item.title,
                          image: item.image,
                          onUpdate: (url: string) => {
                            onUpdateTrailer(item.id, { image: url });
                            onNotify(`پوستر تریلر «${item.title}» به‌روز شد.`);
                          },
                        }))
                      : data.editorialPicks.map((item) => ({
                          id: item.id,
                          title: item.title,
                          image: item.image,
                          onUpdate: (url: string) => {
                            onUpdatePick(item.id, { image: url });
                            onNotify(`تصویر «${item.title}» به‌روز شد.`);
                          },
                        }))
                ).map((card) => (
                  <div
                    key={card.id}
                    className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-black/10">
                      <ResilientImage src={card.image} alt={card.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-3.5 flex flex-col gap-2">
                      <span className="font-title text-body-md font-bold line-clamp-1">{card.title}</span>
                      <select
                        value={IMAGE_OPTIONS.some((o) => o.url === card.image) ? card.image : ''}
                        onChange={(e) => e.target.value && card.onUpdate(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm"
                      >
                        <option value="">تغییر سریع از گالری پیش‌فرض...</option>
                        {IMAGE_OPTIONS.map((opt) => (
                          <option key={opt.url} value={opt.url}>{opt.label}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        dir="ltr"
                        value={card.image}
                        onChange={(e) => card.onUpdate(e.target.value)}
                        placeholder="نشانی تصویر..."
                        className="px-2.5 py-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[12px] text-left"
                      />
                      <button
                        type="button"
                        onClick={() => setCardPicker({ open: true, onPick: card.onUpdate })}
                        className="w-full py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] cursor-pointer"
                      >
                        انتخاب / آپلود عکس کارت
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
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

        {/* 5B. COMMUNITY POLL & RELEASE CALENDAR EDITOR */}
        {section === 'community' && (
          <motion.div
            key="ke-community"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-gutter-lg"
          >
            {/* Weekly Poll Editor */}
            <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-headline text-title-lg flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                    <span>مدیریت نظرسنجی هفتگی صفحه اصلی</span>
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                    پرسش، زیرتیتر و گزینه‌های رأی‌گیری کاربران را تغییر دهید یا آرا را صفر کنید.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer font-label text-label-sm">
                  <input
                    type="checkbox"
                    checked={pollDraft.enabled}
                    onChange={(e) => setPollDraft((p) => ({ ...p, enabled: e.target.checked }))}
                    className="w-4 h-4 accent-light-primary dark:accent-dark-primary"
                  />
                  <span>نمایش در صفحه اصلی</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={pollDraft.question}
                  onChange={(e) => setPollDraft((p) => ({ ...p, question: e.target.value }))}
                  placeholder="متن پرسش نظرسنجی..."
                  className={inputCls}
                />
                <input
                  type="text"
                  value={pollDraft.subtitle}
                  onChange={(e) => setPollDraft((p) => ({ ...p, subtitle: e.target.value }))}
                  placeholder="توضیح کوتاه..."
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-2">
                {pollDraft.options.map((opt, idx) => (
                  <div key={opt.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) =>
                        setPollDraft((p) => ({
                          ...p,
                          options: p.options.map((o, i) =>
                            i === idx ? { ...o, label: e.target.value } : o,
                          ),
                        }))
                      }
                      placeholder="نام گزینه..."
                      className={`sm:col-span-7 ${inputCls}`}
                    />
                    <input
                      type="number"
                      min={0}
                      value={opt.votes}
                      onChange={(e) =>
                        setPollDraft((p) => ({
                          ...p,
                          options: p.options.map((o, i) =>
                            i === idx ? { ...o, votes: Math.max(0, Number(e.target.value) || 0) } : o,
                          ),
                        }))
                      }
                      className={`sm:col-span-3 font-mono ${inputCls}`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPollDraft((p) => ({
                          ...p,
                          options: p.options.filter((_, i) => i !== idx),
                        }))
                      }
                      disabled={pollDraft.options.length <= 2}
                      className="sm:col-span-2 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:text-light-error dark:hover:text-dark-error disabled:opacity-40 font-label text-label-sm cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPollDraft((p) => ({
                        ...p,
                        options: [
                          ...p.options,
                          { id: `opt-${Date.now()}`, label: 'گزینه جدید', votes: 0 },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-label text-label-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>افزودن گزینه</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPollDraft((p) => ({
                        ...p,
                        userVotedOptionId: null,
                        options: p.options.map((o) => ({ ...o, votes: 0 })),
                      }))
                    }
                    className="px-3.5 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-error dark:hover:border-dark-error font-label text-label-sm cursor-pointer"
                  >
                    صفر کردن آرا
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateWeeklyPoll({
                      ...pollDraft,
                      options: pollDraft.options.filter((o) => o.label.trim()),
                    });
                    onNotify('نظرسنجی هفتگی ذخیره و به‌روزرسانی شد.');
                  }}
                  className="btn-sheen inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره نظرسنجی</span>
                </button>
              </div>
            </div>

            {/* Release Calendar Editor */}
            <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-headline text-title-lg">مدیریت تقویم انتشار بازی‌های آینده</h3>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                    ردیف‌های برگه <span dir="ltr">/calendar</span> را اضافه، ویرایش یا حذف کنید.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCalendarDraft((prev) => [
                      ...prev,
                      {
                        id: `cal-${Date.now()}`,
                        title: 'بازی جدید',
                        monthLabel: 'فروردین ۱۴۰۶',
                        dayLabel: '۱۵ فروردین',
                        platforms: 'پلی‌استیشن ۵ • استیم',
                        genreLabel: 'اکشن',
                        statusLabel: 'مورد انتظار',
                        note: 'توضیح کوتاه درباره این انتشار.',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-label text-label-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن به تقویم</span>
                </button>
              </div>

              <div className="flex flex-col gap-3">
                {calendarDraft.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 md:grid-cols-12 gap-2"
                  >
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        setCalendarDraft((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, title: e.target.value } : c)),
                        )
                      }
                      placeholder="نام بازی"
                      className={`md:col-span-4 ${inputCls}`}
                    />
                    <input
                      type="text"
                      value={item.monthLabel}
                      onChange={(e) =>
                        setCalendarDraft((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, monthLabel: e.target.value } : c)),
                        )
                      }
                      placeholder="ماه و سال"
                      className={`md:col-span-2 ${inputCls}`}
                    />
                    <input
                      type="text"
                      value={item.dayLabel}
                      onChange={(e) =>
                        setCalendarDraft((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, dayLabel: e.target.value } : c)),
                        )
                      }
                      placeholder="روز انتشار"
                      className={`md:col-span-2 ${inputCls}`}
                    />
                    <input
                      type="text"
                      value={item.statusLabel}
                      onChange={(e) =>
                        setCalendarDraft((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, statusLabel: e.target.value } : c)),
                        )
                      }
                      placeholder="وضعیت"
                      className={`md:col-span-3 ${inputCls}`}
                    />
                    <button
                      type="button"
                      onClick={() => setCalendarDraft((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="حذف از تقویم"
                      className="md:col-span-1 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:text-light-error dark:hover:text-dark-error flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <input
                      type="text"
                      value={item.platforms}
                      onChange={(e) =>
                        setCalendarDraft((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, platforms: e.target.value } : c)),
                        )
                      }
                      placeholder="پلتفرم‌ها"
                      className={`md:col-span-4 ${inputCls}`}
                    />
                    <input
                      type="text"
                      value={item.genreLabel}
                      onChange={(e) =>
                        setCalendarDraft((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, genreLabel: e.target.value } : c)),
                        )
                      }
                      placeholder="سبک"
                      className={`md:col-span-2 ${inputCls}`}
                    />
                    <input
                      type="text"
                      value={item.note}
                      onChange={(e) =>
                        setCalendarDraft((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, note: e.target.value } : c)),
                        )
                      }
                      placeholder="توضیح کوتاه..."
                      className={`md:col-span-6 ${inputCls}`}
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateReleaseCalendar(calendarDraft.filter((c) => c.title.trim()));
                    onNotify('تقویم انتشار بازی‌ها ذخیره شد.');
                  }}
                  className="btn-sheen inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره تقویم انتشار</span>
                </button>
              </div>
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-headline text-title-lg">انتخاب تم رنگی سایت (۱۰ رنگ)</h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  با کلیک روی هر رنگ، کل سایت و پنل فوراً با همان پالت رنگی تغییر می‌کند. تم فعال:{' '}
                  <strong className="text-light-primary dark:text-dark-primary">
                    {activeColorTheme.label}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onToggleTheme();
                  onNotify(isDark ? 'نور صفحه به حالت روشن تغییر کرد.' : 'نور صفحه به حالت تیره تغییر کرد.');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm cursor-pointer"
              >
                {isDark ? (
                  <>
                    <Sun className="w-4 h-4 text-dark-primary" />
                    <span>تغییر به حالت روشن</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-light-primary" />
                    <span>تغییر به حالت تیره</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {COLOR_THEMES.map((theme) => {
                const selected = theme.id === colorThemeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      onSelectColorTheme(theme.id, theme.defaultMode);
                      onNotify(`تم رنگی سایت به «${theme.label}» تغییر کرد.`);
                    }}
                    className={`p-3.5 rounded-2xl border-2 text-right flex flex-col gap-2.5 transition-all cursor-pointer ${
                      selected
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 shadow-md'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface hover:border-light-primary/60 dark:hover:border-dark-primary/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="w-8 h-8 rounded-full ring-2 ring-black/10 dark:ring-white/20 flex items-center justify-center shrink-0"
                        data-theme-dot={theme.id}
                      >
                        {selected && <Check className="w-4 h-4 text-white drop-shadow" />}
                      </span>
                      <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {theme.defaultMode === 'dark' ? 'تیره' : 'روشن'}
                      </span>
                    </div>
                    <span className="font-label text-label-sm font-bold leading-snug">
                      {theme.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant" />

            <h3 className="font-headline text-title-lg">تنظیمات روشنایی پیش‌فرض و معرفی سایت در جستجوگرها</h3>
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
              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <span className="font-body text-body-md">افکت‌های صوتی کوتاه تعامل</span>
                <input
                  type="checkbox"
                  checked={engagementSettings.soundEffectsEnabled}
                  onChange={(e) => {
                    onUpdateEngagementSettings({
                      ...engagementSettings,
                      soundEffectsEnabled: e.target.checked,
                    });
                    onNotify(
                      e.target.checked ? 'صدای تعامل فعال شد.' : 'صدای تعامل غیرفعال شد.',
                    );
                  }}
                  className="w-4 h-4 accent-light-primary dark:accent-dark-primary"
                />
              </label>
              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <span className="font-body text-body-md">تأیید خودکار دیدگاه‌های کاربران</span>
                <input
                  type="checkbox"
                  checked={engagementSettings.autoApproveComments}
                  onChange={(e) => {
                    onUpdateEngagementSettings({
                      ...engagementSettings,
                      autoApproveComments: e.target.checked,
                    });
                    onNotify(
                      e.target.checked
                        ? 'دیدگاه‌های جدید خودکار منتشر می‌شوند.'
                        : 'دیدگاه‌های جدید ابتدا در صف تأیید قرار می‌گیرند.',
                    );
                  }}
                  className="w-4 h-4 accent-light-primary dark:accent-dark-primary"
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

      <MediaPickerModal
        open={cardPicker.open}
        acceptType="image"
        mediaItems={data.mediaItems || []}
        onClose={() => setCardPicker((s) => ({ ...s, open: false }))}
        onSelect={(url) => cardPicker.onPick(url)}
        onAddMedia={onAddMedia}
      />
    </motion.section>
  );
}
