import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  INITIAL_APP_STATE,
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  THEME_STORAGE_KEY,
  type AdminAuthSettings,
  type AppDataState,
  type Article,
  type AuraTone,
  type ContactMessage,
  type EditorialPick,
  type GameItem,
  type MascotHeroSettings,
  type MediaItem,
  type ReviewSpotlight,
  type SiteChromeSettings,
  type StoryItem,
  type ThemeSeoSettings,
  type TrailerItem,
  type UpcomingShowcase,
} from './data/initialData';
import { clearSession, getSavedSession, saveSession } from './utils/auth';
import { auth } from './lib/firebase';
import { applyPersianFontToDocument } from './lib/fonts';
import {
  applyColorThemeToDocument,
  COLOR_THEME_STORAGE_KEY,
  loadInitialColorTheme,
  type ColorThemeId,
} from './lib/themes';
import { warmSiteImagesOnIdle } from './lib/preload';
import {
  deleteHostedMedia,
  deleteMediaBlob,
  extractIdbId,
  fetchHostedMedia,
} from './lib/mediaStorage';
import {
  matchArticleBySlug,
  matchGameBySlug,
  matchPickBySlug,
  matchTrailerBySlug,
  useAppRoute,
} from './lib/routing';
import {
  addSubscriberToFirestore,
  deleteArticleFromFirestore,
  deleteGameFromFirestore,
  fetchPublicContent,
  fetchSubscribersAdmin,
  isVerifiedAdminEmail,
  saveArticleToFirestore,
  saveGameToFirestore,
  saveSiteConfigToFirestore,
  seedInitialContentToFirestore,
} from './services/firestoreService';
import { SiteLayout } from './components/SiteChrome';
import { HomepageView } from './components/HomepageView';
import {
  bookmarkKey,
  DEFAULT_CALENDAR_RELEASES,
  DEFAULT_COMMENTS,
  DEFAULT_ENGAGEMENT_SETTINGS,
  DEFAULT_READER_STATS,
  DEFAULT_WEEKLY_POLL,
  type BookmarkTargetType,
  type CalendarRelease,
  type CommentEntry,
  type EngagementSettings,
  type WeeklyPollSettings,
} from './lib/engagement';
import { playUiSound, setSoundEnabled } from './lib/sound';
import {
  CompareGamesPage,
  ReleaseCalendarPage,
  SavedLibraryPage,
} from './components/ExtraPages';
import {
  ArticleDetailPage,
  ArticlesArchivePage,
  EditorDetailPage,
  EditorsArchivePage,
  GameDetailPage,
  GamesArchivePage,
  MascotLabPage,
  NotFoundPage,
  ReviewSpotlightPage,
  TrailerDetailPage,
  TrailersArchivePage,
  type CommentSubmitPayload,
} from './components/PageViews';
import {
  AboutPage,
  ContactPage,
  PollPage,
} from './components/SiteExtraPages';
import { AdminCmsView } from './components/AdminCmsView';
import { AdminLoginView } from './components/AdminLoginView';

function loadInitialData(): AppDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // One-time migration from v1: keep user's admin credentials and subscribers
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as Partial<AppDataState>;
        return {
          ...INITIAL_APP_STATE,
          adminAuth: {
            ...INITIAL_APP_STATE.adminAuth,
            ...(legacy.adminAuth || {}),
          },
          subscribers: Array.isArray(legacy.subscribers)
            ? legacy.subscribers
            : INITIAL_APP_STATE.subscribers,
        };
      }
      return INITIAL_APP_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    return {
      ...INITIAL_APP_STATE,
      ...parsed,
      mascotHero: {
        ...INITIAL_APP_STATE.mascotHero,
        ...(parsed.mascotHero || {}),
      },
      themeSeo: {
        ...INITIAL_APP_STATE.themeSeo,
        ...(parsed.themeSeo || {}),
        seoTitle:
          parsed.themeSeo?.seoTitle && /GAMING WORLD/i.test(parsed.themeSeo.seoTitle)
            ? INITIAL_APP_STATE.themeSeo.seoTitle
            : parsed.themeSeo?.seoTitle || INITIAL_APP_STATE.themeSeo.seoTitle,
      },
      adminAuth: {
        ...INITIAL_APP_STATE.adminAuth,
        ...(parsed.adminAuth || {}),
      },
      upcomingShowcase: {
        ...INITIAL_APP_STATE.upcomingShowcase,
        ...(parsed.upcomingShowcase || {}),
      },
      reviewSpotlight: {
        ...INITIAL_APP_STATE.reviewSpotlight,
        ...(parsed.reviewSpotlight || {}),
      },
      siteChrome: {
        ...INITIAL_APP_STATE.siteChrome,
        ...(parsed.siteChrome || {}),
        brandSubtitle:
          !parsed.siteChrome?.brandSubtitle ||
          parsed.siteChrome.brandSubtitle.trim().toUpperCase() === 'GAMING WORLD'
            ? INITIAL_APP_STATE.siteChrome.brandSubtitle
            : parsed.siteChrome.brandSubtitle,
        issueCode:
          !parsed.siteChrome?.issueCode ||
          /ISSUE #/i.test(parsed.siteChrome.issueCode)
            ? INITIAL_APP_STATE.siteChrome.issueCode
            : parsed.siteChrome.issueCode,
        heroPrimaryHref:
          parsed.siteChrome?.heroPrimaryHref || INITIAL_APP_STATE.siteChrome.heroPrimaryHref,
        heroSecondaryHref:
          parsed.siteChrome?.heroSecondaryHref || INITIAL_APP_STATE.siteChrome.heroSecondaryHref,
        navLinks:
          Array.isArray(parsed.siteChrome?.navLinks) && parsed.siteChrome.navLinks.length > 0
            ? parsed.siteChrome.navLinks
            : INITIAL_APP_STATE.siteChrome.navLinks,
        footerLinks:
          Array.isArray(parsed.siteChrome?.footerLinks) && parsed.siteChrome.footerLinks.length > 0
            ? parsed.siteChrome.footerLinks
            : INITIAL_APP_STATE.siteChrome.footerLinks,
        quickLinks:
          Array.isArray(parsed.siteChrome?.quickLinks) && parsed.siteChrome.quickLinks.length > 0
            ? parsed.siteChrome.quickLinks
            : INITIAL_APP_STATE.siteChrome.quickLinks,
        heroBgImage: parsed.siteChrome?.heroBgImage || INITIAL_APP_STATE.siteChrome.heroBgImage,
      },
      mediaItems: Array.isArray(parsed.mediaItems) ? parsed.mediaItems : [],
      articles: Array.isArray(parsed.articles) ? parsed.articles : INITIAL_APP_STATE.articles,
      games: Array.isArray(parsed.games) ? parsed.games : INITIAL_APP_STATE.games,
      trailers: Array.isArray(parsed.trailers) ? parsed.trailers : INITIAL_APP_STATE.trailers,
      editorialPicks: Array.isArray(parsed.editorialPicks)
        ? parsed.editorialPicks
        : INITIAL_APP_STATE.editorialPicks,
      subscribers: Array.isArray(parsed.subscribers)
        ? parsed.subscribers
        : INITIAL_APP_STATE.subscribers,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      comments: Array.isArray(parsed.comments) ? parsed.comments : DEFAULT_COMMENTS,
      weeklyPoll: parsed.weeklyPoll
        ? {
            ...DEFAULT_WEEKLY_POLL,
            ...parsed.weeklyPoll,
            options:
              Array.isArray(parsed.weeklyPoll.options) && parsed.weeklyPoll.options.length > 0
                ? parsed.weeklyPoll.options
                : DEFAULT_WEEKLY_POLL.options,
          }
        : DEFAULT_WEEKLY_POLL,
      releaseCalendar:
        Array.isArray(parsed.releaseCalendar) && parsed.releaseCalendar.length > 0
          ? parsed.releaseCalendar
          : DEFAULT_CALENDAR_RELEASES,
      readerStats: {
        ...DEFAULT_READER_STATS,
        ...(parsed.readerStats || {}),
      },
      engagementSettings: {
        ...DEFAULT_ENGAGEMENT_SETTINGS,
        ...(parsed.engagementSettings || {}),
      },
      stories:
        Array.isArray(parsed.stories) && parsed.stories.length > 0
          ? parsed.stories
          : INITIAL_APP_STATE.stories,
      contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
    };
  } catch {
    return INITIAL_APP_STATE;
  }
}

function loadInitialTheme(defaultPref: ThemeSeoSettings['defaultTheme']): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // ignore storage errors
  }
  if (defaultPref === 'light') return false;
  if (defaultPref === 'dark') return true;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return true;
}

export default function App() {
  const [data, setData] = useState<AppDataState>(loadInitialData);
  const dataRef = useRef(data);
  dataRef.current = data;

  const [isDark, setIsDark] = useState<boolean>(() =>
    loadInitialTheme(loadInitialData().themeSeo.defaultTheme),
  );
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;
  const [colorThemeId, setColorThemeId] = useState<ColorThemeId>(() =>
    loadInitialColorTheme(loadInitialTheme(loadInitialData().themeSeo.defaultTheme)),
  );
  const [authReady, setAuthReady] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(getSavedSession);
  const { route, search, navigate } = useAppRoute();
  const view = route.name === 'cms' ? 'cms' : 'site';

  // Subscribe to Firebase Auth readiness and admin identity
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      const admin = Boolean(user && isVerifiedAdminEmail(user.email, user.emailVerified));
      setIsFirebaseAdmin(admin);
      if (admin) {
        setIsAuthenticated(true);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Hydrate content from Firestore once auth state is ready
  useEffect(() => {
    if (!authReady) return;
    let active = true;

    (async () => {
      const remote = await fetchPublicContent(isFirebaseAdmin);
      if (!active) return;

      if (remote.articles || remote.games || remote.siteConfig) {
        setData((prev) => {
          const localArtById = new Map(prev.articles.map((a) => [a.id, a]));
          const mergedArticles = remote.articles
            ? remote.articles.map((ra) => {
                const local = localArtById.get(ra.id);
                if (!local) return ra;
                return {
                  ...ra,
                  slug: local.slug ?? ra.slug,
                  videoUrl: local.videoUrl ?? ra.videoUrl,
                  videoCaption: local.videoCaption ?? ra.videoCaption,
                };
              })
            : prev.articles;

          const localGameById = new Map(prev.games.map((g) => [g.id, g]));
          const mergedGames = remote.games
            ? remote.games.map((rg) => {
                const local = localGameById.get(rg.id);
                return local?.slug ? { ...rg, slug: local.slug } : rg;
              })
            : prev.games;

          return {
            ...prev,
            articles: mergedArticles,
            games: mergedGames,
            mascotHero: remote.siteConfig?.mascotHero ?? prev.mascotHero,
            themeSeo: remote.siteConfig?.themeSeo ?? prev.themeSeo,
            upcomingShowcase: remote.siteConfig?.upcomingShowcase
              ? {
                  ...prev.upcomingShowcase,
                  ...remote.siteConfig.upcomingShowcase,
                }
              : prev.upcomingShowcase,
            reviewSpotlight: remote.siteConfig?.reviewSpotlight ?? prev.reviewSpotlight,
          };
        });
      }

      if (isFirebaseAdmin) {
        try {
          const remoteSubs = await fetchSubscribersAdmin();
          if (active && remoteSubs.length > 0) {
            setData((prev) => ({
              ...prev,
              subscribers: Array.from(new Set([...remoteSubs, ...prev.subscribers])),
            }));
          }
        } catch {
          // ignore if subscribers collection is empty or denied
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [authReady, isFirebaseAdmin]);

  // Sync host-uploaded media list from Express server
  useEffect(() => {
    let active = true;
    void fetchHostedMedia().then((hosted) => {
      if (!active || hosted.length === 0) return;
      setData((prev) => {
        const seen = new Set(prev.mediaItems.map((m) => m.url));
        const additions = hosted.filter((h) => !seen.has(h.url));
        if (additions.length === 0) return prev;
        return { ...prev, mediaItems: [...additions, ...prev.mediaItems] };
      });
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync dark mode class and active 10-color theme palette on <html>
  useEffect(() => {
    applyColorThemeToDocument(colorThemeId, isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
      localStorage.setItem(COLOR_THEME_STORAGE_KEY, colorThemeId);
    } catch {
      // ignore storage errors
    }
  }, [colorThemeId, isDark]);

  // Apply active Persian font globally across the entire site and admin panel
  useEffect(() => {
    applyPersianFontToDocument(data.themeSeo.fontFamily);
  }, [data.themeSeo.fontFamily]);

  // Sync synthesized Web Audio UI sound preference
  useEffect(() => {
    setSoundEnabled(data.engagementSettings?.soundEffectsEnabled ?? false);
  }, [data.engagementSettings?.soundEffectsEnabled]);

  // Pre-warm primary editorial images during browser idle time so link clicks paint immediately
  const warmedRef = useRef(false);
  useEffect(() => {
    if (warmedRef.current) return;
    warmedRef.current = true;
    warmSiteImagesOnIdle(dataRef.current);
  }, []);

  // Persist app state cache to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage errors
    }
  }, [data]);

  // Sync SEO meta tags & page title dynamically per route
  useEffect(() => {
    const brand = data.siteChrome?.brandName || 'دنیای بازی';
    if (route.name === 'cms') {
      document.title = isAuthenticated
        ? `پنل مدیریت محتوا | ${brand}`
        : `ورود به پنل مدیریت | ${brand}`;
    } else if (route.name === 'articles') {
      document.title = `مقالات و اخبار | ${brand}`;
    } else if (route.name === 'article-detail') {
      const item = matchArticleBySlug(data.articles, route.slug);
      document.title = item ? `${item.title} | ${brand}` : `مقاله | ${brand}`;
    } else if (route.name === 'games') {
      document.title = `کاتالوگ بازی‌ها | ${brand}`;
    } else if (route.name === 'game-detail') {
      const item = matchGameBySlug(data.games, route.slug);
      document.title = item ? `${item.title} | ${brand}` : `بازی | ${brand}`;
    } else if (route.name === 'trailers') {
      document.title = `گالری تریلرها | ${brand}`;
    } else if (route.name === 'trailer-detail') {
      const item = matchTrailerBySlug(data.trailers, route.slug);
      document.title = item ? `${item.title} | ${brand}` : `تریلر | ${brand}`;
    } else if (route.name === 'reviews') {
      document.title = `${data.reviewSpotlight.title} | ${brand}`;
    } else if (route.name === 'editors') {
      document.title = `انتخاب سردبیر | ${brand}`;
    } else if (route.name === 'editor-detail') {
      const item = matchPickBySlug(data.editorialPicks, route.slug);
      document.title = item ? `${item.title} | ${brand}` : `انتخاب سردبیر | ${brand}`;
    } else if (route.name === 'mascot') {
      document.title = `کاراکتر سه‌بعدی | ${brand}`;
    } else if (route.name === 'compare') {
      document.title = `مقایسه بازی‌ها | ${brand}`;
    } else if (route.name === 'calendar') {
      document.title = `تقویم انتشار بازی‌ها | ${brand}`;
    } else if (route.name === 'saved') {
      document.title = `علاقه‌مندی‌ها و مدال‌ها | ${brand}`;
    } else if (route.name === 'poll') {
      document.title = `نظرسنجی هفتگی | ${brand}`;
    } else if (route.name === 'about') {
      document.title = `درباره ما | ${brand}`;
    } else if (route.name === 'contact') {
      document.title = `تماس با ما | ${brand}`;
    } else {
      document.title = data.themeSeo.seoTitle;
    }
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', data.themeSeo.seoDescription);
    }
  }, [
    route,
    isAuthenticated,
    data.articles,
    data.games,
    data.trailers,
    data.editorialPicks,
    data.reviewSpotlight.title,
    data.siteChrome?.brandName,
    data.themeSeo.seoTitle,
    data.themeSeo.seoDescription,
  ]);

  const syncSiteConfig = useCallback(
    (next: {
      mascotHero: MascotHeroSettings;
      themeSeo: ThemeSeoSettings;
      upcomingShowcase: UpcomingShowcase;
      reviewSpotlight: ReviewSpotlight;
    }) => {
      if (!isFirebaseAdmin) return;
      void saveSiteConfigToFirestore(next).catch((err) => {
        console.error('Failed to sync site config:', err);
      });
    },
    [isFirebaseAdmin],
  );

  const handleOpenCms = useCallback(() => {
    navigate('/cms');
  }, [navigate]);

  const handleBackToSite = useCallback(() => {
    navigate('/');
  }, [navigate]);

  const handleLoginSuccess = useCallback((remember: boolean) => {
    saveSession(remember);
    setIsAuthenticated(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleLogout = useCallback(() => {
    clearSession();
    setIsAuthenticated(false);
    if (auth.currentUser) {
      void signOut(auth).catch(() => {});
    }
    navigate('/');
  }, [navigate]);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      applyColorThemeToDocument(colorThemeId, next);
      return next;
    });
  }, [colorThemeId]);

  const handleSelectColorTheme = useCallback((id: ColorThemeId, mode?: 'dark' | 'light') => {
    const nextDark = mode ? mode === 'dark' : isDarkRef.current;
    applyColorThemeToDocument(id, nextDark);
    setColorThemeId(id);
    if (mode) setIsDark(nextDark);
    try {
      localStorage.setItem(COLOR_THEME_STORAGE_KEY, id);
      if (mode) localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleChangeAura = useCallback(
    (tone: AuraTone) => {
      const nextMascotHero = { ...dataRef.current.mascotHero, auraTone: tone };
      setData((prev) => ({
        ...prev,
        mascotHero: nextMascotHero,
      }));
      syncSiteConfig({
        mascotHero: nextMascotHero,
        themeSeo: dataRef.current.themeSeo,
        upcomingShowcase: dataRef.current.upcomingShowcase,
        reviewSpotlight: dataRef.current.reviewSpotlight,
      });
    },
    [syncSiteConfig],
  );

  const handleSubscribe = useCallback(
    (email: string): boolean => {
      const normalized = email.trim().toLowerCase();
      if (dataRef.current.subscribers.includes(normalized)) return false;
      setData((prev) => ({
        ...prev,
        subscribers: [...prev.subscribers, normalized],
      }));
      void addSubscriberToFirestore(normalized).catch((err) => {
        console.warn('Newsletter Firestore save skipped:', err);
      });
      return true;
    },
    [],
  );

  const handleAddArticle = useCallback(
    (article: Omit<Article, 'id'>) => {
      const newItem: Article = { ...article, id: `art-${Date.now()}` };
      setData((prev) => ({ ...prev, articles: [newItem, ...prev.articles] }));
      if (isFirebaseAdmin) {
        void saveArticleToFirestore(newItem, true).catch((err) => {
          console.error('Failed to add article:', err);
        });
      }
    },
    [isFirebaseAdmin],
  );

  const handleUpdateArticle = useCallback(
    (id: string, patch: Partial<Article>) => {
      const existing = dataRef.current.articles.find((a) => a.id === id);
      const updated = existing ? { ...existing, ...patch } : null;
      setData((prev) => ({
        ...prev,
        articles: prev.articles.map((art) => (art.id === id ? { ...art, ...patch } : art)),
      }));
      if (isFirebaseAdmin && updated) {
        void saveArticleToFirestore(updated, false).catch((err) => {
          console.error('Failed to update article:', err);
        });
      }
    },
    [isFirebaseAdmin],
  );

  const handleDeleteArticle = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        articles: prev.articles.filter((art) => art.id !== id),
      }));
      if (isFirebaseAdmin) {
        void deleteArticleFromFirestore(id).catch((err) => {
          console.error('Failed to delete article:', err);
        });
      }
    },
    [isFirebaseAdmin],
  );

  const handleAddGame = useCallback(
    (game: Omit<GameItem, 'id'>) => {
      const newGame: GameItem = { ...game, id: `game-${Date.now()}` };
      setData((prev) => ({ ...prev, games: [newGame, ...prev.games] }));
      if (isFirebaseAdmin) {
        void saveGameToFirestore(newGame, true).catch((err) => {
          console.error('Failed to add game:', err);
        });
      }
    },
    [isFirebaseAdmin],
  );

  const handleUpdateGame = useCallback(
    (id: string, patch: Partial<GameItem>) => {
      const existing = dataRef.current.games.find((g) => g.id === id);
      const updated = existing ? { ...existing, ...patch } : null;
      setData((prev) => ({
        ...prev,
        games: prev.games.map((g) => (g.id === id ? { ...g, ...patch } : g)),
      }));
      if (isFirebaseAdmin && updated) {
        void saveGameToFirestore(updated, false).catch((err) => {
          console.error('Failed to update game:', err);
        });
      }
    },
    [isFirebaseAdmin],
  );

  const handleDeleteGame = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        games: prev.games.filter((g) => g.id !== id),
      }));
      if (isFirebaseAdmin) {
        void deleteGameFromFirestore(id).catch((err) => {
          console.error('Failed to delete game:', err);
        });
      }
    },
    [isFirebaseAdmin],
  );

  const handleUpdateReviewSpotlight = useCallback(
    (reviewSpotlight: ReviewSpotlight) => {
      setData((prev) => ({ ...prev, reviewSpotlight }));
      syncSiteConfig({
        mascotHero: dataRef.current.mascotHero,
        themeSeo: dataRef.current.themeSeo,
        upcomingShowcase: dataRef.current.upcomingShowcase,
        reviewSpotlight,
      });
    },
    [syncSiteConfig],
  );

  const handleUpdateUpcomingShowcase = useCallback(
    (upcomingShowcase: UpcomingShowcase) => {
      setData((prev) => ({ ...prev, upcomingShowcase }));
      syncSiteConfig({
        mascotHero: dataRef.current.mascotHero,
        themeSeo: dataRef.current.themeSeo,
        upcomingShowcase,
        reviewSpotlight: dataRef.current.reviewSpotlight,
      });
    },
    [syncSiteConfig],
  );

  const handleUpdateMascotHero = useCallback(
    (mascotHero: MascotHeroSettings) => {
      setData((prev) => ({ ...prev, mascotHero }));
      syncSiteConfig({
        mascotHero,
        themeSeo: dataRef.current.themeSeo,
        upcomingShowcase: dataRef.current.upcomingShowcase,
        reviewSpotlight: dataRef.current.reviewSpotlight,
      });
    },
    [syncSiteConfig],
  );

  const handleUpdateThemeSeo = useCallback(
    (themeSeo: ThemeSeoSettings) => {
      setData((prev) => ({ ...prev, themeSeo }));
      if (themeSeo.defaultTheme === 'dark') {
        setIsDark(true);
      } else if (themeSeo.defaultTheme === 'light') {
        setIsDark(false);
      }
      syncSiteConfig({
        mascotHero: dataRef.current.mascotHero,
        themeSeo,
        upcomingShowcase: dataRef.current.upcomingShowcase,
        reviewSpotlight: dataRef.current.reviewSpotlight,
      });
    },
    [syncSiteConfig],
  );

  const handleUpdateAdminAuth = useCallback((adminAuth: AdminAuthSettings) => {
    setData((prev) => ({ ...prev, adminAuth }));
  }, []);

  const handleAddTrailer = useCallback((trailer: Omit<TrailerItem, 'id'>) => {
    const newTrailer: TrailerItem = { ...trailer, id: `tr-${Date.now()}` };
    setData((prev) => ({ ...prev, trailers: [newTrailer, ...prev.trailers] }));
  }, []);

  const handleUpdateTrailer = useCallback((id: string, patch: Partial<TrailerItem>) => {
    setData((prev) => ({
      ...prev,
      trailers: prev.trailers.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const handleDeleteTrailer = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      trailers: prev.trailers.filter((t) => t.id !== id),
    }));
  }, []);

  const handleAddPick = useCallback((pick: Omit<EditorialPick, 'id'>) => {
    const newPick: EditorialPick = { ...pick, id: `pick-${Date.now()}` };
    setData((prev) => ({ ...prev, editorialPicks: [newPick, ...prev.editorialPicks] }));
  }, []);

  const handleUpdatePick = useCallback((id: string, patch: Partial<EditorialPick>) => {
    setData((prev) => ({
      ...prev,
      editorialPicks: prev.editorialPicks.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const handleDeletePick = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      editorialPicks: prev.editorialPicks.filter((p) => p.id !== id),
    }));
  }, []);

  const handleUpdateSiteChrome = useCallback((siteChrome: SiteChromeSettings) => {
    setData((prev) => ({ ...prev, siteChrome }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setData((prev) => {
      const current = prev.engagementSettings || DEFAULT_ENGAGEMENT_SETTINGS;
      const nextEnabled = !current.soundEffectsEnabled;
      setSoundEnabled(nextEnabled);
      if (nextEnabled) playUiSound('chime');
      return {
        ...prev,
        engagementSettings: { ...current, soundEffectsEnabled: nextEnabled },
      };
    });
  }, []);

  const handleToggleBookmark = useCallback((type: BookmarkTargetType, id: string) => {
    const key = bookmarkKey(type, id);
    setData((prev) => {
      const list = prev.bookmarks || [];
      const exists = list.some((b) => b.key === key);
      const nextBookmarks = exists
        ? list.filter((b) => b.key !== key)
        : [{ key, type, id, savedAt: new Date().toISOString() }, ...list];
      return { ...prev, bookmarks: nextBookmarks };
    });
  }, []);

  const handleToggleReminder = useCallback((releaseId: string) => {
    setData((prev) => {
      const list = prev.reminders || [];
      const exists = list.includes(releaseId);
      const nextReminders = exists
        ? list.filter((r) => r !== releaseId)
        : [...list, releaseId];
      return { ...prev, reminders: nextReminders };
    });
  }, []);

  const handleVotePoll = useCallback((optionId: string) => {
    setData((prev) => {
      const poll = prev.weeklyPoll || DEFAULT_WEEKLY_POLL;
      if (poll.userVotedOptionId === optionId) return prev;
      const nextOptions = poll.options.map((opt) => {
        if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
        if (poll.userVotedOptionId && opt.id === poll.userVotedOptionId) {
          return { ...opt, votes: Math.max(0, opt.votes - 1) };
        }
        return opt;
      });
      const stats = prev.readerStats || DEFAULT_READER_STATS;
      return {
        ...prev,
        weeklyPoll: { ...poll, options: nextOptions, userVotedOptionId: optionId },
        readerStats: { ...stats, votesCast: stats.votesCast + (poll.userVotedOptionId ? 0 : 1) },
      };
    });
  }, []);

  const handleAddComment = useCallback((payload: CommentSubmitPayload) => {
    const autoApprove = dataRef.current.engagementSettings?.autoApproveComments ?? true;
    const entry: CommentEntry = {
      id: `cmt-${Date.now()}`,
      ...payload,
      createdAt: 'لحظاتی پیش',
      approved: autoApprove,
    };
    setData((prev) => {
      const stats = prev.readerStats || DEFAULT_READER_STATS;
      return {
        ...prev,
        comments: [entry, ...(prev.comments || [])],
        readerStats: { ...stats, commentsPosted: stats.commentsPosted + 1 },
      };
    });
  }, []);

  const handleUpdateComment = useCallback((id: string, patch: Partial<CommentEntry>) => {
    setData((prev) => ({
      ...prev,
      comments: (prev.comments || []).map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const handleDeleteComment = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      comments: (prev.comments || []).filter((c) => c.id !== id),
    }));
  }, []);

  const handleUpdateWeeklyPoll = useCallback((weeklyPoll: WeeklyPollSettings) => {
    setData((prev) => ({ ...prev, weeklyPoll }));
  }, []);

  const handleUpdateReleaseCalendar = useCallback((releaseCalendar: CalendarRelease[]) => {
    setData((prev) => ({ ...prev, releaseCalendar }));
  }, []);

  const handleUpdateEngagementSettings = useCallback((engagementSettings: EngagementSettings) => {
    setSoundEnabled(engagementSettings.soundEffectsEnabled);
    setData((prev) => ({ ...prev, engagementSettings }));
  }, []);

  const handleRecordArticleRead = useCallback(() => {
    setData((prev) => {
      const stats = prev.readerStats || DEFAULT_READER_STATS;
      return { ...prev, readerStats: { ...stats, articlesRead: stats.articlesRead + 1 } };
    });
  }, []);

  const handleRecordCompare = useCallback(() => {
    setData((prev) => {
      const stats = prev.readerStats || DEFAULT_READER_STATS;
      return { ...prev, readerStats: { ...stats, gamesCompared: stats.gamesCompared + 1 } };
    });
  }, []);

  const handleRecordCardDownload = useCallback(() => {
    setData((prev) => {
      const stats = prev.readerStats || DEFAULT_READER_STATS;
      return { ...prev, readerStats: { ...stats, cardsDownloaded: stats.cardsDownloaded + 1 } };
    });
  }, []);

  const handleAddMedia = useCallback((item: MediaItem) => {
    setData((prev) => ({ ...prev, mediaItems: [item, ...prev.mediaItems] }));
  }, []);

  const handleDeleteMedia = useCallback((id: string) => {
    const target = dataRef.current.mediaItems.find((m) => m.id === id);
    const idbId = extractIdbId(target?.url);
    if (idbId) {
      void deleteMediaBlob(idbId);
    }
    if (target?.source === 'host' && auth.currentUser) {
      void auth.currentUser.getIdToken().then((token) => deleteHostedMedia(target.id, token));
    }
    setData((prev) => ({
      ...prev,
      mediaItems: prev.mediaItems.filter((m) => m.id !== id),
    }));
  }, []);

  const handleAddStory = useCallback((story: Omit<StoryItem, 'id' | 'createdAt' | 'likes'>) => {
    const newStory: StoryItem = {
      ...story,
      id: `st-${Date.now()}`,
      createdAt: 'لحظاتی پیش',
      likes: 0,
      isUserCreated: true,
    };
    setData((prev) => ({
      ...prev,
      stories: [newStory, ...(prev.stories || [])],
    }));
  }, []);

  const handleDeleteStory = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      stories: (prev.stories || []).filter((s) => s.id !== id),
    }));
  }, []);

  const handleLikeStory = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      stories: (prev.stories || []).map((s) => (s.id === id ? { ...s, likes: s.likes + 1 } : s)),
    }));
  }, []);

  const handleSubmitContact = useCallback((msg: Omit<ContactMessage, 'id' | 'createdAt'>) => {
    const entry: ContactMessage = {
      ...msg,
      id: `msg-${Date.now()}`,
      createdAt: new Date().toLocaleDateString('fa-IR'),
    };
    setData((prev) => ({
      ...prev,
      contactMessages: [entry, ...(prev.contactMessages || [])],
    }));
  }, []);

  const handleResetDefaults = useCallback(() => {
    const nextState: AppDataState = {
      ...INITIAL_APP_STATE,
      adminAuth: dataRef.current.adminAuth,
      mediaItems: dataRef.current.mediaItems,
    };
    setData(nextState);
    setIsDark(true);
    if (isFirebaseAdmin) {
      void seedInitialContentToFirestore(nextState).catch((err) => {
        console.error('Failed to seed defaults:', err);
      });
    }
  }, [isFirebaseAdmin]);

  return (
    <MotionConfig reducedMotion="user">
      {view === 'cms' ? (
        isAuthenticated ? (
          <div key="view-cms">
            <AdminCmsView
              data={data}
              isDark={isDark}
              colorThemeId={colorThemeId}
              onSelectColorTheme={handleSelectColorTheme}
              onToggleTheme={handleToggleTheme}
              onBackToSite={handleBackToSite}
              onLogout={handleLogout}
              onAddArticle={handleAddArticle}
              onUpdateArticle={handleUpdateArticle}
              onDeleteArticle={handleDeleteArticle}
              onAddGame={handleAddGame}
              onUpdateGame={handleUpdateGame}
              onDeleteGame={handleDeleteGame}
              onUpdateReviewSpotlight={handleUpdateReviewSpotlight}
              onUpdateUpcomingShowcase={handleUpdateUpcomingShowcase}
              onUpdateMascotHero={handleUpdateMascotHero}
              onUpdateThemeSeo={handleUpdateThemeSeo}
              onUpdateAdminAuth={handleUpdateAdminAuth}
              onAddTrailer={handleAddTrailer}
              onUpdateTrailer={handleUpdateTrailer}
              onDeleteTrailer={handleDeleteTrailer}
              onAddPick={handleAddPick}
              onUpdatePick={handleUpdatePick}
              onDeletePick={handleDeletePick}
              onUpdateSiteChrome={handleUpdateSiteChrome}
              onUpdateWeeklyPoll={handleUpdateWeeklyPoll}
              onUpdateReleaseCalendar={handleUpdateReleaseCalendar}
              onUpdateEngagementSettings={handleUpdateEngagementSettings}
              onUpdateComment={handleUpdateComment}
              onDeleteComment={handleDeleteComment}
              onAddMedia={handleAddMedia}
              onDeleteMedia={handleDeleteMedia}
              onResetDefaults={handleResetDefaults}
            />
          </div>
        ) : (
          <div key="view-cms-login">
            <AdminLoginView
              adminAuth={data.adminAuth}
              isDark={isDark}
              colorThemeId={colorThemeId}
              onSelectColorTheme={handleSelectColorTheme}
              onToggleTheme={handleToggleTheme}
              onSuccess={handleLoginSuccess}
              onBackToSite={handleBackToSite}
            />
          </div>
        )
      ) : (
        <div key="view-site">
          <SiteLayout
            data={data}
            route={route}
            isDark={isDark}
            colorThemeId={colorThemeId}
            soundEnabled={data.engagementSettings?.soundEffectsEnabled ?? false}
            onToggleSound={handleToggleSound}
            onSelectColorTheme={handleSelectColorTheme}
            onToggleTheme={handleToggleTheme}
            onOpenCms={handleOpenCms}
            onSubscribe={handleSubscribe}
          >
            {route.name === 'home' && (
              <HomepageView
                data={data}
                isDark={isDark}
                onAddStory={handleAddStory}
                onDeleteStory={handleDeleteStory}
                onLikeStory={handleLikeStory}
              />
            )}
            {route.name === 'articles' && (
              <ArticlesArchivePage
                data={data}
                search={search}
                onToggleBookmark={handleToggleBookmark}
              />
            )}
            {route.name === 'article-detail' && (
              <ArticleDetailPage
                data={data}
                slug={route.slug}
                onToggleBookmark={handleToggleBookmark}
                onAddComment={handleAddComment}
                onRecordArticleRead={handleRecordArticleRead}
              />
            )}
            {route.name === 'games' && (
              <GamesArchivePage
                data={data}
                search={search}
                onToggleBookmark={handleToggleBookmark}
              />
            )}
            {route.name === 'game-detail' && (
              <GameDetailPage
                data={data}
                slug={route.slug}
                onToggleBookmark={handleToggleBookmark}
                onAddComment={handleAddComment}
                onRecordCardDownload={handleRecordCardDownload}
              />
            )}
            {route.name === 'trailers' && (
              <TrailersArchivePage
                data={data}
                search={search}
                onToggleBookmark={handleToggleBookmark}
              />
            )}
            {route.name === 'trailer-detail' && (
              <TrailerDetailPage data={data} slug={route.slug} />
            )}
            {route.name === 'reviews' && (
              <ReviewSpotlightPage data={data} onRecordCardDownload={handleRecordCardDownload} />
            )}
            {route.name === 'editors' && <EditorsArchivePage data={data} />}
            {route.name === 'editor-detail' && (
              <EditorDetailPage
                data={data}
                slug={route.slug}
                onToggleBookmark={handleToggleBookmark}
                onAddComment={handleAddComment}
                onRecordArticleRead={handleRecordArticleRead}
              />
            )}
            {route.name === 'mascot' && (
              <MascotLabPage data={data} onChangeAura={handleChangeAura} />
            )}
            {route.name === 'compare' && (
              <CompareGamesPage data={data} onRecordCompare={handleRecordCompare} />
            )}
            {route.name === 'calendar' && (
              <ReleaseCalendarPage data={data} onToggleReminder={handleToggleReminder} />
            )}
            {route.name === 'saved' && (
              <SavedLibraryPage
                data={data}
                onToggleBookmark={handleToggleBookmark}
                onToggleReminder={handleToggleReminder}
              />
            )}
            {route.name === 'poll' && <PollPage data={data} onVotePoll={handleVotePoll} />}
            {route.name === 'about' && <AboutPage data={data} />}
            {route.name === 'contact' && (
              <ContactPage data={data} onSubmitContact={handleSubmitContact} />
            )}
            {route.name === 'not-found' && <NotFoundPage path={route.path} />}
          </SiteLayout>
        </div>
      )}
    </MotionConfig>
  );
}
