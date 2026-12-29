import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  Gamepad2,
  Search,
  Sun,
  Moon,
  Sparkles,
  ArrowLeft,
  Play,
  ChevronDown,
  Menu,
  X,
  LayoutDashboard,
  Check,
  ArrowUp,
  Mail,
  MessageSquare,
  PlayCircle,
  Globe,
  Share2,
} from 'lucide-react';
import {
  IMAGES,
  type AppDataState,
  type AuraTone,
  type GameGenreKey,
} from '../data/initialData';
import { ResilientImage } from './ResilientImage';
import { MascotStage, type MascotMotionMode } from './MascotStage';
import { DetailModals, type ActiveModal } from './DetailModals';
import {
  AmbientParticles,
  AnimatedSectionHeading,
  FlipDigit,
  MagneticWrap,
  Reveal,
  ScrollProgressBar,
  SplitHeadline,
  TiltCard,
} from './MotionPrimitives';

interface HomepageViewProps {
  data: AppDataState;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenCms: () => void;
  onChangeAura: (tone: AuraTone) => void;
  onSubscribe: (email: string) => boolean;
}

const GENRE_FILTERS: { key: 'all' | GameGenreKey; label: string }[] = [
  { key: 'all', label: 'همه ژانرها' },
  { key: 'rpg', label: 'نقش‌آفرینی' },
  { key: 'scifi', label: 'علمی‌تخیلی' },
  { key: 'racing', label: 'مسابقه‌ای' },
  { key: 'indie', label: 'مستقل' },
];

const MOTION_PRESETS: { key: MascotMotionMode; label: string }[] = [
  { key: 'float', label: 'شناور آرام' },
  { key: 'energy', label: 'پالس انرژی' },
  { key: 'orbit', label: 'چرخشی سه‌بعدی' },
  { key: 'bounce', label: 'جهش تعاملی' },
];

const MARQUEE_ITEMS = [
  'Elden Ring — امتیاز ۹.۶',
  'God of War Ragnarök — PS5 & Steam',
  'Forza Horizon 5 — Xbox, Steam & PS5',
  'Cyberpunk 2077 — نسل نهم',
  'Ghost of Tsushima — PS5 & Steam',
  'DOOM: The Dark Ages — اکشن مورد انتظار',
  'Hollow Knight — مستقل برتر',
  'Hades II — ویژه استیم',
  'Starfield — Xbox & Steam',
];

export function HomepageView({
  data,
  isDark,
  onToggleTheme,
  onOpenCms,
  onChangeAura,
  onSubscribe,
}: HomepageViewProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'score' | 'newest'>('score');
  const [genreFilter, setGenreFilter] = useState<'all' | GameGenreKey>('all');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'saved' | 'exists'>('idle');
  const [mascotMode, setMascotMode] = useState<MascotMotionMode>('float');
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const [footerToast, setFooterToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Scroll-linked Hero Parallax
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroBgY = useTransform(heroScroll, [0, 1], ['0%', '24%']);
  const heroBgScale = useTransform(heroScroll, [0, 1], [1, 1.1]);
  const heroTextY = useTransform(heroScroll, [0, 1], ['0%', '16%']);
  const heroTextOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.25]);
  const heroMascotY = useTransform(heroScroll, [0, 1], ['0%', '-12%']);

  // Live countdown timer for Project Titan
  const [countdownSeconds, setCountdownSeconds] = useState(42 * 86400 + 18 * 3600 + 35 * 60 + 20);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdownSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Track scroll position for sticky header elevation & back-to-top button
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 18);
      setShowBackToTop(y > 520);
      if (y < 240) {
        setActiveSection('');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Highlight active navigation section while scrolling
  useEffect(() => {
    const sectionIds = ['news', 'featured', 'explorer', 'reviews', 'trailers', 'mascot-lab'];
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!sections.length || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(`#${visible[0].target.id}`);
        }
      },
      {
        rootMargin: '-22% 0px -55% 0px',
        threshold: [0.15, 0.35, 0.6],
      },
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  // Clean up toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (message: string) => {
    setFooterToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setFooterToast(null);
    }, 3000);
  };

  const handleQuickSearch = () => {
    setMobileMenuOpen(false);
    const explorer = document.getElementById('explorer');
    if (explorer) {
      explorer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.setTimeout(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    }, 450);
  };

  const handleShareMagazine = async () => {
    const shareUrl = window.location.href.split('#')[0];
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('نشانی مجله دنیای بازی با موفقیت کپی شد.');
        return;
      }
    } catch {
      // Fallback below
    }
    showToast('لینک مجله آماده اشتراک‌گذاری است.');
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cdDays = Math.floor(countdownSeconds / 86400);
  const cdHours = Math.floor((countdownSeconds % 86400) / 3600);
  const cdMins = Math.floor((countdownSeconds % 3600) / 60);
  const cdSecs = countdownSeconds % 60;

  // Published articles only on homepage
  const publishedArticles = useMemo(
    () => data.articles.filter((a) => a.status === 'published'),
    [data.articles],
  );
  const leadArticle = publishedArticles.find((a) => a.featuredLead) || publishedArticles[0];
  const secondaryArticles = publishedArticles
    .filter((a) => a.id !== leadArticle?.id)
    .slice(0, 2);
  const extraArticles = publishedArticles
    .filter((a) => a.id !== leadArticle?.id)
    .slice(2, 5);

  const featuredGames = useMemo(
    () => data.games.filter((g) => g.featured).slice(0, 3),
    [data.games],
  );

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = data.games.filter((g) => {
      const matchQuery =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.englishTitle.toLowerCase().includes(q) ||
        g.shortTitle.toLowerCase().includes(q) ||
        g.genreLabel.toLowerCase().includes(q);
      const matchGenre = genreFilter === 'all' || g.genre === genreFilter;
      const matchPlatform = platformFilter === 'all' || g.platforms.includes(platformFilter);
      return matchQuery && matchGenre && matchPlatform;
    });

    return [...list].sort((a, b) =>
      sortBy === 'score' ? b.score - a.score : b.releaseOrder - a.releaseOrder,
    );
  }, [data.games, searchQuery, genreFilter, platformFilter, sortBy]);

  const handleNewsletterSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!trimmed) return;
    const added = onSubscribe(trimmed);
    setNewsletterStatus(added ? 'saved' : 'exists');
    if (added) {
      setNewsletterEmail('');
      showToast('عضویت شما در خبرنامه هفتگی با موفقیت ثبت شد.');
    }
    window.setTimeout(() => setNewsletterStatus('idle'), 3500);
  };

  const navItems = [
    { href: '#news', label: 'اخبار' },
    { href: '#featured', label: 'بازی‌های برگزیده' },
    { href: '#explorer', label: 'کاوشگر بازی' },
    { href: '#reviews', label: 'بررسی‌ها' },
    { href: '#trailers', label: 'تریلرها' },
    { href: '#mascot-lab', label: 'کاراکتر سه‌بعدی' },
  ];

  return (
    <div className="min-h-dvh bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body transition-colors duration-300 overflow-x-clip">
      {/* Scroll Progress Reading Bar */}
      <ScrollProgressBar />

      {/* Sticky Header */}
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          isScrolled
            ? 'border-light-outline-variant/90 dark:border-dark-outline-variant/90 bg-light-surface/92 dark:bg-dark-surface/92 backdrop-blur-xl shadow-md shadow-black/5 dark:shadow-black/30'
            : 'border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface/80 dark:bg-dark-surface/80 backdrop-blur-md'
        }`}
      >
        <div
          className={`max-w-7xl mx-auto px-4 sm:px-gutter-lg flex items-center justify-between gap-gutter-md transition-all duration-300 ${
            isScrolled ? 'h-[72px]' : 'h-20'
          }`}
        >
          <a
            href="#hero"
            onClick={() => setActiveSection('')}
            className="flex items-center gap-3 group shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          >
            <motion.div
              whileHover={{ rotate: -8, scale: 1.07 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 360, damping: 18 }}
              className="w-10 h-10 rounded-xl bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary shadow-sm ring-1 ring-black/5 dark:ring-white/10 group-hover:shadow-md transition-shadow"
            >
              <Gamepad2 className="w-5 h-5" />
            </motion.div>
            <div className="flex flex-col">
              <span className="font-headline text-title-lg leading-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                دنیای بازی
              </span>
              <span className="font-mono text-[10px] leading-tight text-light-primary dark:text-dark-primary tracking-[0.14em] whitespace-nowrap">
                GAMING WORLD
              </span>
            </div>
          </a>

          <nav
            className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-light-surface-container-low/85 dark:bg-dark-surface-container-low/85 border border-light-outline-variant/75 dark:border-dark-outline-variant/75"
            aria-label="منوی اصلی"
          >
            {navItems.map((item) => {
              const isActive = activeSection === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setActiveSection(item.href)}
                  className={`relative px-3.5 py-2 rounded-full font-label text-label-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                    isActive
                      ? 'text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="header-active-nav"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-light-surface dark:bg-dark-surface-container shadow-sm border border-light-outline-variant/80 dark:border-dark-outline-variant/80"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.93 }}
              type="button"
              onClick={handleQuickSearch}
              aria-label="جستجو در بازی‌ها"
              title="جستجو در بازی‌ها"
              className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <Search className="w-[18px] h-[18px]" />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              title={isDark ? 'حالت روشن' : 'حالت تاریک'}
              className="inline-flex items-center gap-1.5 px-3 h-10 rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary/60 dark:hover:border-dark-primary/60 hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap shrink-0 cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={isDark ? 'sun' : 'moon'}
                  initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-flex"
                >
                  {isDark ? (
                    <Sun className="w-4 h-4 text-dark-primary" />
                  ) : (
                    <Moon className="w-4 h-4 text-light-primary" />
                  )}
                </motion.span>
              </AnimatePresence>
              <span className="font-label text-label-sm hidden xl:inline">
                {isDark ? 'روشن' : 'تاریک'}
              </span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onOpenCms}
              aria-label="پنل مدیریت محتوا"
              className="btn-sheen inline-flex items-center gap-1.5 px-3.5 sm:px-4 h-10 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="font-label text-label-sm hidden sm:inline">پنل مدیریت</span>
            </motion.button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'بستن منو' : 'باز کردن منوی موبایل'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={mobileMenuOpen ? 'close' : 'menu'}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>

        {/* Animated Mobile Nav Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden overflow-hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface/98 dark:bg-dark-surface/98 backdrop-blur-xl shadow-lg"
              aria-label="منوی موبایل"
            >
              <div className="px-4 py-4 flex flex-col gap-1.5">
                {navItems.map((item, idx) => {
                  const isActive = activeSection === item.href;
                  return (
                    <motion.a
                      key={item.href}
                      href={item.href}
                      initial={{ x: 16, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: idx * 0.035 }}
                      onClick={() => {
                        setActiveSection(item.href);
                        setMobileMenuOpen(false);
                      }}
                      className={`px-3.5 py-2.5 rounded-xl font-label text-label-lg flex items-center justify-between transition-colors ${
                        isActive
                          ? 'bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                          : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ArrowLeft className="w-4 h-4 opacity-50" />
                    </motion.a>
                  );
                })}
                <div className="mt-2 pt-3 border-t border-light-outline-variant/80 dark:border-dark-outline-variant/80 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleQuickSearch}
                    className="h-11 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Search className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                    <span>جستجوی بازی</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onToggleTheme();
                    }}
                    className="h-11 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isDark ? (
                      <>
                        <Sun className="w-4 h-4 text-dark-primary" />
                        <span>حالت روشن</span>
                      </>
                    ) : (
                      <>
                        <Moon className="w-4 h-4 text-light-primary" />
                        <span>حالت تاریک</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </motion.header>

      <main>
        {/* SECTION 01: HERO / GAMING INTRO */}
        <section
          id="hero"
          ref={heroRef}
          className="relative overflow-hidden border-b border-light-outline-variant dark:border-dark-outline-variant"
        >
          {/* Parallax Hero Backdrop */}
          <motion.div
            style={{ y: heroBgY, scale: heroBgScale }}
            className="absolute inset-0 z-0 will-change-transform"
          >
            <ResilientImage
              src={IMAGES.heroBg}
              alt="پس‌زمینه سینمایی دنیای بازی"
              loading="eager"
              fetchPriority="high"
              className="w-full h-full object-cover object-center opacity-40 dark:opacity-50 ken-burns-anim transition-opacity duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-light-surface via-light-surface/72 to-light-surface/28 dark:from-dark-surface dark:via-dark-surface/75 dark:to-dark-surface/40" />
          </motion.div>

          {/* Ambient Floating Particles */}
          <AmbientParticles />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-gutter-lg pt-6 sm:pt-gutter-xl pb-12 sm:pb-section grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-xl items-center">
            <motion.div
              style={{ y: heroTextY, opacity: heroTextOpacity }}
              className="lg:col-span-7 flex flex-col gap-gutter-lg will-change-transform"
            >
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-wrap items-center gap-gutter-sm"
              >
                <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-label text-label-sm">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isDark ? 'نسخه تعاملی ۲۰۲۶' : 'نسخه تحریریه روشن ۲۰۲۶'}</span>
                </span>
                <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary">
                  {isDark ? 'ISSUE #148 // PERSIAN EDITION' : 'ISSUE #148 // EDITORIAL LIGHT'}
                </span>
              </motion.div>

              {/* Kinetic Word-by-Word Masked Headline */}
              <SplitHeadline
                text={data.mascotHero.heroHeadline}
                className="font-display text-display-xl-mobile md:text-display-xl text-light-on-surface dark:text-dark-on-surface text-balance"
              />

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.42, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty"
              >
                {data.mascotHero.heroDescription}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.56, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-gutter-md"
              >
                <MagneticWrap strength={0.22} className="w-full sm:w-auto">
                  <motion.a
                    whileHover={{ scale: 1.03, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    href="#explorer"
                    className="btn-sheen w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap shadow-md hover:shadow-lg transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                  >
                    <span>کشف دنیای بازی</span>
                    <ArrowLeft className="w-4 h-4" />
                  </motion.a>
                </MagneticWrap>
                <MagneticWrap strength={0.18} className="w-full sm:w-auto">
                  <motion.button
                    whileHover={{ scale: 1.03, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setActiveModal({ type: 'trailer', item: data.trailers[0] })}
                    className="btn-sheen w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-xl bg-light-surface-container-high/95 dark:bg-dark-surface-container-high/95 text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg hover:border-light-primary/60 dark:hover:border-dark-primary/60 hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-bright shadow-sm hover:shadow-md transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>تماشای تریلر ویژه</span>
                  </motion.button>
                </MagneticWrap>
              </motion.div>

              {/* Featured Hero News Strip */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.72, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="mt-gutter-md p-gutter-md rounded-xl bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/90 border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md hover:border-light-primary/60 dark:hover:border-dark-primary/60 transition-colors shadow-sm"
              >
                <div className="flex items-center gap-gutter-md">
                  <span className="shrink-0 px-3 py-1 rounded-lg bg-light-primary/15 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-label text-label-sm">
                    خبر ویژه
                  </span>
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {data.mascotHero.breakingNews}
                  </p>
                </div>
                <a
                  href="#news"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm text-light-primary dark:text-dark-primary hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary transition-colors whitespace-nowrap self-start sm:self-center"
                >
                  <span>مطالعه خبر</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </a>
              </motion.div>
            </motion.div>

            {/* Signature Animated 3D Mascot Stage with Parallax */}
            <motion.div
              style={{ y: heroMascotY }}
              initial={{ opacity: 0, scale: 0.85, rotateY: -18 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0 }}
              transition={{ duration: 0.9, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 will-change-transform"
            >
              <MascotStage
                floatingIdle={data.mascotHero.floatingIdle}
                mouseParallax={data.mascotHero.mouseParallax}
                themeLighting={data.mascotHero.themeLighting}
                auraTone={data.mascotHero.auraTone}
                motionMode={mascotMode}
                size="hero"
                showHintBadge
              />
            </motion.div>
          </div>

          <div className="relative z-10 pb-gutter-lg flex justify-center">
            <a
              href="#news"
              className="scroll-bounce-anim inline-flex flex-col items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              <span className="font-label text-label-sm">اسکرول به فصل بعدی</span>
              <ChevronDown className="w-6 h-6" />
            </a>
          </div>
        </section>

        {/* Infinite Kinetic Marquee Ribbon */}
        <div
          className="overflow-hidden border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low py-3 select-none"
          aria-hidden="true"
        >
          <div className="marquee-track items-center gap-10">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-10 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap"
              >
                <span className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                  {item}
                </span>
                <span className="text-light-primary dark:text-dark-primary font-mono">•</span>
              </span>
            ))}
          </div>
        </div>

        {/* SECTION 02: LATEST GAMING NEWS */}
        <section id="news" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-gutter-lg py-section">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
            <AnimatedSectionHeading
              kicker="02 // EDITORIAL NEWS"
              title="آخرین اخبار و گزارش‌ها"
            />
            <a
              href="#explorer"
              className="min-h-[40px] px-4 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low font-label text-label-sm text-light-primary dark:text-dark-primary inline-flex items-center gap-2 hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 transition-colors"
            >
              <span>آرشیو کامل اخبار</span>
              <ArrowLeft className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
            {leadArticle && (
              <Reveal direction="up" className="lg:col-span-7">
                <TiltCard
                  maxTilt={4}
                  onClick={() => setActiveModal({ type: 'article', item: leadArticle })}
                  className="h-full group cursor-pointer rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between shadow-sm dark:shadow-none hover:border-light-primary/60 dark:hover:border-dark-primary/60 transition-colors"
                >
                  <div className="relative overflow-hidden aspect-[616/353] w-full img-frame-sheen">
                    <ResilientImage
                      src={leadArticle.image}
                      alt={leadArticle.title}
                      motionVariant="pan-right"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                    />
                    <span className="absolute top-3 right-3 sm:top-gutter-md sm:right-gutter-md z-10 px-gutter-md py-1 rounded-full bg-light-surface/95 dark:bg-dark-surface/95 text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm">
                      {leadArticle.category}
                    </span>
                  </div>
                  <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                    <div className="flex items-center gap-gutter-md text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                      <span>{leadArticle.date}</span>
                      <span>•</span>
                      <span>زمان مطالعه: {leadArticle.readTime}</span>
                    </div>
                    <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                      {leadArticle.title}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                      {leadArticle.summary}
                    </p>
                  </div>
                </TiltCard>
              </Reveal>
            )}

            <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
              {secondaryArticles.map((art, idx) => {
                const badgeClass =
                  art.tone === 'tertiary'
                    ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
                    : art.tone === 'secondary'
                      ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                      : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary';

                return (
                  <Reveal key={art.id} delay={0.12 + idx * 0.1} direction="left" className="flex-1">
                    <TiltCard
                      maxTilt={5}
                      onClick={() => setActiveModal({ type: 'article', item: art })}
                      className="h-full group cursor-pointer rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 sm:grid-cols-5 shadow-sm dark:shadow-none hover:border-light-primary/60 dark:hover:border-dark-primary/60 transition-colors"
                    >
                      <div className="sm:col-span-2 overflow-hidden aspect-[616/353] sm:aspect-auto sm:h-full sm:min-h-[156px] img-frame-sheen">
                        <ResilientImage
                          src={art.image}
                          alt={art.title}
                          motionVariant={idx % 2 === 0 ? 'pan-left' : 'breathe'}
                          animationDelay={`${idx * -3.2}s`}
                          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                        />
                      </div>
                      <div className="sm:col-span-3 p-gutter-md flex flex-col justify-between gap-gutter-sm">
                        <span
                          className={`self-start px-gutter-sm py-1 rounded-full font-label text-label-sm ${badgeClass}`}
                        >
                          {art.category}
                        </span>
                        <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                          {art.title}
                        </h3>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {art.date}
                        </span>
                      </div>
                    </TiltCard>
                  </Reveal>
                );
              })}
            </div>
          </div>

          {extraArticles.length > 0 && (
            <div className="mt-gutter-lg grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              {extraArticles.map((art, idx) => (
                <Reveal key={art.id} delay={idx * 0.08}>
                  <TiltCard
                    maxTilt={5}
                    onClick={() => setActiveModal({ type: 'article', item: art })}
                    className="h-full group cursor-pointer rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between hover:border-light-primary dark:hover:border-dark-primary transition-colors shadow-sm dark:shadow-none"
                  >
                    <div className="relative aspect-[616/353] w-full overflow-hidden img-frame-sheen">
                      <ResilientImage
                        src={art.image}
                        alt={art.title}
                        motionVariant={(['pan-right', 'breathe', 'pan-left'] as const)[idx % 3]}
                        animationDelay={`${idx * -2.9}s`}
                        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>
                    <div className="p-gutter-md flex flex-col justify-between gap-gutter-sm flex-1">
                      <div className="flex items-center justify-between text-label-sm font-label">
                        <span className="text-light-primary dark:text-dark-primary">{art.category}</span>
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {art.date}
                        </span>
                      </div>
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                        {art.title}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                        {art.summary}
                      </p>
                    </div>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          )}
        </section>

        {/* SECTION 03: FEATURED GAMES */}
        <section
          id="featured"
          className="scroll-mt-24 bg-light-surface-container-low dark:bg-dark-surface-container-low border-y border-light-outline-variant dark:border-dark-outline-variant py-section"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg">
            <AnimatedSectionHeading
              kicker="03 // FEATURED GAMES"
              title="بازی‌های برگزیده فصل"
              className="mb-gutter-xl"
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {featuredGames.map((game, idx) => (
                <Reveal key={game.id} delay={idx * 0.12}>
                  <TiltCard
                    maxTilt={6}
                    className="h-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between shadow-sm dark:shadow-none group"
                  >
                    <div className="relative aspect-[616/353] w-full overflow-hidden img-frame-sheen">
                      <ResilientImage
                        src={game.image}
                        alt={game.title}
                        motionVariant={(['drift', 'pan-right', 'pan-left'] as const)[idx % 3]}
                        animationDelay={`${idx * -4.1}s`}
                        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-112"
                      />
                      <div className="absolute top-3 left-3 sm:top-gutter-md sm:left-gutter-md z-10 px-gutter-sm py-1 rounded bg-light-surface/95 dark:bg-dark-surface/90 font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums shadow-sm">
                        {game.score.toFixed(1)} / 10
                      </div>
                    </div>
                    <div className="p-gutter-lg flex flex-col gap-gutter-sm flex-1">
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        <span className="px-gutter-sm py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {game.genreLabel}
                        </span>
                        <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                          {game.platformText}
                        </span>
                      </div>
                      <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                        {game.title}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {game.summary}
                      </p>
                    </div>
                    <div className="px-gutter-lg pb-gutter-lg relative z-30">
                      <motion.button
                        whileHover={{ scale: 1.02, y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() => setActiveModal({ type: 'game', item: game })}
                        className="btn-sheen min-h-[44px] w-full py-2.5 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer shadow-sm hover:shadow-md transition-shadow inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                      >
                        <span>جزئیات و بررسی بازی</span>
                        <ArrowLeft className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 04: GAME EXPLORER */}
        <section id="explorer" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-gutter-lg py-section">
          <div className="flex flex-col gap-gutter-lg mb-gutter-xl">
            <AnimatedSectionHeading
              kicker="04 // GAME DISCOVERY"
              title="کاوشگر هوشمند بازی‌ها"
            />

            <Reveal>
              <div className="p-gutter-lg rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-center">
                  <div className="md:col-span-6 relative">
                    <input
                      id="game-search-input"
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="جستجوی نام بازی به فارسی یا انگلیسی..."
                      className="w-full min-h-[44px] pr-10 pl-10 py-2.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary transition-shadow"
                    />
                    <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none" />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          searchInputRef.current?.focus();
                        }}
                        aria-label="پاک کردن جستجو"
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-primary/15 dark:hover:bg-dark-primary/20 flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="md:col-span-3">
                    <select
                      value={platformFilter}
                      onChange={(e) => setPlatformFilter(e.target.value)}
                      aria-label="فیلتر پلتفرم"
                      className="w-full min-h-[44px] py-2.5 px-gutter-md rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                    >
                      <option value="all">همه پلتفرم‌ها</option>
                      <option value="PS5">PlayStation (PS5)</option>
                      <option value="Xbox">Xbox Series X|S</option>
                      <option value="Steam">Steam (PC)</option>
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'score' | 'newest')}
                      aria-label="مرتب‌سازی"
                      className="w-full min-h-[44px] py-2.5 px-gutter-md rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                    >
                      <option value="score">بالاترین امتیاز</option>
                      <option value="newest">جدیدترین انتشار</option>
                    </select>
                  </div>
                </div>

                {/* Shared-Element Sliding Filter Pills */}
                <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="فیلتر ژانر">
                  {GENRE_FILTERS.map((gf) => {
                    const active = genreFilter === gf.key;
                    return (
                      <button
                        key={gf.key}
                        type="button"
                        onClick={() => setGenreFilter(gf.key)}
                        className={`relative px-gutter-md py-1.5 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                          active
                            ? 'text-light-on-primary dark:text-dark-on-primary'
                            : 'text-light-on-surface dark:text-dark-on-surface bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="genre-active-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-light-primary dark:bg-dark-primary -z-0"
                          />
                        )}
                        <span className="relative z-10">{gf.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </Reveal>
          </div>

          <AnimatePresence mode="popLayout">
            {filteredGames.length === 0 ? (
              <motion.div
                key="empty-games"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md"
              >
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  بازی منطبق با فیلترهای انتخابی پیدا نشد.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPlatformFilter('all');
                    setGenreFilter('all');
                  }}
                  className="min-h-[42px] px-gutter-lg py-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shadow-sm hover:shadow-md transition-shadow cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                >
                  پاک‌کردن فیلترها
                </button>
              </motion.div>
            ) : (
              <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
                <AnimatePresence mode="popLayout">
                  {filteredGames.map((game, idx) => (
                    <motion.div
                      key={game.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.88 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                    >
                      <TiltCard
                        maxTilt={7}
                        onClick={() => setActiveModal({ type: 'game', item: game })}
                        className="h-full group cursor-pointer rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                      >
                        <div className="aspect-[616/353] w-full overflow-hidden img-frame-sheen">
                          <ResilientImage
                            src={game.image}
                            alt={game.shortTitle}
                            motionVariant={
                              (['breathe', 'pan-left', 'pan-right', 'drift'] as const)[idx % 4]
                            }
                            animationDelay={`${idx * -2.6}s`}
                            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-112"
                          />
                        </div>
                        <div className="p-gutter-md flex flex-col gap-gutter-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                              {game.genreLabel}
                            </span>
                            <span className="font-mono text-mono-md tabular-nums">
                              {game.score.toFixed(1)}
                            </span>
                          </div>
                          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {game.shortTitle}
                          </h3>
                          <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {game.platformText}
                          </span>
                        </div>
                      </TiltCard>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* SECTION 05: UPCOMING GAMES */}
        <section id="upcoming" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-gutter-lg pb-section">
          <Reveal direction="none">
            <div className="relative min-h-[340px] sm:min-h-[380px] lg:min-h-[440px] rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-dark-surface-container flex flex-col justify-end shadow-md dark:shadow-none">
              <ResilientImage
                src={data.upcomingShowcase.image}
                alt={data.upcomingShowcase.title}
                className="absolute inset-0 w-full h-full object-cover object-center opacity-75 dark:opacity-65 ken-burns-anim"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-dark-surface/95 via-dark-surface/60 to-dark-surface/15" />
              <div className="relative z-10 p-5 sm:p-8 lg:p-10 flex flex-col justify-end gap-4 sm:gap-gutter-md">
                <span className="self-start px-gutter-md py-1 rounded-full bg-dark-secondary-container text-dark-on-secondary-container font-label text-label-sm">
                  {data.upcomingShowcase.badge}
                </span>
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 lg:gap-gutter-lg">
                  <div className="min-w-0">
                    <h2 className="font-display text-display-lg-mobile md:text-display-lg text-dark-on-surface text-balance">
                      {data.upcomingShowcase.title}
                    </h2>
                    <p className="font-body text-body-md sm:text-body-lg text-dark-on-surface-variant mt-gutter-xs">
                      پلتفرم‌ها: {data.upcomingShowcase.platforms} | تاریخ انتشار: {data.upcomingShowcase.releaseDate}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-gutter-md bg-dark-surface/85 backdrop-blur-md px-3.5 sm:px-gutter-lg py-3 sm:py-gutter-md rounded-md border border-dark-outline-variant self-start lg:self-auto shrink-0">
                    <FlipDigit value={String(cdDays).padStart(2, '0')} label="روز" />
                    <span className="text-dark-on-surface-variant">:</span>
                    <FlipDigit value={String(cdHours).padStart(2, '0')} label="ساعت" />
                    <span className="text-dark-on-surface-variant">:</span>
                    <FlipDigit value={String(cdMins).padStart(2, '0')} label="دقیقه" />
                    <span className="text-dark-on-surface-variant hidden sm:inline">:</span>
                    <div className="hidden sm:block">
                      <FlipDigit value={String(cdSecs).padStart(2, '0')} label="ثانیه" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* SECTION 06: CINEMATIC REVIEWS */}
        <section
          id="reviews"
          className="scroll-mt-24 bg-light-surface-container-low dark:bg-dark-surface-container-low border-y border-light-outline-variant dark:border-dark-outline-variant py-section"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg">
            <AnimatedSectionHeading
              kicker="06 // CINEMATIC REVIEWS"
              title="نقد و بررسی تخصصی"
              className="mb-gutter-xl"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
              <Reveal direction="right" className="lg:col-span-6">
                <TiltCard
                  maxTilt={5}
                  className="relative rounded-lg border border-light-outline-variant dark:border-dark-outline-variant shadow-sm dark:shadow-none group"
                >
                  <div className="relative aspect-[616/353] w-full overflow-hidden rounded-lg img-frame-sheen">
                    <ResilientImage
                      src={data.reviewSpotlight.image}
                      alt={data.reviewSpotlight.title}
                      motionVariant="pan-right"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <div className="absolute bottom-3 right-3 sm:bottom-gutter-md sm:right-gutter-md px-3.5 py-2 sm:px-gutter-lg sm:py-gutter-md rounded-md bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-sm border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2.5 sm:gap-gutter-md z-30 max-w-[calc(100%-24px)]">
                    <span className="font-display text-headline-md sm:text-headline-lg text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                      {data.reviewSpotlight.score.toFixed(1)}
                    </span>
                    <div className="min-w-0">
                      <span className="block font-label text-label-sm sm:text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                        {data.reviewSpotlight.verdict}
                      </span>
                      <span className="font-label text-[11px] sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate block">
                        منتقد: {data.reviewSpotlight.critic}
                      </span>
                    </div>
                  </div>
                </TiltCard>
              </Reveal>

              <Reveal direction="left" delay={0.12} className="lg:col-span-6 flex flex-col gap-gutter-lg">
                <h3 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                  {data.reviewSpotlight.title}
                </h3>
                <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  {data.reviewSpotlight.summary}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <motion.div
                    whileHover={{ y: -3 }}
                    className="p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                  >
                    <span className="font-label text-label-lg text-light-secondary dark:text-dark-primary block mb-gutter-xs">
                      نقاط قوت
                    </span>
                    <ul className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant space-y-1">
                      {data.reviewSpotlight.pros.map((pro, i) => (
                        <li key={i}>• {pro}</li>
                      ))}
                    </ul>
                  </motion.div>
                  <motion.div
                    whileHover={{ y: -3 }}
                    className="p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                  >
                    <span className="font-label text-label-lg text-light-error dark:text-dark-error block mb-gutter-xs">
                      نقاط ضعف
                    </span>
                    <ul className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant space-y-1">
                      {data.reviewSpotlight.cons.map((con, i) => (
                        <li key={i}>• {con}</li>
                      ))}
                    </ul>
                  </motion.div>
                </div>
                <div>
                  <MagneticWrap strength={0.18}>
                    <motion.button
                      whileHover={{ scale: 1.03, y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => setActiveModal({ type: 'review', item: data.reviewSpotlight })}
                      className="btn-sheen min-h-[46px] px-7 py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer shadow-md hover:shadow-lg transition-shadow inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                    >
                      <span>مطالعه بررسی کامل</span>
                      <ArrowLeft className="w-4 h-4" />
                    </motion.button>
                  </MagneticWrap>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* SECTION 07: TRAILERS GALLERY */}
        <section id="trailers" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-gutter-lg py-section">
          <AnimatedSectionHeading
            kicker="07 // TRAILERS GALLERY"
            title="گالری تریلرهای سینمایی"
            className="mb-gutter-xl"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {data.trailers.map((tr, idx) => (
              <Reveal key={tr.id} delay={idx * 0.1}>
                <TiltCard
                  maxTilt={6}
                  onClick={() => setActiveModal({ type: 'trailer', item: tr })}
                  className="h-full group text-right rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                >
                  <div className="relative aspect-[616/353] w-full overflow-hidden img-frame-sheen">
                    <ResilientImage
                      src={tr.image}
                      alt={tr.title}
                      motionVariant={(['pan-left', 'breathe', 'pan-right'] as const)[idx % 3]}
                      animationDelay={`${idx * -3.5}s`}
                      className="w-full h-full object-cover object-center group-hover:scale-112 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/15 transition-colors">
                      <motion.span
                        whileHover={{ scale: 1.15 }}
                        className="w-14 h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shadow-lg"
                      >
                        <Play className="w-6 h-6 fill-current mr-[-2px]" />
                      </motion.span>
                    </div>
                  </div>
                  <div className="p-gutter-md">
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {tr.title}
                    </h3>
                    <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {tr.duration} • {tr.tag}
                    </span>
                  </div>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </section>

        {/* SECTION 08: GAMING CHARACTER INTERACTION */}
        <section
          id="mascot-lab"
          className="scroll-mt-24 bg-light-surface-container-low dark:bg-dark-surface-container-low border-y border-light-outline-variant dark:border-dark-outline-variant py-section overflow-hidden"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <Reveal direction="right" className="lg:col-span-6 flex flex-col gap-gutter-md">
              <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary">
                08 // SIGNATURE 3D MASCOT
              </span>
              <h2 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
                همراه تعاملی شما در دنیای بازی
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isDark
                  ? 'کاراکتر سه‌بعدی دنیای بازی به حرکت نشانگر، اسکرول صفحه، کلیک مستقیم و تغییر تم واکنش نشان می‌دهد. نورپردازی و نوع انیمیشن را همین‌جا آزمایش کنید.'
                  : 'کاراکتر سه‌بعدی دنیای بازی در حالت روشن با نورپردازی گرم تحریریه و سایه‌های نرم هماهنگ می‌شود تا هویت بصری مجله در هر دو حالت حفظ شود.'}
              </p>

              {/* Aura controls */}
              <div className="flex flex-wrap gap-2.5 pt-gutter-sm">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={() => onChangeAura('primary')}
                  className={`min-h-[40px] px-4 py-2 rounded-xl font-label text-label-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                    data.mascotHero.auraTone === 'primary'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                      : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary/60 dark:hover:border-dark-primary/60'
                  }`}
                >
                  نورپردازی اصلی
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={() => onChangeAura('tertiary')}
                  className={`min-h-[40px] px-4 py-2 rounded-xl font-label text-label-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                    data.mascotHero.auraTone === 'tertiary'
                      ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container shadow-sm'
                      : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary/60 dark:hover:border-dark-primary/60'
                  }`}
                >
                  نورپردازی گرم / بنفش
                </motion.button>
              </div>

              {/* Mascot Motion Preset Selector */}
              <div className="pt-2 flex flex-col gap-2.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  حالت حرکت کاراکتر (روی کاراکتر کلیک کنید تا بچرخد):
                </span>
                <div className="flex flex-wrap gap-2">
                  {MOTION_PRESETS.map((preset) => {
                    const active = mascotMode === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => setMascotMode(preset.key)}
                        className={`relative min-h-[38px] px-4 py-1.5 rounded-xl font-label text-label-sm cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                          active
                            ? 'text-light-on-primary dark:text-dark-on-primary shadow-sm'
                            : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="mascot-mode-pill"
                            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                            className="absolute inset-0 rounded-xl bg-light-primary dark:bg-dark-primary -z-0"
                          />
                        )}
                        <span className="relative z-10">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </Reveal>

            <Reveal direction="left" delay={0.1} className="lg:col-span-6">
              <MascotStage
                floatingIdle={data.mascotHero.floatingIdle}
                mouseParallax={data.mascotHero.mouseParallax}
                themeLighting={data.mascotHero.themeLighting}
                auraTone={data.mascotHero.auraTone}
                motionMode={mascotMode}
                size="lab"
              />
            </Reveal>
          </div>
        </section>

        {/* SECTION 09: EDITOR'S CHOICE */}
        <section id="editors-choice" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-gutter-lg py-section">
          <AnimatedSectionHeading
            kicker="09 // EDITOR'S CHOICE"
            title="انتخاب سردبیر"
            className="mb-gutter-xl"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {data.editorialPicks.map((pick, idx) => (
              <Reveal key={pick.id} delay={idx * 0.1}>
                <TiltCard
                  maxTilt={6}
                  onClick={() => setActiveModal({ type: 'pick', item: pick })}
                  className="h-full group cursor-pointer rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between transition-colors hover:border-light-primary dark:hover:border-dark-primary shadow-sm dark:shadow-none"
                >
                  <div className="relative aspect-[616/353] w-full overflow-hidden img-frame-sheen">
                    <ResilientImage
                      src={pick.image}
                      alt={pick.title}
                      motionVariant={(['drift', 'pan-left', 'breathe'] as const)[idx % 3]}
                      animationDelay={`${idx * -3.1}s`}
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <div className="p-gutter-lg flex flex-col gap-gutter-sm flex-1">
                    <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                      {pick.category}
                    </span>
                    <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      {pick.title}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {pick.summary}
                    </p>
                  </div>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </section>
      </main>

      {/* SECTION 10: EDITORIAL FOOTER */}
      <footer className="relative bg-light-surface-container dark:bg-dark-surface-container-lowest border-t border-light-outline-variant dark:border-dark-outline-variant pt-16 pb-10 overflow-hidden">
        {/* Subtle top accent gradient line */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-px bg-gradient-to-l from-transparent via-light-primary/60 dark:via-dark-primary/60 to-transparent"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Column 1: Brand & Community */}
          <div className="sm:col-span-2 lg:col-span-4 flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <motion.div
                whileHover={{ rotate: 10, scale: 1.08 }}
                transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                className="shrink-0 w-[76px] h-[76px] rounded-2xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-1 shadow-sm flex items-center justify-center"
              >
                <ResilientImage
                  src={IMAGES.mascot}
                  alt="نماد دنیای بازی"
                  className="w-full h-full object-contain mascot-float-anim drop-shadow-md"
                  transparentFallback
                />
              </motion.div>
              <div>
                <span className="font-display text-headline-md text-light-on-surface dark:text-dark-on-surface block leading-tight">
                  دنیای بازی
                </span>
                <span className="font-mono text-[11px] tracking-[0.16em] text-light-primary dark:text-dark-primary block mt-0.5">
                  GAMING WORLD
                </span>
              </div>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm leading-relaxed">
              مجله تخصصی بازی‌های ویدیویی، بررسی‌های عمیق، تریلرهای سینمایی و روایت تعاملی برای گیمرهای فارسی‌زبان.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => showToast('لینک انجمن گفت‌وگوی دنیای بازی به‌زودی در دسترس است.')}
                aria-label="انجمن گفت‌وگو"
                title="انجمن گفت‌وگو"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <MessageSquare className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => showToast('کانال ویدیویی و تریلرهای دنیای بازی فعال است — از بخش تریلرها تماشا کنید.')}
                aria-label="کانال ویدیویی"
                title="کانال ویدیویی"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <PlayCircle className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => showToast('شما در حال مشاهده نسخه تعاملی مجله دنیای بازی (شماره ۱۴۸) هستید.')}
                aria-label="نسخه وب مجله"
                title="نسخه وب مجله"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <Globe className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={handleShareMagazine}
                aria-label="اشتراک‌گذاری نشانی مجله"
                title="کپی نشانی مجله"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <Share2 className="w-[18px] h-[18px]" />
              </button>
            </div>
          </div>

          {/* Column 2: Magazine Sections */}
          <div className="lg:col-span-2 flex flex-col gap-3">
            <h3 className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface mb-1">
              بخش‌های مجله
            </h3>
            {[
              { href: '#news', label: 'اخبار و گزارش‌ها' },
              { href: '#featured', label: 'بازی‌های برگزیده' },
              { href: '#explorer', label: 'کاوشگر بازی' },
              { href: '#reviews', label: 'نقد و بررسی' },
              { href: '#trailers', label: 'گالری تریلرها' },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:-translate-x-1 transition-all inline-flex items-center gap-1.5 w-fit"
              >
                <span>{link.label}</span>
              </a>
            ))}
          </div>

          {/* Column 3: Quick Access */}
          <div className="lg:col-span-2 flex flex-col gap-3">
            <h3 className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface mb-1">
              دسترسی سریع
            </h3>
            <a
              href="#mascot-lab"
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:-translate-x-1 transition-all w-fit"
            >
              کاراکتر سه‌بعدی
            </a>
            <a
              href="#editors-choice"
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:-translate-x-1 transition-all w-fit"
            >
              انتخاب سردبیر
            </a>
            <button
              type="button"
              onClick={onOpenCms}
              className="text-right font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:-translate-x-1 transition-all cursor-pointer w-fit"
            >
              پنل مدیریت (CMS)
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="text-right font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:-translate-x-1 transition-all cursor-pointer w-fit inline-flex items-center gap-1.5"
            >
              {isDark ? <Sun className="w-4 h-4 text-dark-primary" /> : <Moon className="w-4 h-4 text-light-primary" />}
              <span>{isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}</span>
            </button>
          </div>

          {/* Column 4: Newsletter Card */}
          <div className="sm:col-span-2 lg:col-span-4">
            <div className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-9 h-9 rounded-xl bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center">
                    <Mail className="w-4 h-4" />
                  </span>
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    خبرنامه هفتگی
                  </span>
                </div>
                <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {data.subscribers.length.toLocaleString('fa-IR')} عضو
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                مهم‌ترین اخبار، بررسی‌ها و تاریخ انتشار بازی‌های جدید را مستقیم در ایمیل خود دریافت کنید.
              </p>
              <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="ایمیل شما..."
                  aria-label="ایمیل برای عضویت در خبرنامه"
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                />
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  className="btn-sheen min-h-[44px] px-5 py-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                >
                  {newsletterStatus === 'saved' ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>ثبت شد!</span>
                    </>
                  ) : newsletterStatus === 'exists' ? (
                    <span>قبلاً ثبت شده</span>
                  ) : (
                    <span>عضویت</span>
                  )}
                </motion.button>
              </form>
              <AnimatePresence>
                {newsletterStatus !== 'idle' && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className={`font-label text-label-sm ${
                      newsletterStatus === 'saved'
                        ? 'text-light-secondary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {newsletterStatus === 'saved'
                      ? 'عضویت شما در خبرنامه با موفقیت ثبت شد.'
                      : 'این نشانی ایمیل قبلاً در خبرنامه ثبت شده است.'}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Footer Bottom Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg mt-12 pt-6 border-t border-light-outline-variant/80 dark:border-dark-outline-variant/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
          <span>© ۱۴۰۵ مجله دنیای بازی — تمامی حقوق محفوظ است.</span>
          <div className="flex items-center gap-4">
            <span className="font-mono text-[11px] tracking-wider">GAMING WORLD • PERSIAN RTL</span>
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={scrollToTop}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <span>بازگشت به بالا</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </div>
      </footer>

      {/* Floating Back-to-Top Button */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.7, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.7, y: 16 }}
            whileHover={{ scale: 1.08, y: -2 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            onClick={scrollToTop}
            aria-label="بازگشت به بالا"
            title="بازگشت به بالا"
            className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40 w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-lg hover:shadow-xl flex items-center justify-center cursor-pointer border border-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          >
            <ArrowUp className="w-5 h-5" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Non-blocking Toast Feedback */}
      <AnimatePresence>
        {footerToast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
            className="fixed bottom-[72px] inset-x-4 sm:inset-x-auto sm:bottom-6 sm:right-6 z-50 sm:max-w-sm px-4 py-3 rounded-2xl bg-light-surface dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-primary/40 dark:border-dark-primary/40 shadow-xl flex items-center gap-2.5 font-label text-label-sm"
          >
            <Check className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
            <span>{footerToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <DetailModals modal={activeModal} onClose={() => setActiveModal(null)} />
    </div>
  );
}
