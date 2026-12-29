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
  const [searchOpen, setSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'saved' | 'exists'>('idle');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 18);
      setShowBackToTop(window.scrollY > 480);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(docHeight > 0 ? Math.min(100, Math.round((window.scrollY / docHeight) * 100)) : 0);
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
    document.documentElement.classList.remove('gw-reading-focus');
  }, [route]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  };

  const navLinks =
    chrome.navLinks && chrome.navLinks.length > 0
      ? chrome.navLinks
      : INITIAL_APP_STATE.siteChrome.navLinks;
  const footerLinks =
    chrome.footerLinks && chrome.footerLinks.length > 0
      ? chrome.footerLinks
      : INITIAL_APP_STATE.siteChrome.footerLinks;
  const quickLinks =
    chrome.quickLinks && chrome.quickLinks.length > 0
      ? chrome.quickLinks
      : INITIAL_APP_STATE.siteChrome.quickLinks;

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, rawHref: string) => {
    const href = sanitizeSiteHref(rawHref);
    if (isExternalHref(href)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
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

  return (
    <div className="min-h-dvh bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body transition-colors duration-300 overflow-x-clip flex flex-col">
      <ScrollProgressBar />

      {/* Shared Sticky Header */}
      <header
        className={`sticky top-0 z-40 border-b transition-all duration-200 ${
          isScrolled
            ? 'border-light-outline-variant/90 dark:border-dark-outline-variant/90 bg-light-surface/94 dark:bg-dark-surface/94 backdrop-blur-xl shadow-md shadow-black/5 dark:shadow-black/30'
            : 'border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface/82 dark:bg-dark-surface/82 backdrop-blur-md'
        }`}
      >
        <div
          className={`max-w-7xl mx-auto px-4 sm:px-gutter-lg flex items-center justify-between gap-3 transition-all duration-300 ${
            isScrolled ? 'h-[72px]' : 'h-20'
          }`}
        >
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="flex items-center gap-3 group shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          >
            <motion.div
              whileHover={{ rotate: -8, scale: 1.07 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 360, damping: 18 }}
              className="w-10 h-10 rounded-xl bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary shadow-sm ring-1 ring-black/5 dark:ring-white/10"
            >
              <Gamepad2 className="w-5 h-5" />
            </motion.div>
            <div className="flex flex-col">
              <span className="font-headline text-title-lg leading-tight whitespace-nowrap">
                {chrome.brandName}
              </span>
              <span className="font-label text-[10px] leading-tight text-light-primary dark:text-dark-primary whitespace-nowrap">
                {chrome.brandSubtitle}
              </span>
            </div>
          </a>

          <nav
            className="hidden xl:flex items-center gap-1 p-1 rounded-full bg-light-surface-container-low/85 dark:bg-dark-surface-container-low/85 border border-light-outline-variant/75 dark:border-dark-outline-variant/75"
            aria-label="منوی اصلی"
          >
            {navLinks.map((item) => {
              const safeHref = sanitizeSiteHref(item.href);
              const external = isExternalHref(safeHref);
              const isActive = !external && isNavHrefActive(safeHref, route);
              return (
                <a
                  key={item.id}
                  href={safeHref}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  onPointerEnter={() => !external && preloadRouteAssets(safeHref, data)}
                  onTouchStart={() => !external && preloadRouteAssets(safeHref, data)}
                  onFocus={() => !external && preloadRouteAssets(safeHref, data)}
                  onClick={(e) => handleLinkClick(e, safeHref)}
                  className={`relative px-3.5 py-2 rounded-full font-label text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-light-primary dark:text-dark-primary font-bold'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="site-active-nav"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-light-surface dark:bg-dark-surface-container shadow-sm border border-light-outline-variant/80 dark:border-dark-outline-variant/80"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playUiSound('click');
                setSearchOpen(true);
              }}
              aria-label="جستجوی سریع"
              title="جستجوی سریع در کل سایت"
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <a
              href="/saved"
              onClick={(e) => handleLinkClick(e, '/saved')}
              aria-label="ذخیره‌شده‌ها و مدال‌ها"
              title="ذخیره‌شده‌ها و مدال‌ها"
              className="relative hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary hover:text-light-primary dark:hover:text-dark-primary transition-colors"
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
              className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-[17px] h-[17px] text-light-primary dark:text-dark-primary" />
              ) : (
                <VolumeX className="w-[17px] h-[17px] opacity-60" />
              )}
            </button>

            <ThemePickerButton
              colorThemeId={colorThemeId}
              isDark={isDark}
              onSelectColorTheme={onSelectColorTheme}
              onToggleMode={onToggleTheme}
              dropAlign="left"
            />

            <motion.button
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onOpenCms}
              aria-label="پنل مدیریت محتوا"
              className="btn-sheen inline-flex items-center gap-1.5 px-3.5 sm:px-4 h-10 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="font-label text-label-sm hidden sm:inline">پنل مدیریت</span>
            </motion.button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'بستن منو' : 'باز کردن منوی موبایل'}
              aria-expanded={mobileMenuOpen}
              className="xl:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="xl:hidden overflow-hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface/98 dark:bg-dark-surface/98 backdrop-blur-xl shadow-lg"
              aria-label="منوی موبایل"
            >
              <div className="px-4 py-4 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {navLinks.map((item) => {
                  const safeHref = sanitizeSiteHref(item.href);
                  const external = isExternalHref(safeHref);
                  const isActive = !external && isNavHrefActive(safeHref, route);
                  return (
                    <a
                      key={item.id}
                      href={safeHref}
                      target={external ? '_blank' : undefined}
                      rel={external ? 'noopener noreferrer' : undefined}
                      onPointerEnter={() => !external && preloadRouteAssets(safeHref, data)}
                      onTouchStart={() => !external && preloadRouteAssets(safeHref, data)}
                      onClick={(e) => handleLinkClick(e, safeHref)}
                      className={`px-3.5 py-2.5 rounded-xl font-label text-label-lg flex items-center justify-between transition-colors ${
                        isActive
                          ? 'bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                          : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ArrowLeft className="w-4 h-4 opacity-50" />
                    </a>
                  );
                })}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Main Page Content */}
      <div className="flex-1">{children}</div>

      {/* Shared Editorial Footer */}
      <footer className="relative bg-light-surface-container dark:bg-dark-surface-container-lowest border-t border-light-outline-variant dark:border-dark-outline-variant pt-16 pb-10 overflow-hidden mt-12">
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-px bg-gradient-to-l from-transparent via-light-primary/60 dark:via-dark-primary/60 to-transparent"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          <div className="sm:col-span-2 lg:col-span-4 flex flex-col gap-5">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="flex items-center gap-4 w-fit"
            >
              <div className="shrink-0 w-[72px] h-[72px] rounded-2xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-1 shadow-sm flex items-center justify-center">
                <ResilientImage
                  src={IMAGES.mascot}
                  alt="نماد دنیای بازی"
                  className="w-full h-full object-contain mascot-float-anim drop-shadow-md"
                  transparentFallback
                />
              </div>
              <div>
                <span className="font-display text-headline-md block leading-tight">
                  {chrome.brandName}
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
                aria-label="برگه مقالات"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors"
              >
                <MessageSquare className="w-[18px] h-[18px]" />
              </a>
              <a
                href="/trailers"
                onClick={(e) => handleLinkClick(e, '/trailers')}
                aria-label="برگه تریلرها"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors"
              >
                <PlayCircle className="w-[18px] h-[18px]" />
              </a>
              <a
                href="/games"
                onClick={(e) => handleLinkClick(e, '/games')}
                aria-label="برگه بازی‌ها"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors"
              >
                <Globe className="w-[18px] h-[18px]" />
              </a>
              <button
                type="button"
                onClick={() => void handleSharePage()}
                aria-label="کپی لینک این برگه"
                title="کپی لینک این برگه"
                className="w-10 h-10 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center transition-colors cursor-pointer"
              >
                <Share2 className="w-[18px] h-[18px]" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-3">
            <h3 className="font-label text-label-lg mb-1">برگه‌های سایت</h3>
            {footerLinks.map((link) => {
              const safeHref = sanitizeSiteHref(link.href);
              const external = isExternalHref(safeHref);
              return (
                <a
                  key={link.id}
                  href={safeHref}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  onPointerEnter={() => !external && preloadRouteAssets(safeHref, data)}
                  onTouchStart={() => !external && preloadRouteAssets(safeHref, data)}
                  onClick={(e) => handleLinkClick(e, safeHref)}
                  className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:-translate-x-1 transition-all w-fit"
                >
                  {link.label}
                </a>
              );
            })}
          </div>

          <div className="lg:col-span-2 flex flex-col gap-3">
            <h3 className="font-label text-label-lg mb-1">دسترسی سریع</h3>
            {quickLinks.map((link) => {
              const safeHref = sanitizeSiteHref(link.href);
              const external = isExternalHref(safeHref);
              return (
                <a
                  key={link.id}
                  href={safeHref}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  onPointerEnter={() => !external && preloadRouteAssets(safeHref, data)}
                  onTouchStart={() => !external && preloadRouteAssets(safeHref, data)}
                  onClick={(e) => handleLinkClick(e, safeHref)}
                  className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:-translate-x-1 transition-all w-fit"
                >
                  {link.label}
                </a>
              );
            })}
            <button
              type="button"
              onClick={onOpenCms}
              className="text-right font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:-translate-x-1 transition-all cursor-pointer w-fit"
            >
              پنل مدیریت محتوا
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="text-right font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:-translate-x-1 transition-all cursor-pointer w-fit inline-flex items-center gap-1.5"
            >
              {isDark ? <Sun className="w-4 h-4 text-dark-primary" /> : <Moon className="w-4 h-4 text-light-primary" />}
              <span>{isDark ? 'تغییر روشنایی (روشن)' : 'تغییر روشنایی (تیره)'}</span>
            </button>
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <div className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex flex-col gap-3.5">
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
                  className="btn-sheen min-h-[44px] px-5 py-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5"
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
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg mt-12 pt-6 border-t border-light-outline-variant/80 dark:border-dark-outline-variant/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
          <span>{chrome.copyrightText}</span>
          <div className="flex items-center gap-4">
            <span className="font-label text-[11px]">مجله فارسی دنیای بازی</span>
            <button
              type="button"
              onClick={scrollToTop}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>بازگشت به بالا</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.7, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.7, y: 16 }}
            onClick={scrollToTop}
            aria-label="بازگشت به بالا"
            className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40 w-12 h-12 rounded-2xl bg-light-surface dark:bg-dark-surface-container text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant shadow-lg flex items-center justify-center cursor-pointer"
          >
            <svg viewBox="0 0 40 40" className="w-full h-full absolute inset-0 -rotate-90 pointer-events-none" aria-hidden="true">
              <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="2.5" />
              <circle
                cx="20"
                cy="20"
                r="17"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={106.8}
                strokeDashoffset={106.8 - (106.8 * scrollPct) / 100}
              />
            </svg>
            <ArrowUp className="w-5 h-5 relative z-10" />
          </motion.button>
        )}
      </AnimatePresence>

      <QuickSearchModal open={searchOpen} data={data} onClose={() => setSearchOpen(false)} />

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            className="fixed bottom-[72px] inset-x-4 sm:inset-x-auto sm:bottom-6 sm:right-6 z-50 sm:max-w-sm px-4 py-3 rounded-2xl bg-light-surface dark:bg-dark-surface-container-high border border-light-primary/40 dark:border-dark-primary/40 shadow-xl flex items-center gap-2.5 font-label text-label-sm"
          >
            <Check className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
