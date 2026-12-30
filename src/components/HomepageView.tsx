import { motion } from 'framer-motion';
import { ArrowLeft, Newspaper } from 'lucide-react';
import {
  IMAGES,
  INITIAL_APP_STATE,
  type AppDataState,
  type StoryItem,
} from '../data/initialData';
import { isExternalHref, navigateTo, sanitizeSiteHref } from '../lib/routing';
import { preloadRouteAssets } from '../lib/preload';
import { ResilientImage } from './ResilientImage';
import { MascotStage } from './MascotStage';
import { StoryBar } from './StoryBar';

interface HomepageViewProps {
  data: AppDataState;
  isDark: boolean;
  onAddStory: (story: Omit<StoryItem, 'id' | 'createdAt' | 'likes'>) => void;
  onDeleteStory: (id: string) => void;
  onLikeStory: (id: string) => void;
}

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
  onAddStory,
  onDeleteStory,
  onLikeStory,
}: HomepageViewProps) {
  const chrome = data.siteChrome || INITIAL_APP_STATE.siteChrome;
  const primaryHref = sanitizeSiteHref(chrome.heroPrimaryHref || '/games');
  const secondaryHref = sanitizeSiteHref(chrome.heroSecondaryHref || '/articles');

  return (
    <main className="flex flex-col">
      {/* Public Story Bar & Story Creator right at top of the site */}
      <StoryBar
        stories={data.stories || []}
        onAddStory={onAddStory}
        onDeleteStory={onDeleteStory}
        onLikeStory={onLikeStory}
      />

      {/* Cinematic Full-Presence Hero Section (Homepage ONLY has Story Bar + Hero) */}
      <section
        id="hero"
        className="relative min-h-[calc(100dvh-180px)] flex items-center overflow-hidden"
      >
        {/* Static High-Resolution Hero Background with Measured Scrim */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <ResilientImage
            src={chrome.heroBgImage || IMAGES.heroBg}
            alt="پس‌زمینه سینمایی دنیای بازی KIARASH GAME"
            loading="eager"
            fetchPriority="high"
            className="w-full h-full object-cover object-center opacity-45 dark:opacity-55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-light-surface/92 via-light-surface/75 to-light-surface/55 dark:from-[#07131B]/95 dark:via-[#07131B]/78 dark:to-[#07131B]/52"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-light-surface via-transparent to-light-surface/40 dark:from-[#07131B] dark:via-transparent dark:to-[#07131B]/45"
          />
          {/* Subtle Static Depth Lighting */}
          <div
            aria-hidden="true"
            className="absolute -top-28 left-[14%] w-[460px] h-[460px] rounded-full bg-[#19D5E8]/12 dark:bg-[#19D5E8]/10 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-32 right-[18%] w-[420px] h-[420px] rounded-full bg-[#2779FF]/12 dark:bg-[#2779FF]/10 blur-[120px]"
          />
        </div>

        {/* Hero Content Grid */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-gutter-lg py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Editorial Copy */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center gap-2 font-label text-label-sm text-light-on-surface-variant dark:text-[#A7BAC5]"
            >
              <span className="text-light-primary dark:text-[#19D5E8] font-bold">
                {chrome.brandName || 'KIARASH GAME'}
              </span>
              <span>·</span>
              <span>{isDark ? chrome.issueBadgeDark : chrome.issueBadgeLight}</span>
              <span>·</span>
              <span>{chrome.issueCode}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-display-xl-mobile sm:text-[46px] lg:text-[58px] leading-[1.22] font-black text-light-on-surface dark:text-[#F2F7FA] text-balance"
            >
              {data.mascotHero.heroHeadline}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="font-body text-body-lg sm:text-[18px] leading-[1.9] text-light-on-surface-variant dark:text-[#A7BAC5] max-w-2xl text-pretty"
            >
              {data.mascotHero.heroDescription}
            </motion.p>

            {/* Primary & Secondary CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5 pt-2"
            >
              <a
                href={primaryHref}
                onPointerEnter={() => !isExternalHref(primaryHref) && preloadRouteAssets(primaryHref, data)}
                onClick={(e) => go(e, primaryHref)}
                className="min-h-[50px] px-7 rounded-xl bg-[#19D5E8] hover:bg-[#3CE0F0] text-[#04151E] font-label text-label-lg inline-flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap shadow-md shadow-[#19D5E8]/15"
              >
                <span>{chrome.heroPrimaryCta || 'مشاهده دنیای بازی‌ها'}</span>
                <ArrowLeft className="w-4 h-4" />
              </a>
              <a
                href={secondaryHref}
                onPointerEnter={() => !isExternalHref(secondaryHref) && preloadRouteAssets(secondaryHref, data)}
                onClick={(e) => go(e, secondaryHref)}
                className="min-h-[50px] px-7 rounded-xl bg-light-surface-container/90 dark:bg-[#102632]/90 hover:border-light-primary dark:hover:border-[#19D5E8] text-light-on-surface dark:text-[#F2F7FA] border border-light-outline-variant dark:border-[#1C3B49] font-label text-label-lg inline-flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap"
              >
                <Newspaper className="w-4 h-4 text-light-primary dark:text-[#19D5E8]" />
                <span>{chrome.heroSecondaryCta || 'مشاهده آخرین اخبار'}</span>
              </a>
            </motion.div>

            {/* Minimal Single-Line Breaking News Link */}
            <motion.a
              href="/articles"
              onClick={(e) => go(e, '/articles')}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="group mt-3 pt-5 border-t border-light-outline-variant/80 dark:border-[#1C3B49] flex items-center justify-between gap-4 max-w-2xl"
            >
              <div className="min-w-0 flex items-center gap-3">
                <span className="shrink-0 font-label text-[12px] font-bold text-light-primary dark:text-[#19D5E8]">
                  تیتر ویژه
                </span>
                <span className="font-body text-body-md text-light-on-surface dark:text-[#F2F7FA] truncate group-hover:text-light-primary dark:group-hover:text-[#19D5E8] transition-colors">
                  {data.mascotHero.breakingNews}
                </span>
              </div>
              <ArrowLeft className="w-4 h-4 shrink-0 text-light-on-surface-variant dark:text-[#A7BAC5] group-hover:text-light-primary dark:group-hover:text-[#19D5E8] transition-colors" />
            </motion.a>
          </div>

          {/* Floating 3D Robot Mascot — the ONLY continuously animated element on the site */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex items-center justify-center"
          >
            <MascotStage
              floatingIdle={data.mascotHero.floatingIdle}
              mouseParallax={data.mascotHero.mouseParallax}
              themeLighting={data.mascotHero.themeLighting}
              auraTone={data.mascotHero.auraTone}
              motionMode="float"
              size="hero"
              showHintBadge={false}
            />
          </motion.div>
        </div>
      </section>
    </main>
  );
}
