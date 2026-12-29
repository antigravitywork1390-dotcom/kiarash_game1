import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  Search,
  Sparkles,
  ArrowLeft,
  Bookmark,
  Calendar,
  Play,
  ChevronDown,
  Scale,
  X,
} from 'lucide-react';
import {
  IMAGES,
  INITIAL_APP_STATE,
  type AppDataState,
  type AuraTone,
  type GameGenreKey,
} from '../data/initialData';
import { bookmarkKey, type BookmarkTargetType } from '../lib/engagement';
import { playUiSound } from '../lib/sound';
import {
  getArticleUrl,
  getGameUrl,
  getPickUrl,
  getTrailerUrl,
  isExternalHref,
  navigateTo,
  sanitizeSiteHref,
} from '../lib/routing';
import { preloadRouteAssets } from '../lib/preload';
import { ResilientImage } from './ResilientImage';
import { MascotStage, type MascotMotionMode } from './MascotStage';
import { WeeklyPollSection } from './WeeklyPollSection';
import {
  AmbientParticles,
  AnimatedSectionHeading,
  FlipDigit,
  MagneticWrap,
  Reveal,
  SplitHeadline,
  TiltCard,
} from './MotionPrimitives';

interface HomepageViewProps {
  data: AppDataState;
  isDark: boolean;
  onChangeAura: (tone: AuraTone) => void;
  onToggleBookmark: (type: BookmarkTargetType, id: string) => void;
  onVotePoll: (optionId: string) => void;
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
  'الدن رینگ — امتیاز ۹.۶',
  'خدای جنگ رگناروک — پلی‌استیشن و رایانه',
  'فورزا هورایزن ۵ — ایکس‌باکس، استیم و پلی‌استیشن',
  'سایبرپانک ۲۰۷۷ — نسخه نسل نهم',
  'شبح سوشیما — پلی‌استیشن و رایانه',
  'دووم: اعصار تاریک — اکشن مورد انتظار',
  'هالو نایت — مستقل برتر',
  'هیدیس ۲ — ویژه رایانه',
  'استارفیلد — ایکس‌باکس و استیم',
];

function go(e: React.MouseEvent<HTMLAnchorElement>, rawPath: string) {
  const path = sanitizeSiteHref(rawPath);
  if (isExternalHref(path)) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  navigateTo(path);
}

export function HomepageView({
  data,
  isDark,
  onChangeAura,
  onToggleBookmark,
  onVotePoll,
}: HomepageViewProps) {
  const chrome = data.siteChrome || INITIAL_APP_STATE.siteChrome;
  const savedKeys = useMemo(
    () => new Set((data.bookmarks || []).map((b) => b.key)),
    [data.bookmarks],
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'score' | 'newest'>('score');
  const [genreFilter, setGenreFilter] = useState<'all' | GameGenreKey>('all');
  const [mascotMode, setMascotMode] = useState<MascotMotionMode>('float');
  const searchInputRef = useRef<HTMLInputElement>(null);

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

  const computeRemainingSeconds = (iso?: string): number => {
    if (iso) {
      const targetMs = Date.parse(iso);
      if (Number.isFinite(targetMs)) {
        const diff = Math.floor((targetMs - Date.now()) / 1000);
        if (diff > 0) return diff;
      }
    }
    return 42 * 86400 + 18 * 3600 + 35 * 60 + 20;
  };

  const [countdownSeconds, setCountdownSeconds] = useState(() =>
    computeRemainingSeconds(data.upcomingShowcase.targetDateIso),
  );

  useEffect(() => {
    setCountdownSeconds(computeRemainingSeconds(data.upcomingShowcase.targetDateIso));
  }, [data.upcomingShowcase.targetDateIso]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdownSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const cdDays = Math.floor(countdownSeconds / 86400);
  const cdHours = Math.floor((countdownSeconds % 86400) / 3600);
  const cdMins = Math.floor((countdownSeconds % 3600) / 60);
  const cdSecs = countdownSeconds % 60;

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

  return (
    <main>
      {/* SECTION 01: HERO */}
      <section
        id="hero"
        ref={heroRef}
        className="relative overflow-hidden border-b border-light-outline-variant dark:border-dark-outline-variant"
      >
        <motion.div
          style={{ y: heroBgY, scale: heroBgScale }}
          className="absolute inset-0 z-0 will-change-transform"
        >
          <ResilientImage
            src={chrome.heroBgImage || IMAGES.heroBg}
            alt="پس‌زمینه سینمایی دنیای بازی"
            loading="eager"
            fetchPriority="high"
            className="w-full h-full object-cover object-center opacity-50 dark:opacity-60 ken-burns-anim transition-opacity duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-light-surface via-light-surface/72 to-light-surface/28 dark:from-dark-surface dark:via-dark-surface/75 dark:to-dark-surface/40" />
        </motion.div>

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
                <span>{isDark ? chrome.issueBadgeDark : chrome.issueBadgeLight}</span>
              </span>
              <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary">
                {chrome.issueCode}
              </span>
            </motion.div>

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
                <a
                  href={sanitizeSiteHref(chrome.heroPrimaryHref || '/games')}
                  target={isExternalHref(sanitizeSiteHref(chrome.heroPrimaryHref || '/games')) ? '_blank' : undefined}
                  rel={isExternalHref(sanitizeSiteHref(chrome.heroPrimaryHref || '/games')) ? 'noopener noreferrer' : undefined}
                  onClick={(e) => go(e, chrome.heroPrimaryHref || '/games')}
                  className="btn-sheen w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap shadow-md hover:shadow-lg transition-shadow"
                >
                  <span>{chrome.heroPrimaryCta}</span>
                  <ArrowLeft className="w-4 h-4" />
                </a>
              </MagneticWrap>
              <MagneticWrap strength={0.18} className="w-full sm:w-auto">
                <a
                  href={sanitizeSiteHref(
                    chrome.heroSecondaryHref ||
                      (data.trailers[0] ? getTrailerUrl(data.trailers[0]) : '/trailers'),
                  )}
                  target={
                    isExternalHref(sanitizeSiteHref(chrome.heroSecondaryHref || '/trailers'))
                      ? '_blank'
                      : undefined
                  }
                  rel={
                    isExternalHref(sanitizeSiteHref(chrome.heroSecondaryHref || '/trailers'))
                      ? 'noopener noreferrer'
                      : undefined
                  }
                  onClick={(e) =>
                    go(
                      e,
                      chrome.heroSecondaryHref ||
                        (data.trailers[0] ? getTrailerUrl(data.trailers[0]) : '/trailers'),
                    )
                  }
                  className="btn-sheen w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-xl bg-light-surface-container-high/95 dark:bg-dark-surface-container-high/95 text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg hover:border-light-primary/60 dark:hover:border-dark-primary/60 shadow-sm hover:shadow-md transition-all whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{chrome.heroSecondaryCta}</span>
                </a>
              </MagneticWrap>
            </motion.div>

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
                href="/articles"
                onClick={(e) => go(e, '/articles')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm text-light-primary dark:text-dark-primary hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary transition-colors whitespace-nowrap self-start sm:self-center"
              >
                <span>مطالعه اخبار</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </a>
            </motion.div>
          </motion.div>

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

      {/* Infinite Marquee Ribbon */}
      <div
        className="overflow-hidden border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low py-3 select-none"
        aria-hidden="true"
      >
        <div className="marquee-track items-center gap-10">
          {[
            ...(chrome.marqueeItems.length > 0 ? chrome.marqueeItems : MARQUEE_ITEMS),
            ...(chrome.marqueeItems.length > 0 ? chrome.marqueeItems : MARQUEE_ITEMS),
          ].map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-10 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap"
            >
              <span>{item}</span>
              <span className="text-light-primary dark:text-dark-primary font-mono">•</span>
            </span>
          ))}
        </div>
      </div>

      {/* SECTION 02: LATEST NEWS */}
      <section id="news" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-gutter-lg py-section">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
          <AnimatedSectionHeading kicker="۰۲ • تازه‌ترین اخبار و گزارش‌ها" title={chrome.newsHeading} />
          <a
            href="/articles"
            onClick={(e) => go(e, '/articles')}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low font-label text-label-sm text-light-primary dark:text-dark-primary inline-flex items-center gap-2 hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 transition-colors"
          >
            <span>آرشیو کامل مقالات</span>
            <ArrowLeft className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {leadArticle && (
            <Reveal direction="up" className="lg:col-span-7">
              <a
                href={getArticleUrl(leadArticle)}
                onPointerEnter={() => preloadRouteAssets(getArticleUrl(leadArticle), data)}
                onTouchStart={() => preloadRouteAssets(getArticleUrl(leadArticle), data)}
                onClick={(e) => go(e, getArticleUrl(leadArticle))}
                className="block h-full group"
              >
                <TiltCard
                  maxTilt={4}
                  className="h-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between shadow-sm dark:shadow-none hover:border-light-primary/60 dark:hover:border-dark-primary/60 transition-colors"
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
                    {leadArticle.videoUrl && (
                      <span className="absolute top-3 left-3 sm:top-gutter-md sm:left-gutter-md z-10 px-2.5 py-1 rounded-full bg-dark-primary/95 text-dark-on-primary font-label text-[11px] inline-flex items-center gap-1 shadow-md">
                        <Play className="w-3 h-3 fill-current" />
                        <span>ویدیو</span>
                      </span>
                    )}
                  </div>
                  <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                    <div className="flex items-center gap-gutter-md text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                      <span>{leadArticle.date}</span>
                      <span>•</span>
                      <span>زمان مطالعه: {leadArticle.readTime}</span>
                    </div>
                    <h3 className="font-headline text-headline-md group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                      {leadArticle.title}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                      {leadArticle.summary}
                    </p>
                  </div>
                </TiltCard>
              </a>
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
                  <a
                    href={getArticleUrl(art)}
                    onPointerEnter={() => preloadRouteAssets(getArticleUrl(art), data)}
                    onTouchStart={() => preloadRouteAssets(getArticleUrl(art), data)}
                    onClick={(e) => go(e, getArticleUrl(art))}
                    className="block h-full group"
                  >
                    <TiltCard
                      maxTilt={5}
                      className="h-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 sm:grid-cols-5 shadow-sm dark:shadow-none hover:border-light-primary/60 dark:hover:border-dark-primary/60 transition-colors"
                    >
                      <div className="relative sm:col-span-2 overflow-hidden aspect-[616/353] sm:aspect-auto sm:h-full sm:min-h-[156px] img-frame-sheen">
                        <ResilientImage
                          src={art.image}
                          alt={art.title}
                          motionVariant={idx % 2 === 0 ? 'pan-left' : 'breathe'}
                          animationDelay={`${idx * -3.2}s`}
                          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                        />
                        {art.videoUrl && (
                          <span className="absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded-full bg-dark-primary/95 text-dark-on-primary font-label text-[11px] inline-flex items-center gap-1 shadow">
                            <Play className="w-2.5 h-2.5 fill-current" />
                            <span>ویدیو</span>
                          </span>
                        )}
                      </div>
                      <div className="sm:col-span-3 p-gutter-md flex flex-col justify-between gap-gutter-sm">
                        <span className={`self-start px-gutter-sm py-1 rounded-full font-label text-label-sm ${badgeClass}`}>
                          {art.category}
                        </span>
                        <h3 className="font-title text-title-lg group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                          {art.title}
                        </h3>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {art.date}
                        </span>
                      </div>
                    </TiltCard>
                  </a>
                </Reveal>
              );
            })}
          </div>
        </div>

        {extraArticles.length > 0 && (
          <div className="mt-gutter-lg grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {extraArticles.map((art, idx) => (
              <Reveal key={art.id} delay={idx * 0.08}>
                <a
                  href={getArticleUrl(art)}
                  onClick={(e) => go(e, getArticleUrl(art))}
                  className="block h-full group"
                >
                  <TiltCard
                    maxTilt={5}
                    className="h-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between hover:border-light-primary dark:hover:border-dark-primary transition-colors shadow-sm dark:shadow-none"
                  >
                    <div className="relative aspect-[616/353] w-full overflow-hidden img-frame-sheen">
                      <ResilientImage
                        src={art.image}
                        alt={art.title}
                        motionVariant={(['pan-right', 'breathe', 'pan-left'] as const)[idx % 3]}
                        animationDelay={`${idx * -2.9}s`}
                        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                      />
                      {art.videoUrl && (
                        <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-dark-primary/95 text-dark-on-primary font-label text-[11px] inline-flex items-center gap-1 shadow">
                          <Play className="w-2.5 h-2.5 fill-current" />
                          <span>ویدیو</span>
                        </span>
                      )}
                    </div>
                    <div className="p-gutter-md flex flex-col justify-between gap-gutter-sm flex-1">
                      <div className="flex items-center justify-between text-label-sm font-label">
                        <span className="text-light-primary dark:text-dark-primary">{art.category}</span>
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {art.date}
                        </span>
                      </div>
                      <h3 className="font-title text-title-md line-clamp-2 group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                        {art.title}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                        {art.summary}
                      </p>
                    </div>
                  </TiltCard>
                </a>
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
          <div className="flex flex-wrap items-end justify-between gap-4 mb-gutter-xl">
            <AnimatedSectionHeading kicker="۰۳ • بازی‌های برگزیده" title={chrome.featuredHeading} />
            <a
              href="/games"
              onClick={(e) => go(e, '/games')}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-label text-label-sm text-light-primary dark:text-dark-primary inline-flex items-center gap-2 hover:border-light-primary dark:hover:border-dark-primary transition-colors"
            >
              <span>همه بازی‌ها</span>
              <ArrowLeft className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {featuredGames.map((game, idx) => {
              const href = getGameUrl(game);
              return (
                <Reveal key={game.id} delay={idx * 0.12}>
                  <TiltCard
                    maxTilt={6}
                    className="h-full rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between shadow-sm dark:shadow-none group"
                  >
                    <a
                      href={href}
                      onPointerEnter={() => preloadRouteAssets(href, data)}
                      onTouchStart={() => preloadRouteAssets(href, data)}
                      onClick={(e) => go(e, href)}
                      className="block"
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
                          {game.score.toFixed(1)} از ۱۰
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onToggleBookmark('game', game.id);
                            playUiSound('bookmark');
                          }}
                          aria-label={savedKeys.has(bookmarkKey('game', game.id)) ? 'حذف از ذخیره‌شده‌ها' : 'ذخیره بازی'}
                          className={`absolute top-3 right-3 sm:top-gutter-md sm:right-gutter-md z-20 w-9 h-9 rounded-xl backdrop-blur-md border flex items-center justify-center transition-colors cursor-pointer ${
                            savedKeys.has(bookmarkKey('game', game.id))
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                              : 'bg-light-surface/90 dark:bg-dark-surface/85 text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${savedKeys.has(bookmarkKey('game', game.id)) ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </a>
                    <div className="p-gutter-lg flex flex-col gap-gutter-sm flex-1">
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        <span className="px-gutter-sm py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {game.genreLabel}
                        </span>
                        <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                          {game.platformText}
                        </span>
                      </div>
                      <h3 className="font-headline text-headline-md">{game.title}</h3>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {game.summary}
                      </p>
                    </div>
                    <div className="px-gutter-lg pb-gutter-lg relative z-30">
                      <a
                        href={href}
                        onClick={(e) => go(e, href)}
                        className="btn-sheen min-h-[44px] w-full py-2.5 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-sm hover:shadow-md transition-shadow inline-flex items-center justify-center gap-2"
                      >
                        <span>مشاهده برگه بازی</span>
                        <ArrowLeft className="w-4 h-4" />
                      </a>
                    </div>
                  </TiltCard>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 04: GAME EXPLORER */}
      <section id="explorer" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-gutter-lg py-section">
        <div className="flex flex-col gap-gutter-lg mb-gutter-xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <AnimatedSectionHeading kicker="۰۴ • کاوش و جستجوی بازی" title={chrome.explorerHeading} />
            <a
              href="/games"
              onClick={(e) => go(e, '/games')}
              className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline inline-flex items-center gap-1"
            >
              <span>صفحه کامل کاوشگر</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </a>
          </div>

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
                    className="w-full min-h-[44px] pr-10 pl-10 py-2.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                  />
                  <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant pointer-events-none" />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <select
                  value={platformFilter}
                  onChange={(e) => setPlatformFilter(e.target.value)}
                  aria-label="فیلتر پلتفرم"
                  className="md:col-span-3 w-full min-h-[44px] py-2.5 px-gutter-md rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
                >
                  <option value="all">همه پلتفرم‌ها</option>
                  <option value="PS5">پلی‌استیشن ۵</option>
                  <option value="Xbox">ایکس‌باکس</option>
                  <option value="Steam">استیم و رایانه</option>
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'score' | 'newest')}
                  aria-label="مرتب‌سازی"
                  className="md:col-span-3 w-full min-h-[44px] py-2.5 px-gutter-md rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
                >
                  <option value="score">بالاترین امتیاز</option>
                  <option value="newest">جدیدترین انتشار</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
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
                          : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant'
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
              <p className="font-title text-title-md">بازی منطبق با فیلترهای انتخابی پیدا نشد.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPlatformFilter('all');
                  setGenreFilter('all');
                }}
                className="min-h-[42px] px-gutter-lg py-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
              >
                پاک‌کردن فیلترها
              </button>
            </motion.div>
          ) : (
            <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
              {filteredGames.map((game, idx) => {
                const href = getGameUrl(game);
                return (
                  <motion.div key={game.id} layout>
                    <a
                      href={href}
                      onPointerEnter={() => preloadRouteAssets(href, data)}
                      onTouchStart={() => preloadRouteAssets(href, data)}
                      onClick={(e) => go(e, href)}
                      className="block h-full group"
                    >
                      <TiltCard
                        maxTilt={7}
                        className="h-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                      >
                        <div className="aspect-[616/353] w-full overflow-hidden img-frame-sheen">
                          <ResilientImage
                            src={game.image}
                            alt={game.shortTitle}
                            motionVariant={(['breathe', 'pan-left', 'pan-right', 'drift'] as const)[idx % 4]}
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
                          <h3 className="font-title text-title-md group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                            {game.shortTitle}
                          </h3>
                          <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {game.platformText}
                          </span>
                        </div>
                      </TiltCard>
                    </a>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* SECTION 05: UPCOMING SHOWCASE (RTL COUNTDOWN: ثانیه ← دقیقه ← ساعت ← روز) */}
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
                <div
                  dir="rtl"
                  className="flex flex-nowrap items-center gap-2 sm:gap-gutter-md bg-dark-surface/85 backdrop-blur-md px-3 sm:px-gutter-lg py-2.5 sm:py-gutter-md rounded-md border border-dark-outline-variant self-start lg:self-auto shrink-0"
                  aria-label="زمان‌شمار انتشار بازی"
                >
                  <FlipDigit value={String(cdSecs).padStart(2, '0')} label="ثانیه" />
                  <span className="text-dark-on-surface-variant" aria-hidden="true">:</span>
                  <FlipDigit value={String(cdMins).padStart(2, '0')} label="دقیقه" />
                  <span className="text-dark-on-surface-variant" aria-hidden="true">:</span>
                  <FlipDigit value={String(cdHours).padStart(2, '0')} label="ساعت" />
                  <span className="text-dark-on-surface-variant" aria-hidden="true">:</span>
                  <FlipDigit value={String(cdDays).padStart(2, '0')} label="روز" />
                </div>
              </div>
            </div>
          </div>
        </Reveal>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <a
            href="/compare"
            onClick={(e) => go(e, '/compare')}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm inline-flex items-center gap-2 transition-colors"
          >
            <Scale className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            <span>مقایسه بازی‌ها کنار هم</span>
          </a>
          <a
            href="/calendar"
            onClick={(e) => go(e, '/calendar')}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm inline-flex items-center gap-2 transition-colors"
          >
            <Calendar className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            <span>تقویم انتشارهای پیش‌رو</span>
          </a>
        </div>
      </section>

      {/* SECTION 05B: WEEKLY COMMUNITY POLL */}
      <WeeklyPollSection poll={data.weeklyPoll} onVote={onVotePoll} />

      {/* SECTION 06: SPOTLIGHT REVIEW */}
      <section
        id="reviews"
        className="scroll-mt-24 bg-light-surface-container-low dark:bg-dark-surface-container-low border-y border-light-outline-variant dark:border-dark-outline-variant py-section"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg">
          <AnimatedSectionHeading
            kicker="۰۶ • نقد و بررسی سینمایی"
            title={chrome.reviewsHeading}
            className="mb-gutter-xl"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <Reveal direction="right" className="lg:col-span-6">
              <a href="/reviews" onClick={(e) => go(e, '/reviews')} className="block group">
                <TiltCard
                  maxTilt={5}
                  className="relative rounded-lg border border-light-outline-variant dark:border-dark-outline-variant shadow-sm dark:shadow-none"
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
                      <span className="block font-label text-label-sm sm:text-label-lg truncate">
                        {data.reviewSpotlight.verdict}
                      </span>
                      <span className="font-label text-[11px] sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate block">
                        منتقد: {data.reviewSpotlight.critic}
                      </span>
                    </div>
                  </div>
                </TiltCard>
              </a>
            </Reveal>

            <Reveal direction="left" delay={0.12} className="lg:col-span-6 flex flex-col gap-gutter-lg">
              <h3 className="font-headline text-headline-lg">{data.reviewSpotlight.title}</h3>
              <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                {data.reviewSpotlight.summary}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-label text-label-lg text-light-secondary dark:text-dark-primary block mb-gutter-xs">
                    نقاط قوت
                  </span>
                  <ul className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant space-y-1">
                    {data.reviewSpotlight.pros.map((pro, i) => (
                      <li key={i}>• {pro}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-label text-label-lg text-light-error dark:text-dark-error block mb-gutter-xs">
                    نقاط ضعف
                  </span>
                  <ul className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant space-y-1">
                    {data.reviewSpotlight.cons.map((con, i) => (
                      <li key={i}>• {con}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div>
                <a
                  href="/reviews"
                  onClick={(e) => go(e, '/reviews')}
                  className="btn-sheen min-h-[46px] px-7 py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-md hover:shadow-lg transition-shadow inline-flex items-center gap-2"
                >
                  <span>مشاهده برگه کامل بررسی</span>
                  <ArrowLeft className="w-4 h-4" />
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* SECTION 07: TRAILERS */}
      <section id="trailers" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-gutter-lg py-section">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-gutter-xl">
          <AnimatedSectionHeading kicker="۰۷ • گالری تریلرها" title={chrome.trailersHeading} />
          <a
            href="/trailers"
            onClick={(e) => go(e, '/trailers')}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low font-label text-label-sm text-light-primary dark:text-dark-primary inline-flex items-center gap-2 hover:border-light-primary dark:hover:border-dark-primary"
          >
            <span>همه تریلرها</span>
            <ArrowLeft className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {data.trailers.map((tr, idx) => {
            const href = getTrailerUrl(tr);
            return (
              <Reveal key={tr.id} delay={idx * 0.1}>
                <a href={href} onClick={(e) => go(e, href)} className="block h-full group">
                  <TiltCard
                    maxTilt={6}
                    className="h-full text-right rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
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
                        <span className="w-14 h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shadow-lg">
                          <Play className="w-6 h-6 fill-current mr-[-2px]" />
                        </span>
                      </div>
                    </div>
                    <div className="p-gutter-md">
                      <h3 className="font-title text-title-md group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                        {tr.title}
                      </h3>
                      <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {tr.duration} • {tr.tag}
                      </span>
                    </div>
                  </TiltCard>
                </a>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* SECTION 08: MASCOT LAB */}
      <section
        id="mascot-lab"
        className="scroll-mt-24 bg-light-surface-container-low dark:bg-dark-surface-container-low border-y border-light-outline-variant dark:border-dark-outline-variant py-section overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <Reveal direction="right" className="lg:col-span-6 flex flex-col gap-gutter-md">
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              ۰۸ • کاراکتر اختصاصی سه‌بعدی
            </span>
            <h2 className="font-display text-display-lg-mobile md:text-display-lg">
              {chrome.mascotHeading}
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isDark
                ? 'کاراکتر سه‌بعدی دنیای بازی به حرکت نشانگر، اسکرول صفحه، کلیک مستقیم و تغییر تم واکنش نشان می‌دهد.'
                : 'کاراکتر سه‌بعدی دنیای بازی در حالت روشن با نورپردازی گرم تحریریه و سایه‌های نرم هماهنگ می‌شود.'}
            </p>
            <div className="flex flex-wrap gap-2.5 pt-gutter-sm">
              <button
                type="button"
                onClick={() => onChangeAura('primary')}
                className={`min-h-[40px] px-4 py-2 rounded-xl font-label text-label-sm cursor-pointer ${
                  data.mascotHero.auraTone === 'primary'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                نورپردازی اصلی
              </button>
              <button
                type="button"
                onClick={() => onChangeAura('tertiary')}
                className={`min-h-[40px] px-4 py-2 rounded-xl font-label text-label-sm cursor-pointer ${
                  data.mascotHero.auraTone === 'tertiary'
                    ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
                    : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                نورپردازی گرم / بنفش
              </button>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {MOTION_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setMascotMode(preset.key)}
                  className={`min-h-[38px] px-4 py-1.5 rounded-xl font-label text-label-sm cursor-pointer ${
                    mascotMode === preset.key
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <a
              href="/mascot"
              onClick={(e) => go(e, '/mascot')}
              className="w-fit mt-2 inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
            >
              <span>ورود به برگه اختصاصی کاراکتر</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </a>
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
        <div className="flex flex-wrap items-end justify-between gap-4 mb-gutter-xl">
          <AnimatedSectionHeading kicker="۰۹ • انتخاب سردبیر" title={chrome.editorsHeading} />
          <a
            href="/editors-choice"
            onClick={(e) => go(e, '/editors-choice')}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low font-label text-label-sm text-light-primary dark:text-dark-primary inline-flex items-center gap-2 hover:border-light-primary dark:hover:border-dark-primary"
          >
            <span>همه انتخاب‌های سردبیر</span>
            <ArrowLeft className="w-4 h-4" />
          </a>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {data.editorialPicks.map((pick, idx) => {
            const href = getPickUrl(pick);
            return (
              <Reveal key={pick.id} delay={idx * 0.1}>
                <a href={href} onClick={(e) => go(e, href)} className="block h-full group">
                  <TiltCard
                    maxTilt={6}
                    className="h-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between transition-colors hover:border-light-primary dark:hover:border-dark-primary shadow-sm dark:shadow-none"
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
                      <h3 className="font-title text-title-lg group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                        {pick.title}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {pick.summary}
                      </p>
                    </div>
                  </TiltCard>
                </a>
              </Reveal>
            );
          })}
        </div>
      </section>
    </main>
  );
}
