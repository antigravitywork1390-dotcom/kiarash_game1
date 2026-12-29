import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Gamepad2,
  LayoutDashboard,
  Newspaper,
  Sparkles,
  Palette,
  ShieldCheck,
  Sun,
  Moon,
  Plus,
  Search,
  X,
  ArrowRight,
  Trash2,
  Edit3,
  Check,
  RotateCcw,
  LogOut,
  Eye,
  EyeOff,
  AlertTriangle,
} from 'lucide-react';
import {
  IMAGES,
  IMAGE_OPTIONS,
  type AdminAuthSettings,
  type AppDataState,
  type Article,
  type ContentCategory,
  type ContentStatus,
  type DefaultThemePreference,
  type GameGenreKey,
  type GameItem,
  type MascotHeroSettings,
  type ReviewSpotlight,
  type ThemeSeoSettings,
  type UpcomingShowcase,
} from '../data/initialData';
import { hashPassword, verifyPassword } from '../utils/auth';
import { ResilientImage } from './ResilientImage';
import { MascotStage, type MascotMotionMode } from './MascotStage';
import { AnimatedCounter } from './MotionPrimitives';

interface AdminCmsViewProps {
  data: AppDataState;
  isDark: boolean;
  onToggleTheme: () => void;
  onBackToSite: () => void;
  onLogout: () => void;
  onAddArticle: (article: Omit<Article, 'id'>) => void;
  onUpdateArticle: (id: string, patch: Partial<Article>) => void;
  onDeleteArticle: (id: string) => void;
  onAddGame: (game: Omit<GameItem, 'id'>) => void;
  onUpdateGame: (id: string, patch: Partial<GameItem>) => void;
  onDeleteGame: (id: string) => void;
  onUpdateReviewSpotlight: (review: ReviewSpotlight) => void;
  onUpdateUpcomingShowcase: (upcoming: UpcomingShowcase) => void;
  onUpdateMascotHero: (settings: MascotHeroSettings) => void;
  onUpdateThemeSeo: (settings: ThemeSeoSettings) => void;
  onUpdateAdminAuth: (settings: AdminAuthSettings) => void;
  onResetDefaults: () => void;
}

type CmsTab = 'overview' | 'content' | 'mascot' | 'theme' | 'security';
type ContentSubTab = 'articles' | 'games' | 'sections';

const TAB_TITLES: Record<CmsTab, string> = {
  overview: 'داشبورد مدیریت مجله دنیای بازی',
  content: 'مدیریت یکپارچه اخبار، بازی‌ها و بررسی‌ها',
  mascot: 'تنظیمات کاراکتر سه‌بعدی و بخش هیرو',
  theme: 'تنظیمات تم دوگانه، فونت و سئو',
  security: 'امنیت، نام کاربری و رمز ورود پنل',
};

const CATEGORY_OPTIONS: ContentCategory[] = [
  'گزارش ویژه',
  'پیش‌نمایش',
  'صنعت گیم',
  'نقد و بررسی',
  'بازی‌های آینده',
  'مقاله تحلیلی',
];

const GENRE_OPTIONS: { key: GameGenreKey; label: string }[] = [
  { key: 'rpg', label: 'اکشن نقش‌آفرینی' },
  { key: 'scifi', label: 'علمی‌تخیلی' },
  { key: 'racing', label: 'مسابقه‌ای' },
  { key: 'indie', label: 'مستقل' },
];

export function AdminCmsView({
  data,
  isDark,
  onToggleTheme,
  onBackToSite,
  onLogout,
  onAddArticle,
  onUpdateArticle,
  onDeleteArticle,
  onAddGame,
  onUpdateGame,
  onDeleteGame,
  onUpdateReviewSpotlight,
  onUpdateUpcomingShowcase,
  onUpdateMascotHero,
  onUpdateThemeSeo,
  onUpdateAdminAuth,
  onResetDefaults,
}: AdminCmsViewProps) {
  const [activeTab, setActiveTab] = useState<CmsTab>('overview');
  const [contentSubTab, setContentSubTab] = useState<ContentSubTab>('articles');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContentStatus>('all');
  const [toast, setToast] = useState<{ msg: string; tone?: 'ok' | 'err' } | null>(null);
  const [previewMode, setPreviewMode] = useState<MascotMotionMode>('float');

  const [mascotDraft, setMascotDraft] = useState<MascotHeroSettings>(data.mascotHero);
  const [seoDraft, setSeoDraft] = useState<ThemeSeoSettings>(data.themeSeo);
  const [reviewDraft, setReviewDraft] = useState<ReviewSpotlight>(data.reviewSpotlight);
  const [reviewProsText, setReviewProsText] = useState(data.reviewSpotlight.pros.join('\n'));
  const [reviewConsText, setReviewConsText] = useState(data.reviewSpotlight.cons.join('\n'));
  const [upcomingDraft, setUpcomingDraft] = useState<UpcomingShowcase>(data.upcomingShowcase);

  // Security form state
  const [secUsername, setSecUsername] = useState(data.adminAuth.username);
  const [secCurrentPass, setSecCurrentPass] = useState('');
  const [secNewPass, setSecNewPass] = useState('');
  const [secConfirmPass, setSecConfirmPass] = useState('');
  const [showSecPass, setShowSecPass] = useState(false);

  // Article modal
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<ContentCategory>('گزارش ویژه');
  const [formStatus, setFormStatus] = useState<ContentStatus>('published');
  const [formReadTime, setFormReadTime] = useState('۵ دقیقه');
  const [formAuthor, setFormAuthor] = useState('سردبیر کل');
  const [formImage, setFormImage] = useState<string>(IMAGES.newsFeatured1);
  const [formSummary, setFormSummary] = useState('');
  const [formContent, setFormContent] = useState('');

  // Game modal
  const [gameModalOpen, setGameModalOpen] = useState(false);
  const [editingGameId, setEditingGameId] = useState<string | null>(null);
  const [gTitle, setGTitle] = useState('');
  const [gEnglishTitle, setGEnglishTitle] = useState('');
  const [gGenre, setGGenre] = useState<GameGenreKey>('rpg');
  const [gPlatforms, setGPlatforms] = useState('PS5 • Xbox • Steam');
  const [gScore, setGScore] = useState('9.0');
  const [gDeveloper, setGDeveloper] = useState('');
  const [gReleaseDate, setGReleaseDate] = useState('زمستان ۱۴۰۵');
  const [gImage, setGImage] = useState<string>(IMAGES.gameCover1);
  const [gSummary, setGSummary] = useState('');
  const [gFullReview, setGFullReview] = useState('');
  const [gFeatured, setGFeatured] = useState(false);

  const showToast = (msg: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ msg, tone });
    window.setTimeout(() => setToast(null), 3200);
  };

  const filteredArticles = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return data.articles.filter((art) => {
      const matchSearch =
        !q ||
        art.title.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q) ||
        art.author.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || art.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [data.articles, searchTerm, statusFilter]);

  const draftCount = data.articles.filter((a) => a.status === 'draft').length;

  const openNewModal = () => {
    setEditingArticleId(null);
    setFormTitle('');
    setFormCategory('گزارش ویژه');
    setFormStatus('published');
    setFormReadTime('۵ دقیقه');
    setFormAuthor('سردبیر کل');
    setFormImage(IMAGES.newsFeatured1);
    setFormSummary('');
    setFormContent('');
    setPostModalOpen(true);
  };

  const openEditModal = (art: Article) => {
    setEditingArticleId(art.id);
    setFormTitle(art.title);
    setFormCategory(art.category);
    setFormStatus(art.status);
    setFormReadTime(art.readTime);
    setFormAuthor(art.author);
    setFormImage(art.image);
    setFormSummary(art.summary);
    setFormContent(art.content);
    setPostModalOpen(true);
  };

  const openNewGameModal = () => {
    setEditingGameId(null);
    setGTitle('');
    setGEnglishTitle('');
    setGGenre('rpg');
    setGPlatforms('PS5 • Xbox • Steam');
    setGScore('8.8');
    setGDeveloper('');
    setGReleaseDate('زمستان ۱۴۰۵');
    setGImage(IMAGES.gameCover1);
    setGSummary('');
    setGFullReview('');
    setGFeatured(false);
    setGameModalOpen(true);
  };

  const openEditGameModal = (game: GameItem) => {
    setEditingGameId(game.id);
    setGTitle(game.title);
    setGEnglishTitle(game.englishTitle);
    setGGenre(game.genre);
    setGPlatforms(game.platformText);
    setGScore(String(game.score));
    setGDeveloper(game.developer);
    setGReleaseDate(game.releaseDate);
    setGImage(game.image);
    setGSummary(game.summary);
    setGFullReview(game.fullReview);
    setGFeatured(Boolean(game.featured));
    setGameModalOpen(true);
  };

  const handleSavePost = (e: FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const todayLabel = '۸ دی ۱۴۰۵';
    const todayIso = '1405/10/08';

    if (editingArticleId) {
      onUpdateArticle(editingArticleId, {
        title: formTitle.trim(),
        category: formCategory,
        status: formStatus,
        readTime: formReadTime.trim() || '۵ دقیقه',
        author: formAuthor.trim() || 'سردبیر کل',
        image: formImage,
        summary: formSummary.trim() || formTitle.trim(),
        content: formContent.trim() || formSummary.trim() || formTitle.trim(),
      });
      showToast('تغییرات مطلب با موفقیت ذخیره شد.');
    } else {
      onAddArticle({
        title: formTitle.trim(),
        category: formCategory,
        status: formStatus,
        date: todayLabel,
        isoDate: todayIso,
        readTime: formReadTime.trim() || '۵ دقیقه',
        author: formAuthor.trim() || 'سردبیر کل',
        image: formImage,
        summary: formSummary.trim() || formTitle.trim(),
        content: formContent.trim() || formSummary.trim() || formTitle.trim(),
        tone: formCategory === 'پیش‌نمایش' ? 'secondary' : formCategory === 'صنعت گیم' ? 'tertiary' : 'default',
      });
      showToast(formStatus === 'published' ? 'مطلب جدید در سایت منتشر شد.' : 'مطلب به‌عنوان پیش‌نویس ذخیره شد.');
    }
    setPostModalOpen(false);
  };

  const handleSaveGame = (e: FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim()) return;
    const genreLabel = GENRE_OPTIONS.find((g) => g.key === gGenre)?.label || 'اکشن نقش‌آفرینی';
    const scoreNum = Math.min(10, Math.max(1, Number(gScore) || 8.5));
    const platformsArr = gPlatforms
      .split(/[,•/|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const shortTitle = gTitle.split('(')[0].trim();

    if (editingGameId) {
      onUpdateGame(editingGameId, {
        title: gTitle.trim(),
        englishTitle: gEnglishTitle.trim() || gTitle.trim(),
        shortTitle,
        genre: gGenre,
        genreLabel,
        platforms: platformsArr.length > 0 ? platformsArr : ['Steam'],
        platformText: gPlatforms.trim() || 'Steam',
        score: scoreNum,
        developer: gDeveloper.trim() || 'Studio',
        releaseDate: gReleaseDate.trim() || '۱۴۰۵',
        image: gImage,
        summary: gSummary.trim() || gTitle.trim(),
        fullReview: gFullReview.trim() || gSummary.trim() || gTitle.trim(),
        featured: gFeatured,
      });
      showToast('اطلاعات بازی با موفقیت به‌روزرسانی شد.');
    } else {
      onAddGame({
        title: gTitle.trim(),
        englishTitle: gEnglishTitle.trim() || gTitle.trim(),
        shortTitle,
        genre: gGenre,
        genreLabel,
        platforms: platformsArr.length > 0 ? platformsArr : ['Steam'],
        platformText: gPlatforms.trim() || 'Steam',
        score: scoreNum,
        releaseOrder: data.games.length + 10,
        developer: gDeveloper.trim() || 'Studio',
        releaseDate: gReleaseDate.trim() || '۱۴۰۵',
        image: gImage,
        summary: gSummary.trim() || gTitle.trim(),
        fullReview: gFullReview.trim() || gSummary.trim() || gTitle.trim(),
        featured: gFeatured,
      });
      showToast('بازی جدید به کاتالوگ سایت اضافه شد.');
    }
    setGameModalOpen(false);
  };

  const handleSaveSections = () => {
    onUpdateReviewSpotlight({
      ...reviewDraft,
      score: Math.min(10, Math.max(1, Number(reviewDraft.score) || 9.0)),
      pros: reviewProsText.split('\n').map((l) => l.trim()).filter(Boolean),
      cons: reviewConsText.split('\n').map((l) => l.trim()).filter(Boolean),
    });
    onUpdateUpcomingShowcase(upcomingDraft);
    showToast('بخش نقد ویژه و بازی آینده ذخیره شد.');
  };

  const handleSaveMascot = () => {
    onUpdateMascotHero(mascotDraft);
    showToast('تنظیمات کاراکتر سه‌بعدی و هیرو ذخیره شد.');
  };

  const handleSaveSeo = () => {
    onUpdateThemeSeo(seoDraft);
    showToast('تنظیمات تم و سئو با موفقیت به‌روزرسانی شد.');
  };

  const handleSaveSecurity = async (e: FormEvent) => {
    e.preventDefault();
    const cleanUser = secUsername.trim();
    if (cleanUser.length < 3) {
      showToast('نام کاربری باید حداقل ۳ کاراکتر باشد.', 'err');
      return;
    }

    const okCurrent = await verifyPassword(secCurrentPass, data.adminAuth.passwordHash);
    if (!okCurrent) {
      showToast('رمز عبور فعلی اشتباه است.', 'err');
      return;
    }

    if (secNewPass || secConfirmPass) {
      if (secNewPass.length < 6) {
        showToast('رمز عبور جدید باید حداقل ۶ کاراکتر باشد.', 'err');
        return;
      }
      if (secNewPass !== secConfirmPass) {
        showToast('تکرار رمز عبور جدید مطابقت ندارد.', 'err');
        return;
      }
    }

    const nextHash = secNewPass
      ? await hashPassword(secNewPass)
      : data.adminAuth.passwordHash || (await hashPassword(secCurrentPass));

    onUpdateAdminAuth({
      username: cleanUser,
      passwordHash: nextHash,
      isDefaultPassword: secNewPass ? false : data.adminAuth.isDefaultPassword,
      updatedAt: '۸ دی ۱۴۰۵',
    });

    setSecCurrentPass('');
    setSecNewPass('');
    setSecConfirmPass('');
    showToast('نام کاربری و رمز ورود پنل با موفقیت تغییر کرد.');
  };

  const navItems: { id: CmsTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'داشبورد و آمار', icon: LayoutDashboard },
    { id: 'content', label: 'اخبار، بازی‌ها و بررسی‌ها', icon: Newspaper },
    { id: 'mascot', label: 'کاراکتر سه‌بعدی و هیرو', icon: Sparkles },
    { id: 'theme', label: 'تنظیمات تم، رنگ و سئو', icon: Palette },
    { id: 'security', label: 'امنیت و رمز ورود', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip flex flex-col lg:flex-row bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body transition-colors duration-300">
      {/* Persistent RTL Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 lg:min-h-dvh bg-light-surface-container-low dark:bg-dark-surface-container-low border-b lg:border-b-0 lg:border-l border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-lg flex flex-col justify-between gap-gutter-xl">
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-gutter-sm">
            <motion.div
              whileHover={{ rotate: -10, scale: 1.08 }}
              transition={{ type: 'spring', stiffness: 360, damping: 18 }}
              className="w-10 h-10 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0"
            >
              <Gamepad2 className="w-6 h-6" />
            </motion.div>
            <div>
              <span className="font-headline text-title-md block leading-tight">دنیای بازی CMS</span>
              <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                v2.4 ADMIN
              </span>
            </div>
          </div>

          <nav className="flex flex-col gap-gutter-xs" aria-label="منوی پنل مدیریت">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative w-full flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded font-label text-label-lg text-right transition-colors cursor-pointer ${
                    active
                      ? 'text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cms-nav-active"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded bg-light-primary dark:bg-dark-primary -z-0"
                    />
                  )}
                  <Icon className="w-4 h-4 shrink-0 relative z-10" />
                  <span className="truncate relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex flex-col gap-2">
            <motion.button
              whileHover={{ x: 3 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onBackToSite}
              className="w-full flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>بازگشت به صفحه اصلی سایت</span>
            </motion.button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded text-light-error dark:text-dark-error hover:bg-light-error-container/40 dark:hover:bg-dark-error-container/30 font-label text-label-sm transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج از پنل</span>
            </button>
          </div>
        </div>

        <div className="p-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-gutter-sm">
          <ResilientImage
            src={IMAGES.mascot}
            alt="مدیر کل"
            className="w-10 h-10 rounded-full object-contain p-0.5 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant shrink-0 mascot-float-anim"
            transparentFallback
          />
          <div className="min-w-0">
            <span className="font-label text-label-lg block truncate">{data.adminAuth.username}</span>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block truncate">
              سردبیر کل سیستم
            </span>
          </div>
        </div>
      </aside>

      {/* Main CMS Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="min-h-20 px-4 sm:px-gutter-xl py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
          <AnimatePresence mode="wait">
            <motion.h1
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="font-headline text-headline-md"
            >
              {TAB_TITLES[activeTab]}
            </motion.h1>
          </AnimatePresence>
          <div className="flex items-center gap-gutter-sm">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-gutter-xs px-gutter-md h-10 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm whitespace-nowrap cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-dark-primary" />
              ) : (
                <Moon className="w-4 h-4 text-light-primary" />
              )}
              <span>تغییر تم</span>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={
                activeTab === 'content' && contentSubTab === 'games'
                  ? openNewGameModal
                  : openNewModal
              }
              className="btn-sheen inline-flex items-center gap-gutter-xs px-gutter-md h-10 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>
                {activeTab === 'content' && contentSubTab === 'games'
                  ? 'افزودن بازی جدید'
                  : 'انتشار مطلب جدید'}
              </span>
            </motion.button>
          </div>
        </header>

        <main className="p-4 sm:p-gutter-xl flex-1 flex flex-col gap-gutter-xl">
          {/* Default Password Notice */}
          {data.adminAuth.isDefaultPassword && activeTab !== 'security' && (
            <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-warning/40 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-label text-label-sm text-warning dark:text-dark-tertiary">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>شما در حال استفاده از رمز عبور پیش‌فرض هستید. برای امنیت بیشتر آن را تغییر دهید.</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('security')}
                className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
              >
                تغییر نام کاربری و رمز
              </button>
            </div>
          )}

          {/* Animated Spring Toast */}
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 28, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                className={`fixed bottom-6 left-6 z-50 px-gutter-lg py-3 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-high border shadow-xl flex items-center gap-2 font-label text-label-sm ${
                  toast.tone === 'err'
                    ? 'border-light-error dark:border-dark-error text-light-error dark:text-dark-error'
                    : 'border-light-primary dark:border-dark-primary'
                }`}
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{toast.msg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <motion.section
                key="tab-overview"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-gutter-xl"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-lg">
                  <motion.div
                    whileHover={{ y: -4 }}
                    className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs"
                  >
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      بازدید امروز
                    </span>
                    <AnimatedCounter
                      value={48920}
                      className="font-display text-headline-lg text-light-primary dark:text-dark-primary"
                    />
                    <span className="font-label text-label-sm text-success dark:text-dark-primary">
                      +۱۸٪ نسبت به دیروز
                    </span>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -4 }}
                    className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs"
                  >
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      مقالات و بررسی‌ها
                    </span>
                    <AnimatedCounter
                      value={data.articles.length}
                      className="font-display text-headline-lg"
                    />
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {draftCount} پیش‌نویس آماده انتشار
                    </span>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -4 }}
                    className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs"
                  >
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      بازی‌های ثبت‌شده
                    </span>
                    <AnimatedCounter
                      value={data.games.length}
                      className="font-display text-headline-lg"
                    />
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      قابل ویرایش از تب محتوا
                    </span>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -4 }}
                    className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs"
                  >
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      تعامل با کاراکتر سه‌بعدی
                    </span>
                    <AnimatedCounter
                      value={92.4}
                      decimals={1}
                      suffix="%"
                      className="font-display text-headline-lg text-light-primary dark:text-dark-primary"
                    />
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {data.mascotHero.mouseParallax ? 'انیمیشن پارالاکس فعال' : 'انیمیشن پارالاکس غیرفعال'}
                    </span>
                  </motion.div>
                </div>

                {/* Recent Content Table */}
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                    <h2 className="font-headline text-title-lg">آخرین مطالب منتشر شده</h2>
                    <div className="relative w-full sm:w-72">
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="جستجو در مطالب..."
                        className="w-full pr-9 pl-gutter-md py-1.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                      />
                      <Search className="w-4 h-4 absolute right-3 top-2.5 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none" />
                    </div>
                  </div>
                  <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
                    <table className="w-full text-right border-collapse">
                      <thead className="bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
                        <tr>
                          <th scope="col" className="px-gutter-md py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">عنوان</th>
                          <th scope="col" className="px-gutter-md py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">دسته‌بندی</th>
                          <th scope="col" className="px-gutter-md py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">وضعیت</th>
                          <th scope="col" className="px-gutter-md py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">تاریخ</th>
                          <th scope="col" className="px-gutter-md py-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">عملیات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                        {filteredArticles.map((art) => (
                          <tr
                            key={art.id}
                            className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
                          >
                            <td className="px-gutter-md py-3 font-body text-body-md max-w-md truncate">
                              {art.shortTitle || art.title}
                            </td>
                            <td className="px-gutter-md py-3 font-label text-label-sm whitespace-nowrap">
                              {art.category}
                            </td>
                            <td className="px-gutter-md py-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateArticle(art.id, {
                                    status: art.status === 'published' ? 'draft' : 'published',
                                  })
                                }
                                className={`px-gutter-sm py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high font-label text-label-sm cursor-pointer ${
                                  art.status === 'published'
                                    ? 'text-success dark:text-dark-primary'
                                    : 'text-warning dark:text-dark-tertiary'
                                }`}
                              >
                                {art.status === 'published' ? 'منتشر شده' : 'پیش‌نویس'}
                              </button>
                            </td>
                            <td className="px-gutter-md py-3 font-mono text-mono-md tabular-nums whitespace-nowrap">
                              {art.isoDate}
                            </td>
                            <td className="px-gutter-md py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(art)}
                                  aria-label="ویرایش مطلب"
                                  className="p-1.5 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-bright text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteArticle(art.id);
                                    showToast('مطلب حذف شد.');
                                  }}
                                  aria-label="حذف مطلب"
                                  className="p-1.5 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-bright text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.section>
            )}

            {/* TAB 2: UNIFIED CONTENT (Articles / Games / Spotlight & Upcoming) */}
            {activeTab === 'content' && (
              <motion.section
                key="tab-content"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-gutter-lg"
              >
                <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    {(
                      [
                        { key: 'articles', label: `مقالات و اخبار (${data.articles.length})` },
                        { key: 'games', label: `بازی‌ها و کاوشگر (${data.games.length})` },
                        { key: 'sections', label: 'نقد ویژه و بخش آینده' },
                      ] as { key: ContentSubTab; label: string }[]
                    ).map((sub) => {
                      const active = contentSubTab === sub.key;
                      return (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => setContentSubTab(sub.key)}
                          className={`relative px-gutter-md py-2 rounded-full font-label text-label-sm cursor-pointer ${
                            active
                              ? 'text-light-on-primary dark:text-dark-on-primary'
                              : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="cms-content-subtab"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-light-primary dark:bg-dark-primary -z-0"
                            />
                          )}
                          <span className="relative z-10">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {contentSubTab === 'articles' && (
                    <div className="flex items-center gap-gutter-xs">
                      {(['all', 'published', 'draft'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`px-3 py-1 rounded-full font-label text-label-sm cursor-pointer ${
                            statusFilter === st
                              ? 'bg-light-surface-container-highest dark:bg-dark-surface-bright text-light-primary dark:text-dark-primary font-bold'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {st === 'all' ? 'همه' : st === 'published' ? 'منتشر شده' : 'پیش‌نویس'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Articles sub-tab */}
                {contentSubTab === 'articles' && (
                  <motion.div layout className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
                    <AnimatePresence mode="popLayout">
                      {filteredArticles.map((art) => (
                        <motion.div
                          key={art.id}
                          layout
                          initial={{ opacity: 0, scale: 0.94 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col justify-between"
                        >
                          <div>
                            <div className="relative aspect-[616/353] w-full overflow-hidden">
                              <ResilientImage
                                src={art.image}
                                alt={art.title}
                                className="w-full h-full object-cover object-center"
                              />
                              <span
                                className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-light-surface/95 dark:bg-dark-surface/95 font-label text-label-sm ${
                                  art.status === 'published'
                                    ? 'text-success dark:text-dark-primary'
                                    : 'text-warning dark:text-dark-tertiary'
                                }`}
                              >
                                {art.status === 'published' ? 'منتشر شده' : 'پیش‌نویس'}
                              </span>
                            </div>
                            <div className="p-gutter-md flex flex-col gap-2">
                              <div className="flex items-center justify-between text-label-sm font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                <span className="text-light-primary dark:text-dark-primary">{art.category}</span>
                                <span className="font-mono">{art.isoDate}</span>
                              </div>
                              <h3 className="font-title text-title-md line-clamp-2">{art.title}</h3>
                              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                                {art.summary}
                              </p>
                            </div>
                          </div>
                          <div className="px-gutter-md pb-gutter-md flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(art)}
                              className="flex-1 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm cursor-pointer"
                            >
                              ویرایش
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateArticle(art.id, {
                                  status: art.status === 'published' ? 'draft' : 'published',
                                });
                                showToast('وضعیت انتشار تغییر کرد.');
                              }}
                              className="flex-1 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                            >
                              {art.status === 'published' ? 'پیش‌نویس' : 'انتشار'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteArticle(art.id);
                                showToast('مطلب حذف شد.');
                              }}
                              aria-label="حذف"
                              className="p-2 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:text-light-error dark:hover:text-dark-error cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </motion.div>
                )}

                {/* Games sub-tab */}
                {contentSubTab === 'games' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
                    {data.games.map((game) => (
                      <div
                        key={game.id}
                        className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative aspect-[616/353] w-full overflow-hidden">
                            <ResilientImage
                              src={game.image}
                              alt={game.title}
                              className="w-full h-full object-cover object-center"
                            />
                            <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-light-surface/95 dark:bg-dark-surface/90 font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">
                              {game.score.toFixed(1)}
                            </span>
                            {game.featured && (
                              <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm">
                                برگزیده فصل
                              </span>
                            )}
                          </div>
                          <div className="p-gutter-md flex flex-col gap-1.5">
                            <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                              {game.genreLabel} · {game.platformText}
                            </span>
                            <h3 className="font-title text-title-md">{game.title}</h3>
                            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                              {game.summary}
                            </p>
                          </div>
                        </div>
                        <div className="px-gutter-md pb-gutter-md flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditGameModal(game)}
                            className="flex-1 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                          >
                            ویرایش بازی
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteGame(game.id);
                              showToast('بازی حذف شد.');
                            }}
                            aria-label="حذف بازی"
                            className="p-2 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:text-light-error dark:hover:text-dark-error cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Spotlight Review & Upcoming Banner sub-tab */}
                {contentSubTab === 'sections' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl">
                    <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
                      <h3 className="font-headline text-title-lg">نقد و بررسی ویژه صفحه اصلی</h3>
                      <input
                        type="text"
                        value={reviewDraft.title}
                        onChange={(e) => setReviewDraft((d) => ({ ...d, title: e.target.value }))}
                        placeholder="عنوان بررسی..."
                        className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="number"
                          step="0.1"
                          min="1"
                          max="10"
                          value={reviewDraft.score}
                          onChange={(e) =>
                            setReviewDraft((d) => ({ ...d, score: Number(e.target.value) }))
                          }
                          placeholder="امتیاز"
                          className="px-3 py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md"
                        />
                        <input
                          type="text"
                          value={reviewDraft.verdict}
                          onChange={(e) => setReviewDraft((d) => ({ ...d, verdict: e.target.value }))}
                          placeholder="برچسب حکم"
                          className="px-3 py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                        />
                        <input
                          type="text"
                          value={reviewDraft.critic}
                          onChange={(e) => setReviewDraft((d) => ({ ...d, critic: e.target.value }))}
                          placeholder="نام منتقد"
                          className="px-3 py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={reviewDraft.summary}
                        onChange={(e) => setReviewDraft((d) => ({ ...d, summary: e.target.value }))}
                        placeholder="خلاصه نقد..."
                        className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <textarea
                          rows={3}
                          value={reviewProsText}
                          onChange={(e) => setReviewProsText(e.target.value)}
                          placeholder="نقاط قوت (هر خط یک مورد)"
                          className="px-3 py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                        />
                        <textarea
                          rows={3}
                          value={reviewConsText}
                          onChange={(e) => setReviewConsText(e.target.value)}
                          placeholder="نقاط ضعف (هر خط یک مورد)"
                          className="px-3 py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                        />
                      </div>
                    </div>

                    <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
                      <h3 className="font-headline text-title-lg">بنر بازی آینده (شمارش معکوس)</h3>
                      <input
                        type="text"
                        value={upcomingDraft.title}
                        onChange={(e) => setUpcomingDraft((d) => ({ ...d, title: e.target.value }))}
                        placeholder="نام بازی آینده"
                        className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                      />
                      <input
                        type="text"
                        value={upcomingDraft.badge}
                        onChange={(e) => setUpcomingDraft((d) => ({ ...d, badge: e.target.value }))}
                        placeholder="برچسب بالای بنر"
                        className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                      />
                      <input
                        type="text"
                        value={upcomingDraft.platforms}
                        onChange={(e) =>
                          setUpcomingDraft((d) => ({ ...d, platforms: e.target.value }))
                        }
                        placeholder="پلتفرم‌ها"
                        className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                      />
                      <input
                        type="text"
                        value={upcomingDraft.releaseDate}
                        onChange={(e) =>
                          setUpcomingDraft((d) => ({ ...d, releaseDate: e.target.value }))
                        }
                        placeholder="تاریخ انتشار"
                        className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                      />
                      <select
                        value={upcomingDraft.image}
                        onChange={(e) => setUpcomingDraft((d) => ({ ...d, image: e.target.value }))}
                        className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                      >
                        {IMAGE_OPTIONS.map((opt) => (
                          <option key={opt.url} value={opt.url}>
                            تصویر: {opt.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={handleSaveSections}
                        className="btn-sheen mt-auto px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                      >
                        ذخیره نقد ویژه و بنر آینده
                      </button>
                    </div>
                  </div>
                )}
              </motion.section>
            )}

            {/* TAB 3: MASCOT & HERO */}
            {activeTab === 'mascot' && (
              <motion.section
                key="tab-mascot"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl"
              >
                <div className="lg:col-span-7 p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
                  <h2 className="font-headline text-title-lg">تنظیمات کاراکتر سه‌بعدی و بخش هیرو</h2>
                  <label className="flex items-center justify-between p-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                    <span className="font-body text-body-md">انیمیشن شناور مداوم (Floating Idle)</span>
                    <input
                      type="checkbox"
                      checked={mascotDraft.floatingIdle}
                      onChange={(e) =>
                        setMascotDraft((d) => ({ ...d, floatingIdle: e.target.checked }))
                      }
                      className="w-4 h-4 rounded accent-light-primary dark:accent-dark-primary cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between p-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                    <span className="font-body text-body-md">واکنش به حرکت ماوس (Mouse Parallax)</span>
                    <input
                      type="checkbox"
                      checked={mascotDraft.mouseParallax}
                      onChange={(e) =>
                        setMascotDraft((d) => ({ ...d, mouseParallax: e.target.checked }))
                      }
                      className="w-4 h-4 rounded accent-light-primary dark:accent-dark-primary cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between p-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                    <span className="font-body text-body-md">تغییر نورپردازی کاراکتر با تغییر تم</span>
                    <input
                      type="checkbox"
                      checked={mascotDraft.themeLighting}
                      onChange={(e) =>
                        setMascotDraft((d) => ({ ...d, themeLighting: e.target.checked }))
                      }
                      className="w-4 h-4 rounded accent-light-primary dark:accent-dark-primary cursor-pointer"
                    />
                  </label>

                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-sm">پیش‌نمایش حالت انیمیشن</label>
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

                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-sm">تیتر اصلی بخش هیرو</label>
                    <input
                      type="text"
                      value={mascotDraft.heroHeadline}
                      onChange={(e) =>
                        setMascotDraft((d) => ({ ...d, heroHeadline: e.target.value }))
                      }
                      className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-sm">توضیح زیرتیتر هیرو</label>
                    <textarea
                      rows={2}
                      value={mascotDraft.heroDescription}
                      onChange={(e) =>
                        setMascotDraft((d) => ({ ...d, heroDescription: e.target.value }))
                      }
                      className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-sm">متن خبر ویژه در هیرو</label>
                    <input
                      type="text"
                      value={mascotDraft.breakingNews}
                      onChange={(e) =>
                        setMascotDraft((d) => ({ ...d, breakingNews: e.target.value }))
                      }
                      className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={handleSaveMascot}
                      className="btn-sheen px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                    >
                      ذخیره تغییرات در پایگاه داده
                    </button>
                    <button
                      type="button"
                      onClick={onBackToSite}
                      className="px-gutter-md py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm cursor-pointer"
                    >
                      مشاهده در صفحه اصلی
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center justify-center gap-gutter-md overflow-hidden">
                  <MascotStage
                    floatingIdle={mascotDraft.floatingIdle}
                    mouseParallax={mascotDraft.mouseParallax}
                    themeLighting={mascotDraft.themeLighting}
                    auraTone={mascotDraft.auraTone}
                    motionMode={previewMode}
                    size="preview"
                  />
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    پیش‌نمایش زنده کاراکتر صفحه اصلی (کلیک کنید!)
                  </span>
                </div>
              </motion.section>
            )}

            {/* TAB 4: THEME & SEO */}
            {activeTab === 'theme' && (
              <motion.section
                key="tab-theme"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-lg"
              >
                <h2 className="font-headline text-title-lg">تنظیمات تم دوگانه، فونت و سئو</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-sm">تم پیش‌فرض بازدیدکننده جدید</label>
                    <select
                      value={seoDraft.defaultTheme}
                      onChange={(e) =>
                        setSeoDraft((d) => ({
                          ...d,
                          defaultTheme: e.target.value as DefaultThemePreference,
                        }))
                      }
                      className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                    >
                      <option value="os">تشخیص خودکار سیستم‌عامل (OS Preference)</option>
                      <option value="dark">حالت تاریک سینمایی (Dark Mode)</option>
                      <option value="light">حالت روشن تحریریه (Light Mode)</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-sm">فونت اصلی فارسی</label>
                    <select
                      value={seoDraft.fontFamily}
                      onChange={(e) => setSeoDraft((d) => ({ ...d, fontFamily: e.target.value }))}
                      className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                    >
                      <option>Vazirmatn (وزیرمتن - پیش‌فرض)</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-gutter-xs md:col-span-2">
                    <label className="font-label text-label-sm">عنوان سئو (Meta Title)</label>
                    <input
                      type="text"
                      value={seoDraft.seoTitle}
                      onChange={(e) => setSeoDraft((d) => ({ ...d, seoTitle: e.target.value }))}
                      className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs md:col-span-2">
                    <label className="font-label text-label-sm">توضیحات سئو (Meta Description)</label>
                    <textarea
                      rows={3}
                      value={seoDraft.seoDescription}
                      onChange={(e) => setSeoDraft((d) => ({ ...d, seoDescription: e.target.value }))}
                      className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                    />
                  </div>
                </div>

                <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
                  <div className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    اعضای ثبت‌شده در خبرنامه: <span className="font-mono text-light-primary dark:text-dark-primary tabular-nums">{data.subscribers.length}</span> نفر
                  </div>
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => {
                        onResetDefaults();
                        showToast('داده‌ها به حالت پیش‌فرض بازگردانی شد.');
                      }}
                      className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm cursor-pointer hover:border-light-error dark:hover:border-dark-error"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>بازنشانی پیش‌فرض‌ها</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveSeo}
                      className="btn-sheen px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                    >
                      ذخیره تنظیمات
                    </button>
                  </div>
                </div>
              </motion.section>
            )}

            {/* TAB 5: SECURITY / USERNAME & PASSWORD */}
            {activeTab === 'security' && (
              <motion.section
                key="tab-security"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="max-w-2xl p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-lg"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-headline text-title-lg">تغییر نام کاربری و رمز عبور پنل</h2>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      رمز عبور به‌صورت رمزنگاری‌شده (SHA-256) ذخیره می‌شود و از این پس برای ورود به پنل استفاده خواهد شد.
                    </p>
                  </div>
                  <ShieldCheck className="w-8 h-8 text-light-primary dark:text-dark-primary shrink-0" />
                </div>

                {data.adminAuth.isDefaultPassword && (
                  <div className="p-gutter-md rounded-md bg-light-surface dark:bg-dark-surface border border-warning/40 text-warning dark:text-dark-tertiary font-label text-label-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>رمز پیش‌فرض فعلی: <span className="font-mono" dir="ltr">admin / GamingWorld@2026</span></span>
                  </div>
                )}

                <form onSubmit={handleSaveSecurity} className="flex flex-col gap-gutter-md">
                  <div className="flex flex-col gap-1.5">
                    <label className="font-label text-label-sm">نام کاربری جدید</label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={secUsername}
                      onChange={(e) => setSecUsername(e.target.value)}
                      className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md text-left"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="font-label text-label-sm">رمز عبور فعلی (الزامی برای تایید هویت)</label>
                    <div className="relative">
                      <input
                        type={showSecPass ? 'text' : 'password'}
                        required
                        dir="ltr"
                        value={secCurrentPass}
                        onChange={(e) => setSecCurrentPass(e.target.value)}
                        placeholder="رمز عبور فعلی..."
                        className="w-full px-gutter-md pl-10 py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md text-left"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecPass((v) => !v)}
                        aria-label={showSecPass ? 'مخفی‌کردن' : 'نمایش'}
                        className="absolute left-3 top-2.5 text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer"
                      >
                        {showSecPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="flex flex-col gap-1.5">
                      <label className="font-label text-label-sm">رمز عبور جدید (اختیاری)</label>
                      <input
                        type={showSecPass ? 'text' : 'password'}
                        dir="ltr"
                        value={secNewPass}
                        onChange={(e) => setSecNewPass(e.target.value)}
                        placeholder="حداقل ۶ کاراکتر..."
                        className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md text-left"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="font-label text-label-sm">تکرار رمز عبور جدید</label>
                      <input
                        type={showSecPass ? 'text' : 'password'}
                        dir="ltr"
                        value={secConfirmPass}
                        onChange={(e) => setSecConfirmPass(e.target.value)}
                        placeholder="تکرار رمز جدید..."
                        className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md text-left"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {data.adminAuth.updatedAt
                        ? `آخرین به‌روزرسانی: ${data.adminAuth.updatedAt}`
                        : 'هنوز تغییری ثبت نشده است'}
                    </span>
                    <button
                      type="submit"
                      className="btn-sheen px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                    >
                      ذخیره اطلاعات ورود
                    </button>
                  </div>
                </form>
              </motion.section>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Article Modal */}
      <AnimatePresence>
        {postModalOpen && (
          <motion.div
            key="cms-post-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-dark-scrim/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-gutter-lg"
            onClick={() => setPostModalOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.92, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 18 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onSubmit={handleSavePost}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-lg bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-title-lg">
                  {editingArticleId ? 'ویرایش مطلب' : 'انتشار مطلب جدید'}
                </h3>
                <button
                  type="button"
                  onClick={() => setPostModalOpen(false)}
                  aria-label="بستن"
                  className="w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="عنوان خبر یا بررسی..."
                className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as ContentCategory)}
                  className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as ContentStatus)}
                  className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                >
                  <option value="published">منتشر شده</option>
                  <option value="draft">پیش‌نویس</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <input
                  type="text"
                  value={formAuthor}
                  onChange={(e) => setFormAuthor(e.target.value)}
                  placeholder="نویسنده"
                  className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                />
                <input
                  type="text"
                  value={formReadTime}
                  onChange={(e) => setFormReadTime(e.target.value)}
                  placeholder="زمان مطالعه"
                  className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                />
              </div>
              <select
                value={formImage}
                onChange={(e) => setFormImage(e.target.value)}
                className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              >
                {IMAGE_OPTIONS.map((opt) => (
                  <option key={opt.url} value={opt.url}>{opt.label}</option>
                ))}
              </select>
              <textarea
                rows={2}
                value={formSummary}
                onChange={(e) => setFormSummary(e.target.value)}
                placeholder="خلاصه کوتاه..."
                className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              />
              <textarea
                rows={4}
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                placeholder="متن کامل مقاله..."
                className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              />
              <button
                type="submit"
                className="btn-sheen px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
              >
                {editingArticleId ? 'ذخیره تغییرات' : 'انتشار در سایت'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Modal */}
      <AnimatePresence>
        {gameModalOpen && (
          <motion.div
            key="cms-game-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-dark-scrim/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-gutter-lg"
            onClick={() => setGameModalOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.92, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 18 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onSubmit={handleSaveGame}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-lg bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-title-lg">
                  {editingGameId ? 'ویرایش بازی' : 'افزودن بازی جدید'}
                </h3>
                <button
                  type="button"
                  onClick={() => setGameModalOpen(false)}
                  aria-label="بستن"
                  className="w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <input
                type="text"
                required
                value={gTitle}
                onChange={(e) => setGTitle(e.target.value)}
                placeholder="نام بازی (فارسی)..."
                className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              />
              <input
                type="text"
                value={gEnglishTitle}
                onChange={(e) => setGEnglishTitle(e.target.value)}
                placeholder="نام انگلیسی (برای جستجو)..."
                dir="ltr"
                className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md text-left"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <select
                  value={gGenre}
                  onChange={(e) => setGGenre(e.target.value as GameGenreKey)}
                  className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                >
                  {GENRE_OPTIONS.map((g) => (
                    <option key={g.key} value={g.key}>{g.label}</option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="10"
                  value={gScore}
                  onChange={(e) => setGScore(e.target.value)}
                  placeholder="امتیاز از ۱۰"
                  className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <input
                  type="text"
                  value={gPlatforms}
                  onChange={(e) => setGPlatforms(e.target.value)}
                  placeholder="پلتفرم‌ها (مثال: PS5 • Xbox • Steam)"
                  className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md"
                />
                <input
                  type="text"
                  value={gReleaseDate}
                  onChange={(e) => setGReleaseDate(e.target.value)}
                  placeholder="تاریخ انتشار"
                  className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                />
              </div>
              <input
                type="text"
                value={gDeveloper}
                onChange={(e) => setGDeveloper(e.target.value)}
                placeholder="استودیوی سازنده..."
                className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              />
              <select
                value={gImage}
                onChange={(e) => setGImage(e.target.value)}
                className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              >
                {IMAGE_OPTIONS.map((opt) => (
                  <option key={opt.url} value={opt.url}>{opt.label}</option>
                ))}
              </select>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gFeatured}
                  onChange={(e) => setGFeatured(e.target.checked)}
                  className="w-4 h-4 rounded accent-light-primary dark:accent-dark-primary"
                />
                <span className="font-label text-label-sm">نمایش در بخش بازی‌های برگزیده فصل</span>
              </label>
              <textarea
                rows={2}
                value={gSummary}
                onChange={(e) => setGSummary(e.target.value)}
                placeholder="معرفی کوتاه..."
                className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              />
              <textarea
                rows={3}
                value={gFullReview}
                onChange={(e) => setGFullReview(e.target.value)}
                placeholder="متن بررسی تخصصی..."
                className="px-gutter-md py-2 rounded bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              />
              <button
                type="submit"
                className="btn-sheen px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
              >
                {editingGameId ? 'ذخیره تغییرات بازی' : 'افزودن بازی'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
