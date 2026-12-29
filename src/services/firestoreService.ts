import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type {
  AppDataState,
  Article,
  GameItem,
  MascotHeroSettings,
  ReviewSpotlight,
  ThemeSeoSettings,
  UpcomingShowcase,
} from '../data/initialData';

export interface SiteConfigPayload {
  mascotHero: MascotHeroSettings;
  themeSeo: ThemeSeoSettings;
  upcomingShowcase: UpcomingShowcase;
  reviewSpotlight: ReviewSpotlight;
}

export function isVerifiedAdminEmail(email?: string | null, emailVerified?: boolean | null): boolean {
  return Boolean(emailVerified && email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase());
}

function makeSubscriberId(email: string): string {
  const normalized = email.trim().toLowerCase();
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const safePrefix = normalized.replace(/[^a-z0-9]/g, '').slice(0, 16) || 'user';
  return `sub_${safePrefix}_${(hash >>> 0).toString(36)}`;
}

function sanitizeArticleForFirestore(article: Article) {
  const base: Record<string, unknown> = {
    id: article.id,
    title: article.title.slice(0, 240),
    summary: article.summary.slice(0, 800),
    content: article.content.slice(0, 20000),
    category: article.category,
    date: article.date.slice(0, 64),
    isoDate: article.isoDate.slice(0, 32),
    readTime: article.readTime.slice(0, 40),
    author: article.author.slice(0, 100),
    image: article.image.slice(0, 1024),
    status: article.status,
  };
  if (typeof article.shortTitle === 'string') {
    base.shortTitle = article.shortTitle.slice(0, 160);
  }
  if (typeof article.featuredLead === 'boolean') {
    base.featuredLead = article.featuredLead;
  }
  if (article.tone) {
    base.tone = article.tone;
  }
  return base;
}

function sanitizeGameForFirestore(game: GameItem) {
  const cleanPlatforms = game.platforms
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 6);
  const base: Record<string, unknown> = {
    id: game.id,
    title: game.title.slice(0, 160),
    englishTitle: game.englishTitle.slice(0, 160),
    shortTitle: game.shortTitle.slice(0, 120),
    genre: game.genre,
    genreLabel: game.genreLabel.slice(0, 80),
    platforms: cleanPlatforms.length > 0 ? cleanPlatforms : ['Steam'],
    platformText: game.platformText.slice(0, 120),
    score: Math.min(10, Math.max(0, Number(game.score) || 0)),
    releaseOrder: Math.min(100000, Math.max(0, Number(game.releaseOrder) || 0)),
    summary: game.summary.slice(0, 800),
    fullReview: game.fullReview.slice(0, 15000),
    developer: game.developer.slice(0, 120),
    releaseDate: game.releaseDate.slice(0, 64),
    image: game.image.slice(0, 1024),
  };
  if (typeof game.featured === 'boolean') {
    base.featured = game.featured;
  }
  return base;
}

export async function fetchPublicContent(isAdminUser: boolean): Promise<{
  articles: Article[] | null;
  games: GameItem[] | null;
  siteConfig: SiteConfigPayload | null;
}> {
  const articlesPath = 'articles';
  const gamesPath = 'games';
  const settingsPath = 'settings/site_config';

  let articles: Article[] | null = null;
  let games: GameItem[] | null = null;
  let siteConfig: SiteConfigPayload | null = null;

  try {
    const articlesQuery = isAdminUser
      ? query(collection(db, articlesPath), limit(50))
      : query(collection(db, articlesPath), where('status', '==', 'published'), limit(50));
    const snap = await getDocs(articlesQuery);
    if (!snap.empty) {
      articles = snap.docs.map((d) => d.data() as Article);
    }
  } catch (error) {
    console.warn('Firestore articles read skipped:', error);
  }

  try {
    const snap = await getDocs(query(collection(db, gamesPath), limit(50)));
    if (!snap.empty) {
      games = snap.docs.map((d) => d.data() as GameItem);
    }
  } catch (error) {
    console.warn('Firestore games read skipped:', error);
  }

  try {
    const snap = await getDoc(doc(db, 'settings', 'site_config'));
    if (snap.exists()) {
      const d = snap.data() as SiteConfigPayload;
      if (d.mascotHero && d.themeSeo && d.upcomingShowcase && d.reviewSpotlight) {
        siteConfig = {
          mascotHero: d.mascotHero,
          themeSeo: d.themeSeo,
          upcomingShowcase: d.upcomingShowcase,
          reviewSpotlight: d.reviewSpotlight,
        };
      }
    }
  } catch (error) {
    console.warn(`Firestore ${settingsPath} read skipped:`, error);
  }

  return { articles, games, siteConfig };
}

export async function fetchSubscribersAdmin(): Promise<string[]> {
  const path = 'subscribers';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => (d.data() as { email?: string }).email || '')
      .filter(Boolean);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addSubscriberToFirestore(email: string): Promise<void> {
  const subId = makeSubscriberId(email);
  const path = `subscribers/${subId}`;
  try {
    await setDoc(doc(db, 'subscribers', subId), {
      email: email.trim().toLowerCase(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveArticleToFirestore(article: Article, isNew: boolean): Promise<void> {
  const path = `articles/${article.id}`;
  const payload = sanitizeArticleForFirestore(article);
  try {
    if (isNew) {
      await setDoc(doc(db, 'articles', article.id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { id: _id, ...updateFields } = payload;
      await updateDoc(doc(db, 'articles', article.id), {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteArticleFromFirestore(id: string): Promise<void> {
  const path = `articles/${id}`;
  try {
    await deleteDoc(doc(db, 'articles', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveGameToFirestore(game: GameItem, isNew: boolean): Promise<void> {
  const path = `games/${game.id}`;
  const payload = sanitizeGameForFirestore(game);
  try {
    if (isNew) {
      await setDoc(doc(db, 'games', game.id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { id: _id, ...updateFields } = payload;
      await updateDoc(doc(db, 'games', game.id), {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteGameFromFirestore(id: string): Promise<void> {
  const path = `games/${id}`;
  try {
    await deleteDoc(doc(db, 'games', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSiteConfigToFirestore(config: SiteConfigPayload): Promise<void> {
  const path = 'settings/site_config';
  try {
    const ref = doc(db, 'settings', 'site_config');
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        mascotHero: config.mascotHero,
        themeSeo: config.themeSeo,
        upcomingShowcase: config.upcomingShowcase,
        reviewSpotlight: config.reviewSpotlight,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        mascotHero: config.mascotHero,
        themeSeo: config.themeSeo,
        upcomingShowcase: config.upcomingShowcase,
        reviewSpotlight: config.reviewSpotlight,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedInitialContentToFirestore(state: AppDataState): Promise<void> {
  const path = 'settings/site_config';
  try {
    const batch = writeBatch(db);
    state.articles.slice(0, 10).forEach((article) => {
      batch.set(doc(db, 'articles', article.id), {
        ...sanitizeArticleForFirestore(article),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    state.games.slice(0, 10).forEach((game) => {
      batch.set(doc(db, 'games', game.id), {
        ...sanitizeGameForFirestore(game),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    batch.set(doc(db, 'settings', 'site_config'), {
      mascotHero: state.mascotHero,
      themeSeo: state.themeSeo,
      upcomingShowcase: state.upcomingShowcase,
      reviewSpotlight: state.reviewSpotlight,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
