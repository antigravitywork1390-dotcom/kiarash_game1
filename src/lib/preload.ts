import type { AppDataState } from '../data/initialData';
import {
  matchArticleBySlug,
  matchGameBySlug,
  matchPickBySlug,
  matchTrailerBySlug,
  parseRoute,
} from './routing';

const preloadedUrls = new Set<string>();

/**
 * Warms the browser cache for an image URL once so subsequent route transitions paint immediately.
 */
export function preloadImage(url?: string): void {
  if (typeof window === 'undefined' || !url) return;
  if (url.startsWith('idb://') || preloadedUrls.has(url)) return;
  preloadedUrls.add(url);
  const img = new Image();
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.src = url;
}

/**
 * Preloads hero/cover artwork for the destination route as soon as the user hovers, touches, or focuses a link.
 */
export function preloadRouteAssets(href: string, data: AppDataState): void {
  if (typeof window === 'undefined' || !href) return;
  const clean = href.trim();
  if (!clean.startsWith('/')) return;

  const route = parseRoute(clean);
  if (route.name === 'article-detail') {
    const item = matchArticleBySlug(data.articles, route.slug);
    if (item?.image) preloadImage(item.image);
    return;
  }
  if (route.name === 'game-detail') {
    const item = matchGameBySlug(data.games, route.slug);
    if (item?.image) preloadImage(item.image);
    return;
  }
  if (route.name === 'trailer-detail') {
    const item = matchTrailerBySlug(data.trailers, route.slug);
    if (item?.image) preloadImage(item.image);
    return;
  }
  if (route.name === 'editor-detail') {
    const item = matchPickBySlug(data.editorialPicks, route.slug);
    if (item?.image) preloadImage(item.image);
    return;
  }
  if (route.name === 'reviews') {
    preloadImage(data.reviewSpotlight.image);
    return;
  }
  if (route.name === 'articles') {
    data.articles.slice(0, 6).forEach((a) => preloadImage(a.image));
    return;
  }
  if (route.name === 'games') {
    data.games.slice(0, 8).forEach((g) => preloadImage(g.image));
    return;
  }
  if (route.name === 'trailers') {
    data.trailers.slice(0, 6).forEach((t) => preloadImage(t.image));
    return;
  }
  if (route.name === 'editors') {
    data.editorialPicks.slice(0, 6).forEach((p) => preloadImage(p.image));
  }
}

/**
 * Quietly warms all primary editorial images during browser idle time so clicks feel instant.
 */
export function warmSiteImagesOnIdle(data: AppDataState): void {
  if (typeof window === 'undefined') return;
  const run = () => {
    const urls = [
      ...data.articles.slice(0, 6).map((a) => a.image),
      ...data.games.slice(0, 8).map((g) => g.image),
      ...data.trailers.slice(0, 4).map((t) => t.image),
      ...data.editorialPicks.slice(0, 4).map((p) => p.image),
      data.reviewSpotlight.image,
      data.upcomingShowcase.image,
    ];
    urls.forEach(preloadImage);
  };

  const win = window as unknown as {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(run, { timeout: 1200 });
  } else {
    globalThis.setTimeout(run, 350);
  }
}
