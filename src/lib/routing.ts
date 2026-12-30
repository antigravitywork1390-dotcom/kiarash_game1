import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Article, EditorialPick, GameItem, TrailerItem } from '../data/initialData';

export type AppRoute =
  | { name: 'home' }
  | { name: 'articles' }
  | { name: 'article-detail'; slug: string }
  | { name: 'games' }
  | { name: 'game-detail'; slug: string }
  | { name: 'trailers' }
  | { name: 'trailer-detail'; slug: string }
  | { name: 'reviews' }
  | { name: 'editors' }
  | { name: 'editor-detail'; slug: string }
  | { name: 'mascot' }
  | { name: 'compare' }
  | { name: 'calendar' }
  | { name: 'saved' }
  | { name: 'poll' }
  | { name: 'about' }
  | { name: 'contact' }
  | { name: 'cms' }
  | { name: 'not-found'; path: string };

const NAV_EVENT = 'gw:navigate';

/**
 * Generates a clean, stable, URL-safe slug supporting both English and Persian text.
 */
export function makeSlug(input?: string, fallbackId = 'item'): string {
  const raw = (input || '').trim();
  if (!raw) return fallbackId;
  const cleaned = raw
    .toLowerCase()
    .replace(/[\u200c\u200f\u200e]+/g, '-') // ZWNJ / bidi -> hyphen
    .replace(/[^a-z0-9\u0600-\u06ff\s-]+/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || fallbackId;
}

export function getArticleSlug(article: Pick<Article, 'id' | 'slug' | 'title'>): string {
  return article.slug ? makeSlug(article.slug, article.id) : makeSlug(article.title, article.id);
}

export function getGameSlug(game: Pick<GameItem, 'id' | 'slug' | 'englishTitle' | 'title'>): string {
  return game.slug
    ? makeSlug(game.slug, game.id)
    : makeSlug(game.englishTitle || game.title, game.id);
}

export function getTrailerSlug(trailer: Pick<TrailerItem, 'id' | 'slug' | 'title'>): string {
  return trailer.slug ? makeSlug(trailer.slug, trailer.id) : makeSlug(trailer.title, trailer.id);
}

export function getPickSlug(pick: Pick<EditorialPick, 'id' | 'slug' | 'title'>): string {
  return pick.slug ? makeSlug(pick.slug, pick.id) : makeSlug(pick.title, pick.id);
}

export function encodePathSegment(slug: string): string {
  return encodeURIComponent(slug);
}

export function getArticleUrl(article: Pick<Article, 'id' | 'slug' | 'title'>): string {
  return `/articles/${encodePathSegment(getArticleSlug(article))}`;
}

export function getGameUrl(game: Pick<GameItem, 'id' | 'slug' | 'englishTitle' | 'title'>): string {
  return `/games/${encodePathSegment(getGameSlug(game))}`;
}

export function getTrailerUrl(trailer: Pick<TrailerItem, 'id' | 'slug' | 'title'>): string {
  return `/trailers/${encodePathSegment(getTrailerSlug(trailer))}`;
}

export function getPickUrl(pick: Pick<EditorialPick, 'id' | 'slug' | 'title'>): string {
  return `/editors-choice/${encodePathSegment(getPickSlug(pick))}`;
}

export function getAbsoluteUrl(pathname: string): string {
  if (typeof window === 'undefined') return pathname;
  return `${window.location.origin}${pathname}`;
}

export function parseRoute(pathname: string, hash = ''): AppRoute {
  // Backward compatibility with legacy #cms links
  if (hash === '#cms') return { name: 'cms' };

  const normalized = (pathname || '/').replace(/\/+$/, '') || '/';
  if (normalized === '/') return { name: 'home' };
  if (normalized === '/cms' || normalized === '/admin') return { name: 'cms' };
  if (normalized === '/articles' || normalized === '/news') return { name: 'articles' };
  if (normalized === '/games') return { name: 'games' };
  if (normalized === '/trailers') return { name: 'trailers' };
  if (normalized === '/reviews') return { name: 'reviews' };
  if (normalized === '/editors-choice' || normalized === '/editors') return { name: 'editors' };
  if (normalized === '/mascot') return { name: 'mascot' };
  if (normalized === '/compare') return { name: 'compare' };
  if (normalized === '/calendar') return { name: 'calendar' };
  if (normalized === '/saved' || normalized === '/bookmarks') return { name: 'saved' };
  if (normalized === '/poll') return { name: 'poll' };
  if (normalized === '/about') return { name: 'about' };
  if (normalized === '/contact') return { name: 'contact' };

  const safeDecode = (val: string) => {
    try {
      return decodeURIComponent(val);
    } catch {
      return val;
    }
  };

  if (normalized.startsWith('/articles/')) {
    const slug = safeDecode(normalized.slice('/articles/'.length));
    if (slug) return { name: 'article-detail', slug };
  }
  if (normalized.startsWith('/news/')) {
    const slug = safeDecode(normalized.slice('/news/'.length));
    if (slug) return { name: 'article-detail', slug };
  }
  if (normalized.startsWith('/games/')) {
    const slug = safeDecode(normalized.slice('/games/'.length));
    if (slug) return { name: 'game-detail', slug };
  }
  if (normalized.startsWith('/trailers/')) {
    const slug = safeDecode(normalized.slice('/trailers/'.length));
    if (slug) return { name: 'trailer-detail', slug };
  }
  if (normalized.startsWith('/editors-choice/')) {
    const slug = safeDecode(normalized.slice('/editors-choice/'.length));
    if (slug) return { name: 'editor-detail', slug };
  }

  return { name: 'not-found', path: normalized };
}

export function getCurrentQueryParam(key: string): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get(key) || '';
}

export function navigateTo(path: string, options?: { replace?: boolean }) {
  if (typeof window === 'undefined') return;
  const target = path.startsWith('/') ? path : `/${path}`;
  const current = `${window.location.pathname}${window.location.search}`;
  if (options?.replace) {
    window.history.replaceState(null, '', target);
  } else if (current !== target || window.location.hash) {
    window.history.pushState(null, '', target);
  }
  window.dispatchEvent(new Event(NAV_EVENT));
  window.scrollTo(0, 0);
}

export function useAppRoute() {
  const readCurrent = () =>
    typeof window === 'undefined'
      ? ({ name: 'home' } as AppRoute)
      : parseRoute(window.location.pathname, window.location.hash);

  const readSearch = () => (typeof window === 'undefined' ? '' : window.location.search);

  const [route, setRoute] = useState<AppRoute>(readCurrent);
  const [search, setSearch] = useState<string>(readSearch);

  useEffect(() => {
    const sync = () => {
      const next = readCurrent();
      const nextSearch = readSearch();
      flushSync(() => {
        setRoute(next);
        setSearch(nextSearch);
      });
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  const navigate = useCallback((path: string, options?: { replace?: boolean }) => {
    navigateTo(path, options);
  }, []);

  return { route, search, navigate };
}

export function matchArticleBySlug(articles: Article[], slug: string): Article | undefined {
  const decoded = slug.toLowerCase();
  return articles.find(
    (a) =>
      a.id.toLowerCase() === decoded ||
      getArticleSlug(a).toLowerCase() === decoded ||
      encodePathSegment(getArticleSlug(a)).toLowerCase() === decoded,
  );
}

export function matchGameBySlug(games: GameItem[], slug: string): GameItem | undefined {
  const decoded = slug.toLowerCase();
  return games.find(
    (g) =>
      g.id.toLowerCase() === decoded ||
      getGameSlug(g).toLowerCase() === decoded ||
      encodePathSegment(getGameSlug(g)).toLowerCase() === decoded,
  );
}

export function matchTrailerBySlug(trailers: TrailerItem[], slug: string): TrailerItem | undefined {
  const decoded = slug.toLowerCase();
  return trailers.find(
    (t) =>
      t.id.toLowerCase() === decoded ||
      getTrailerSlug(t).toLowerCase() === decoded ||
      encodePathSegment(getTrailerSlug(t)).toLowerCase() === decoded,
  );
}

export function matchPickBySlug(picks: EditorialPick[], slug: string): EditorialPick | undefined {
  const decoded = slug.toLowerCase();
  return picks.find(
    (p) =>
      p.id.toLowerCase() === decoded ||
      getPickSlug(p).toLowerCase() === decoded ||
      encodePathSegment(getPickSlug(p)).toLowerCase() === decoded,
  );
}

/**
 * Allows relative paths (/..., #...) and valid http(s) URLs; blocks dangerous schemes.
 */
export function sanitizeSiteHref(href?: string): string {
  const raw = (href || '').trim();
  if (!raw) return '/';
  if (raw.startsWith('/') || raw.startsWith('#')) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // treat bare words as internal path
    if (/^[a-z0-9\-_/\u0600-\u06ff]+$/i.test(raw)) {
      return `/${raw.replace(/^\/+/, '')}`;
    }
  }
  return '/';
}

export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

export function isNavHrefActive(href: string, route: AppRoute): boolean {
  const raw = sanitizeSiteHref(href).split('?')[0].split('#')[0];
  const clean = raw.replace(/\/+$/, '') || '/';
  if (clean === '/') return route.name === 'home';
  if (clean === '/articles' || clean === '/news') {
    return route.name === 'articles' || route.name === 'article-detail';
  }
  if (clean === '/games') {
    return route.name === 'games' || route.name === 'game-detail';
  }
  if (clean === '/reviews') return route.name === 'reviews';
  if (clean === '/trailers') {
    return route.name === 'trailers' || route.name === 'trailer-detail';
  }
  if (clean === '/editors-choice' || clean === '/editors') {
    return route.name === 'editors' || route.name === 'editor-detail';
  }
  if (clean === '/mascot') return route.name === 'mascot';
  if (clean === '/compare') return route.name === 'compare';
  if (clean === '/calendar') return route.name === 'calendar';
  if (clean === '/saved' || clean === '/bookmarks') return route.name === 'saved';
  if (clean === '/poll') return route.name === 'poll';
  if (clean === '/about') return route.name === 'about';
  if (clean === '/contact') return route.name === 'contact';
  return false;
}

