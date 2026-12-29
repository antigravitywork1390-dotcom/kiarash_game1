import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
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
  type GameItem,
  type MascotHeroSettings,
  type ReviewSpotlight,
  type ThemeSeoSettings,
  type UpcomingShowcase,
} from './data/initialData';
import { clearSession, getSavedSession, saveSession } from './utils/auth';
import { auth } from './lib/firebase';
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
import { HomepageView } from './components/HomepageView';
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
      articles: Array.isArray(parsed.articles) ? parsed.articles : INITIAL_APP_STATE.articles,
      games: Array.isArray(parsed.games) ? parsed.games : INITIAL_APP_STATE.games,
      trailers: Array.isArray(parsed.trailers) ? parsed.trailers : INITIAL_APP_STATE.trailers,
      editorialPicks: Array.isArray(parsed.editorialPicks)
        ? parsed.editorialPicks
        : INITIAL_APP_STATE.editorialPicks,
      subscribers: Array.isArray(parsed.subscribers)
        ? parsed.subscribers
        : INITIAL_APP_STATE.subscribers,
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
  const [authReady, setAuthReady] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(getSavedSession);
  const [view, setView] = useState<'home' | 'cms'>(() =>
    typeof window !== 'undefined' && window.location.hash === '#cms' ? 'cms' : 'home',
  );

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
        setData((prev) => ({
          ...prev,
          articles: remote.articles ?? prev.articles,
          games: remote.games ?? prev.games,
          mascotHero: remote.siteConfig?.mascotHero ?? prev.mascotHero,
          themeSeo: remote.siteConfig?.themeSeo ?? prev.themeSeo,
          upcomingShowcase: remote.siteConfig?.upcomingShowcase ?? prev.upcomingShowcase,
          reviewSpotlight: remote.siteConfig?.reviewSpotlight ?? prev.reviewSpotlight,
        }));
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

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Persist app state cache to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage errors
    }
  }, [data]);

  // Sync SEO meta tags from CMS settings
  useEffect(() => {
    if (view === 'cms') {
      document.title = isAuthenticated
        ? 'پنل مدیریت محتوا | GAMING WORLD CMS'
        : 'ورود به پنل مدیریت | GAMING WORLD CMS';
    } else {
      document.title = data.themeSeo.seoTitle;
    }
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', data.themeSeo.seoDescription);
    }
  }, [view, isAuthenticated, data.themeSeo.seoTitle, data.themeSeo.seoDescription]);

  // Keep hash synchronized with view switch
  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#cms') {
        setView('cms');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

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
    setView('cms');
    window.history.replaceState(null, '', '#cms');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleBackToSite = useCallback(() => {
    setView('home');
    window.history.replaceState(null, '', '#hero');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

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
    setView('home');
    window.history.replaceState(null, '', '#hero');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => !prev);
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

  const handleResetDefaults = useCallback(() => {
    const nextState: AppDataState = {
      ...INITIAL_APP_STATE,
      adminAuth: dataRef.current.adminAuth,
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
      <AnimatePresence mode="wait">
        {view === 'cms' ? (
          isAuthenticated ? (
            <motion.div
              key="view-cms"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              <AdminCmsView
                data={data}
                isDark={isDark}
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
                onResetDefaults={handleResetDefaults}
              />
            </motion.div>
          ) : (
            <motion.div
              key="view-cms-login"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              <AdminLoginView
                adminAuth={data.adminAuth}
                isDark={isDark}
                onToggleTheme={handleToggleTheme}
                onSuccess={handleLoginSuccess}
                onBackToSite={handleBackToSite}
              />
            </motion.div>
          )
        ) : (
          <motion.div
            key="view-home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <HomepageView
              data={data}
              isDark={isDark}
              onToggleTheme={handleToggleTheme}
              onOpenCms={handleOpenCms}
              onChangeAura={handleChangeAura}
              onSubscribe={handleSubscribe}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
