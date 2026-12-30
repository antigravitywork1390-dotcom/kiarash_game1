import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Gamepad2,
  Search,
  Sun,
  Moon,
  LayoutDashboard,
  Menu,
  X,
  ArrowLeft,
  ArrowUp,
  Check,
  Mail,
  MessageSquare,
  PlayCircle,
  Globe,
  Share2,
  Bookmark,
  Volume2,
  VolumeX,
  ChevronDown,
} from 'lucide-react';
import { IMAGES, INITIAL_APP_STATE, type AppDataState } from '../data/initialData';
import {
  isExternalHref,
  isNavHrefActive,
  navigateTo,
  sanitizeSiteHref,
  type AppRoute,
} from '../lib/routing';
import { preloadRouteAssets } from '../lib/preload';
import { playUiSound } from '../lib/sound';
import type { ColorThemeId } from '../lib/themes';
import { ResilientImage } from './ResilientImage';
import { ScrollProgressBar } from './MotionPrimitives';
import { ThemePickerButton } from './ThemePickerButton';
import { QuickSearchModal } from './QuickSearchModal';

interface NavSubItem {
  label: string;
  href: string;
  description?: string;
}

interface NavGroupItem {
  id: string;
  label: string;
  href: string;
  children?: NavSubItem[];
}

const PRIMARY_NAV_MENU: NavGroupItem[] = [
  { id: 'menu-home', label: 'خانه', href: '/' },
  {
    id: 'menu-games',
    label: 'بازی‌ها',
    href: '/games',
    children: [
      { label: 'فهرست تمام بازی‌ها', href: '/games' },
      { label: 'بازی‌های برتر', href: '/games?filter=top' },
      { label: 'بازی‌های جدید', href: '/games?filter=new' },
      { label: 'بازی‌های مستقل', href: '/games?filter=indie' },
      { label: 'اکشن و ماجراجویی', href: '/games?filter=action' },
      { label: 'جهان‌باز', href: '/games?filter=openworld' },
      { label: 'ترسناک و بقا', href: '/games?filter=horror' },
    ],
  },
  {
    id: 'menu-articles',
    label: 'اخبار و مقالات',
    href: '/articles',
    children: [
      { label: 'آخرین اخبار', href: '/articles?cat=news' },
      { label: 'تحلیل و بررسی', href: '/articles?cat=analysis' },
      { label: 'مقالات تخصصی', href: '/articles?cat=features' },
      { label: 'راهنماهای بازی', href: '/articles?cat=guides' },
      { label: 'مقایسه بازی‌ها', href: '/compare' },
    ],
  },
  {
    id: 'menu-reviews',
    label: 'نقد و بررسی',
    href: '/reviews',
    children: [
      { label: 'نقد و بررسی بازی‌ها', href: '/reviews' },
      { label: 'امتیازدهی بازی‌ها', href: '/reviews?tab=scores' },
      { label: 'مقایسه بازی‌ها', href: '/compare' },
    ],
  },
  {
    id: 'menu-trailers',
    label: 'تریلر و گالری',
    href: '/trailers',
    children: [
      { label: 'تریلرهای رسمی', href: '/trailers?tab=official' },
      { label: 'ویدیوهای گیم‌پلی', href: '/trailers?tab=gameplay' },
      { label: 'تصاویر بازی‌ها', href: '/trailers?tab=gallery' },
    ],
  },
  {
    id: 'menu-interactive',
    label: 'امکانات تعاملی',
    href: '/poll',
    children: [
      { label: 'نظرسنجی هفتگی', href: '/poll' },
      { label: 'کاراکتر تعاملی', href: '/mascot' },
      { label: 'مقایسه بازی‌ها', href: '/compare' },
      { label: 'انتخاب سردبیر', href: '/editors-choice' },
      { label: 'تقویم انتشار', href: '/calendar' },
    ],
  },
  { id: 'menu-about', label: 'درباره ما', href: '/about' },
  { id: 'menu-contact', label: 'تماس با ما', href: '/contact' },
];

interface SiteLayoutProps {
  data: AppDataState;
  route: AppRoute;
  isDark: boolean;
  colorThemeId: ColorThemeId;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectColorTheme: (id: ColorThemeId, mode?: 'dark' | 'light') => void;
  onToggleTheme: () => void;
  onOpenCms: () => void;
  onSubscribe: (email: string) => boolean;
  children: ReactNode;
}

export function SiteLayout({
  data,
  route,
  isDark,
  colorThemeId,
  soundEnabled,
  onToggleSound,
  onSelectColorTheme,
  onToggleTheme,
  onOpenCms,
  onSubscribe,
  children,
}: SiteLayoutProps) {
  const chrome = data.siteChrome || INITIAL_APP_STATE.siteChrome;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileGroup, setExpandedMobileGroup] = useState<string | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'saved' | 'exists'>('idle');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const closeHoverTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 14);
      setShowBackToTop(window.scrollY > 460);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (!inField && e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setOpenDropdownId(null);
    document.documentElement.classList.remove('gw-reading-focus');
  }, [route]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (closeHoverTimerRef.current) window.clearTimeout(closeHoverTimerRef.current);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, rawHref: string) => {
    const href = sanitizeSiteHref(rawHref);
    if (isExternalHref(href)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setOpenDropdownId(null);
    setMobileMenuOpen(false);
    if (href.startsWith('#')) {
      const target = document.querySelector(href);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    navigateTo(href);
  };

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

  const handleSharePage = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('لینک اختصاصی این صفحه کپی شد.');
    } catch {
      showToast('لینک صفحه آماده اشتراک‌گذاری است.');
    }
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const openMenuWithHover = (id: string) => {
    if (closeHoverTimerRef.current) {
      window.clearTimeout(closeHoverTimerRef.current);
      closeHoverTimerRef.current = null;
    }
    setOpenDropdownId(id);
  };

  const closeMenuWithDelay = () => {
    if (closeHoverTimerRef.current) window.clearTimeout(closeHoverTimerRef.current);
    closeHoverTimerRef.current = window.setTimeout(() => {
      setOpenDropdownId(null);
    }, 140);
  };

  const isGroupActive = (item: NavGroupItem) => {
    if (isNavHrefActive(item.href, route)) return true;
    return Boolean(item.children?.some((child) => isNavHrefActive(child.href, route)));
  };

  const footerPrimaryLinks = [
    { label: 'آرشیو بازی‌ها', href: '/games' },
    { label: 'اخبار و مقالات', href: '/articles' },
    { label: 'نقد و بررسی تخصصی', href: '/reviews' },
    { label: 'تریلر و گالری', href: '/trailers' },
    { label: 'نظرسنجی هفتگی', href: '/poll' },
    { label: 'انتخاب سردبیر', href: '/editors-choice' },
  ];

  const footerSecondaryLinks = [
    { label: 'کاراکتر تعاملی', href: '/mascot' },
    { label: 'مقایسه بازی‌ها', href: '/compare' },
    { label: 'تقویم انتشار', href: '/calendar' },
    { label: 'علاقه‌مندی‌ها', href: '/saved' },
    { label: 'درباره ما', href: '/about' },
    { label: 'تماس با ما', href: '/contact' },
  ];

  return (
    <div className="min-h-dvh bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body transition-colors duration-200 overflow-x-clip flex flex-col">
      <ScrollProgressBar />

      {/* Sticky Responsive Header with Hover Dropdowns */}
      <header
        className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
          isScrolled
            ? 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface/96 dark:bg-dark-surface/96 backdrop-blur-xl shadow-md shadow-black/5 dark:shadow-black/35'
            : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-md'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg h-[72px] flex items-center justify-between gap-2.5">
          {/* Brand Logo */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="flex items-center gap-2.5 shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#19D5E8] to-[#2779FF] flex items-center justify-center text-[#04151E] shadow-sm shrink-0">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div className="flex flex-col leading-none">
              <span
                dir="ltr"
                className="font-headline text-[16px] sm:text-[17px] font-black tracking-tight whitespace-nowrap text-light-on-surface dark:text-dark-on-surface"
              >
                {chrome.brandName || 'KIARASH GAME'}
              </span>
              <span className="font-label text-[10px] text-light-primary dark:text-dark-primary whitespace-nowrap mt-0.5 hidden sm:block">
                {chrome.brandSubtitle}
              </span>
            </div>
          </a>

          {/* Desktop 8-Category Hover Dropdown Menu */}
          <nav
            className="hidden xl:flex items-center gap-0.5"
            aria-label="منوی اصلی"
            onMouseLeave={closeMenuWithDelay}
          >
            {PRIMARY_NAV_MENU.map((item) => {
              const hasChildren = Boolean(item.children && item.children.length > 0);
              const active = isGroupActive(item);
              const isOpen = openDropdownId === item.id;

              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => (hasChildren ? openMenuWithHover(item.id) : setOpenDropdownId(null))}
                >
                  <a
                    href={item.href}
                    onPointerEnter={() => preloadRouteAssets(item.href, data)}
                    onClick={(e) => handleLinkClick(e, item.href)}
                    className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg font-label text-[13px] whitespace-nowrap shrink-0 transition-colors ${
                      active || isOpen
                        ? 'text-light-primary dark:text-dark-primary bg-light-primary/8 dark:bg-dark-primary/10'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                    }`}
                  >
                    <span>{item.label}</span>
                    {hasChildren && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 opacity-70 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    )}
                  </a>

                  {/* Dropdown Panel */}
                  <AnimatePresence>
                    {hasChildren && isOpen && item.children && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                        onMouseEnter={() => openMenuWithHover(item.id)}
                        onMouseLeave={closeMenuWithDelay}
                        className="absolute top-full right-0 pt-2 z-50 min-w-[220px]"
                      >
                        <div className="p-2 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl shadow-black/15 dark:shadow-black/50 flex flex-col gap-0.5">
                          {item.children.map((sub) => (
                            <a
                              key={`${item.id}-${sub.href}-${sub.label}`}
                              href={sub.href}
                              onPointerEnter={() => preloadRouteAssets(sub.href.split('?')[0], data)}
                              onClick={(e) => handleLinkClick(e, sub.href)}
                              className="px-3.5 py-2 rounded-lg font-label text-[13px] text-light-on-surface dark:text-dark-on-surface hover:bg-light-primary/10 dark:hover:bg-dark-primary/12 hover:text-light-primary dark:hover:text-dark-primary transition-colors whitespace-nowrap text-right"
                            >
                              {sub.label}
                            </a>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playUiSound('click');
                setSearchOpen(true);
              }}
              aria-label="جستجوی سریع"
              title="جستجو در کل سایت"
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer"
            >
              <Search className="w-[17px] h-[17px]" />
            </button>

            <a
              href="/saved"
              onClick={(e) => handleLinkClick(e, '/saved')}
              aria-label="علاقه‌مندی‌ها"
              title="علاقه‌مندی‌ها"
              className="relative hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary hover:text-light-primary dark:hover:text-dark-primary transition-colors"
            >
              <Bookmark className="w-[17px] h-[17px]" />
              {(data.bookmarks?.length || 0) > 0 && (
                <span className="absolute -top-1.5 -left-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {data.bookmarks.length}
                </span>
              )}
            </a>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'قطع افکت صوتی' : 'فعال کردن افکت صوتی'}
              title={soundEnabled ? 'افکت صوتی روشن' : 'افکت صوتی خاموش'}
              className="hidden lg:inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-[17px] h-[17px] text-light-primary dark:text-dark-primary" />
              ) : (
                <VolumeX className="w-[17px] h-[17px] opacity-60" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'تغییر به تم روشن' : 'تغییر به تم تیره'}
              title={isDark ? 'تم روشن' : 'تم تیره'}
              className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-[17px] h-[17px] text-dark-primary" />
              ) : (
                <Moon className="w-[17px] h-[17px] text-light-primary" />
              )}
            </button>

            <ThemePickerButton
              colorThemeId={colorThemeId}
              isDark={isDark}
              onSelectColorTheme={onSelectColorTheme}
              onToggleMode={onToggleTheme}
              dropAlign="left"
            />

            <button
              type="button"
              onClick={onOpenCms}
              aria-label="ورود یا پنل مدیریت"
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 h-9 sm:h-10 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-92 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="font-label text-[13px] hidden sm:inline">پنل کاربری</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'بستن منو' : 'باز کردن منو'}
              aria-expanded={mobileMenuOpen}
              className="xl:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Accordion Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="xl:hidden overflow-hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low shadow-xl max-h-[calc(100dvh-72px)] overflow-y-auto"
              aria-label="منوی موبایل"
            >
              <div className="px-4 py-4 flex flex-col gap-1">
                {PRIMARY_NAV_MENU.map((item) => {
                  const hasChildren = Boolean(item.children && item.children.length > 0);
                  const expanded = expandedMobileGroup === item.id;
                  const active = isGroupActive(item);

                  return (
                    <div key={item.id} className="rounded-xl border border-transparent">
                      <div className="flex items-center justify-between gap-2">
                        <a
                          href={item.href}
                          onClick={(e) => handleLinkClick(e, item.href)}
                          className={`flex-1 min-h-[44px] px-3.5 py-2.5 rounded-xl font-label text-label-lg flex items-center justify-between transition-colors ${
                            active
                              ? 'bg-light-primary/10 dark:bg-dark-primary/12 text-light-primary dark:text-dark-primary'
                              : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                          }`}
                        >
                          <span>{item.label}</span>
                          {!hasChildren && <ArrowLeft className="w-4 h-4 opacity-50" />}
                        </a>
                        {hasChildren && (
                          <button
                            type="button"
                            onClick={() => setExpandedMobileGroup(expanded ? null : item.id)}
                            aria-label={`زیرمنوی ${item.label}`}
                            aria-expanded={expanded}
                            className="w-11 h-11 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <ChevronDown
                              className={`w-4 h-4 transition-transform duration-150 ${
                                expanded ? 'rotate-180 text-light-primary dark:text-dark-primary' : ''
                              }`}
                            />
                          </button>
                        )}
                      </div>

                      <AnimatePresence>
                        {hasChildren && expanded && item.children && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.16 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-1 mr-4 pr-3 border-r border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-0.5 py-1">
                              {item.children.map((sub) => (
                                <a
                                  key={`${item.id}-m-${sub.href}-${sub.label}`}
                                  href={sub.href}
                                  onClick={(e) => handleLinkClick(e, sub.href)}
                                  className="min-h-[40px] px-3 py-2 rounded-lg font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center"
                                >
                                  {sub.label}
                                </a>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}

                <div className="mt-3 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
                  <a
                    href="/saved"
                    onClick={(e) => handleLinkClick(e, '/saved')}
                    className="flex-1 min-h-[44px] px-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm inline-flex items-center justify-center gap-2"
                  >
                    <Bookmark className="w-4 h-4" />
                    <span>علاقه‌مندی‌ها ({data.bookmarks?.length || 0})</span>
                  </a>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="min-h-[44px] px-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    {isDark ? <Sun className="w-4 h-4 text-dark-primary" /> : <Moon className="w-4 h-4 text-light-primary" />}
                    <span>{isDark ? 'روشن' : 'تیره'}</span>
                  </button>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Main Page Content */}
      <div className="flex-1">{children}</div>

      {/* Clean Editorial Footer */}
      <footer className="relative bg-light-surface-container dark:bg-dark-surface-container-low border-t border-light-outline-variant dark:border-dark-outline-variant pt-14 pb-10 overflow-hidden mt-8">
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-px bg-gradient-to-l from-transparent via-light-primary/50 dark:via-dark-primary/50 to-transparent"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          <div className="sm:col-span-2 lg:col-span-4 flex flex-col gap-4">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="flex items-center gap-3.5 w-fit"
            >
              <div className="shrink-0 w-14 h-14 rounded-2xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-1 flex items-center justify-center">
                <ResilientImage
                  src={IMAGES.mascot}
                  alt="لوگوی KIARASH GAME"
                  className="w-full h-full object-contain"
                  transparentFallback
                />
              </div>
              <div>
                <span dir="ltr" className="font-display text-headline-md block leading-tight">
                  {chrome.brandName || 'KIARASH GAME'}
                </span>
                <span className="font-label text-[11px] text-light-primary dark:text-dark-primary block mt-0.5">
                  {chrome.brandSubtitle}
                </span>
              </div>
            </a>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm leading-relaxed">
              {chrome.footerDescription}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/articles"
                onClick={(e) => handleLinkClick(e, '/articles')}
                aria-label="اخبار و مقالات"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors"
              >
                <MessageSquare className="w-[18px] h-[18px]" />
              </a>
              <a
                href="/trailers"
                onClick={(e) => handleLinkClick(e, '/trailers')}
                aria-label="تریلرها"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors"
              >
                <PlayCircle className="w-[18px] h-[18px]" />
              </a>
              <a
                href="/games"
                onClick={(e) => handleLinkClick(e, '/games')}
                aria-label="بازی‌ها"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors"
              >
                <Globe className="w-[18px] h-[18px]" />
              </a>
              <button
                type="button"
                onClick={() => void handleSharePage()}
                aria-label="کپی لینک این صفحه"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors cursor-pointer"
              >
                <Share2 className="w-[18px] h-[18px]" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-2.5">
            <h3 className="font-label text-label-lg mb-1">بخش‌های مجله</h3>
            {footerPrimaryLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onPointerEnter={() => preloadRouteAssets(link.href, data)}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors w-fit"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="lg:col-span-2 flex flex-col gap-2.5">
            <h3 className="font-label text-label-lg mb-1">دسترسی سریع</h3>
            {footerSecondaryLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onPointerEnter={() => preloadRouteAssets(link.href, data)}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors w-fit"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <div className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-9 h-9 rounded-xl bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center">
                    <Mail className="w-4 h-4" />
                  </span>
                  <span className="font-label text-label-lg">{chrome.newsletterTitle}</span>
                </div>
                <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {data.subscribers.length.toLocaleString('fa-IR')} عضو
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {chrome.newsletterDescription}
              </p>
              <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="ایمیل شما..."
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {newsletterStatus === 'saved' ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>ثبت شد</span>
                    </>
                  ) : newsletterStatus === 'exists' ? (
                    <span>قبلاً ثبت شده</span>
                  ) : (
                    <span>عضویت</span>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg mt-10 pt-6 border-t border-light-outline-variant/80 dark:border-dark-outline-variant/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
          <span>{chrome.copyrightText}</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenCms}
              className="hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
            >
              پنل مدیریت
            </button>
            <button
              type="button"
              onClick={scrollToTop}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>بالای صفحه</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.15 }}
            onClick={scrollToTop}
            aria-label="بازگشت به بالا"
            className="fixed bottom-5 left-5 z-40 w-11 h-11 rounded-xl bg-light-surface dark:bg-dark-surface-container text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant shadow-lg flex items-center justify-center cursor-pointer"
          >
            <ArrowUp className="w-5 h-5" />
          </motion.button>
        )}
      </AnimatePresence>

      <QuickSearchModal open={searchOpen} data={data} onClose={() => setSearchOpen(false)} />

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.15 }}
            className="fixed bottom-6 right-6 z-50 max-w-sm px-4 py-3 rounded-xl bg-light-surface dark:bg-dark-surface-container-high border border-light-primary/40 dark:border-dark-primary/40 shadow-xl flex items-center gap-2.5 font-label text-label-sm"
          >
            <Check className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
