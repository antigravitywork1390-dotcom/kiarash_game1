import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Copy,
  Download,
  Gamepad2,
  Link2,
  Play,
  Scale,
  Search,
  Shuffle,
  User,
  AlertCircle,
  X,
} from 'lucide-react';
import {
  INITIAL_APP_STATE,
  type AppDataState,
  type AuraTone,
  type ContentCategory,
  type GameGenreKey,
} from '../data/initialData';
import type { BookmarkTargetType } from '../lib/engagement';
import { downloadScoreCard } from '../lib/scoreCard';
import { playUiSound } from '../lib/sound';
import {
  getAbsoluteUrl,
  getArticleUrl,
  getGameUrl,
  getPickUrl,
  getTrailerUrl,
  matchArticleBySlug,
  matchGameBySlug,
  matchPickBySlug,
  matchTrailerBySlug,
  navigateTo,
} from '../lib/routing';
import { ResilientImage } from './ResilientImage';
import { CustomVideoPlayer } from './CustomVideoPlayer';
import { MascotStage, type MascotMotionMode } from './MascotStage';
import { AnimatedSectionHeading, TiltCard } from './MotionPrimitives';
import { CommentsRatingSection } from './CommentsRatingSection';
import { isItemBookmarked } from './ExtraPages';

export type CommentSubmitPayload = {
  targetType: 'article' | 'game' | 'pick';
  targetId: string;
  targetTitle: string;
  authorName: string;
  rating: number;
  text: string;
};

type ReaderFontSize = 'sm' | 'md' | 'lg';

function ReaderToolbar({
  bookmarked,
  onToggleBookmark,
  fontSize,
  onFontSizeChange,
  focusMode,
  onToggleFocus,
}: {
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
  fontSize: ReaderFontSize;
  onFontSizeChange: (size: ReaderFontSize) => void;
  focusMode: boolean;
  onToggleFocus: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
      <div className="flex flex-wrap items-center gap-2">
        {onToggleBookmark && (
          <button
            type="button"
            onClick={() => {
              onToggleBookmark();
              playUiSound('bookmark');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-label text-label-sm border transition-colors cursor-pointer ${
              bookmarked
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                : 'bg-light-surface dark:bg-dark-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
            <span>{bookmarked ? 'ذخیره شده' : 'ذخیره مطلب'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            onToggleFocus();
            playUiSound('toggle');
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-label text-label-sm border transition-colors cursor-pointer ${
            focusMode
              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
              : 'bg-light-surface dark:bg-dark-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{focusMode ? 'خروج از مطالعه آرام' : 'حالت مطالعه آرام'}</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant ml-1">
          اندازه متن:
        </span>
        {(
          [
            { key: 'sm', label: 'کوچک' },
            { key: 'md', label: 'متوسط' },
            { key: 'lg', label: 'بزرگ' },
          ] as { key: ReaderFontSize; label: string }[]
        ).map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => {
              onFontSizeChange(s.key);
              playUiSound('click');
            }}
            className={`px-2.5 py-1 rounded-lg font-label text-[12px] cursor-pointer transition-colors ${
              fontSize === s.key
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function go(e: React.MouseEvent<HTMLAnchorElement>, path: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  navigateTo(path);
}

function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="مسیر صفحه" className="flex flex-wrap items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-6">
      <a href="/" onClick={(e) => go(e, '/')} className="hover:text-light-primary dark:hover:text-dark-primary">
        صفحه اصلی
      </a>
      {items.map((item, idx) => (
        <span key={idx} className="inline-flex items-center gap-1.5">
          <ChevronLeft className="w-3.5 h-3.5 opacity-60" />
          {item.href ? (
            <a
              href={item.href}
              onClick={(e) => go(e, item.href!)}
              className="hover:text-light-primary dark:hover:text-dark-primary"
            >
              {item.label}
            </a>
          ) : (
            <span className="text-light-on-surface dark:text-dark-on-surface font-bold line-clamp-1">
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

function CopyPermalinkButton({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const fullUrl = getAbsoluteUrl(path);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
      <Link2 className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
      <span
        dir="ltr"
        className="flex-1 min-w-0 truncate font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-left"
        title={fullUrl}
      >
        {fullUrl}
      </span>
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] cursor-pointer"
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        <span>{copied ? 'کپی شد' : 'کپی لینک اختصاصی'}</span>
      </button>
    </div>
  );
}

export function NotFoundPage({ path }: { path: string }) {
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-gutter-lg py-20 text-center flex flex-col items-center gap-5">
      <span className="font-display text-display-md text-light-primary dark:text-dark-primary">۴۰۴</span>
      <h1 className="font-display text-headline-lg">برگه مورد نظر پیدا نشد</h1>
      <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
        نشانی <span dir="ltr" className="font-mono">{path}</span> در سایت وجود ندارد یا جابه‌جا شده است.
      </p>
      <a
        href="/"
        onClick={(e) => go(e, '/')}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
      >
        <ArrowRight className="w-4 h-4" />
        <span>بازگشت به صفحه اصلی</span>
      </a>
    </main>
  );
}

/* ==================== ARTICLES ARCHIVE ==================== */
export function ArticlesArchivePage({
  data,
  search = '',
  onToggleBookmark,
}: {
  data: AppDataState;
  search?: string;
  onToggleBookmark?: (type: BookmarkTargetType, id: string) => void;
}) {
  const chrome = data.siteChrome || INITIAL_APP_STATE.siteChrome;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ContentCategory>('all');

  useEffect(() => {
    const param = new URLSearchParams(search).get('cat') || '';
    if (param === 'news') setCategory('گزارش ویژه');
    else if (param === 'analysis') setCategory('نقد و بررسی');
    else if (param === 'features') setCategory('صنعت گیم');
    else if (param === 'guides') setCategory('پیش‌نمایش');
    else setCategory('all');
  }, [search]);

  const published = useMemo(
    () => data.articles.filter((a) => a.status === 'published'),
    [data.articles],
  );
  const categories = useMemo(
    () => Array.from(new Set(published.map((a) => a.category))),
    [published],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return published.filter((a) => {
      const matchCat = category === 'all' || a.category === category;
      const matchQ =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.author.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [published, query, category]);

  const lead = filtered[0];
  const rest = filtered.slice(1);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-gutter-lg py-10">
      <Breadcrumb items={[{ label: 'اخبار و مقالات' }]} />
      <div className="flex flex-col gap-5 mb-8">
        <AnimatedSectionHeading instant kicker="مجله خبری و تحلیلی" title={chrome.newsHeading} />
        <CopyPermalinkButton path="/articles" />

        <div className="p-4 sm:p-5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در عنوان، خلاصه یا نویسنده مقالات..."
              className="w-full min-h-[44px] pr-10 pl-10 py-2.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
            <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant pointer-events-none" />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={`px-4 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                category === 'all'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              همه ({published.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-4 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                  category === cat
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-center">
          مقاله‌ای با این فیلتر پیدا نشد.
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {/* Editorial Lead Feature */}
          {lead && (
            <a
              href={getArticleUrl(lead)}
              onClick={(e) => go(e, getArticleUrl(lead))}
              className="group grid grid-cols-1 lg:grid-cols-12 gap-0 rounded-2xl overflow-hidden bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
            >
              <div className="lg:col-span-7 relative aspect-[16/9] lg:aspect-auto lg:min-h-[300px] overflow-hidden">
                <ResilientImage
                  src={lead.image}
                  alt={lead.title}
                  className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center gap-3.5">
                <div className="flex items-center gap-2 font-label text-label-sm text-light-primary dark:text-dark-primary">
                  <span>{lead.category}</span>
                  <span>·</span>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-normal">
                    {lead.date}
                  </span>
                </div>
                <h2 className="font-display text-headline-md sm:text-headline-lg group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors text-balance">
                  {lead.title}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {lead.summary}
                </p>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-2">
                  نویسنده: {lead.author} · زمان مطالعه: {lead.readTime}
                </span>
              </div>
            </a>
          )}

          {/* Secondary Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
            {rest.map((art) => {
              const href = getArticleUrl(art);
              return (
                <a
                  key={art.id}
                  href={href}
                  onClick={(e) => go(e, href)}
                  className="block h-full group"
                >
                <TiltCard
                  maxTilt={5}
                  className="h-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between hover:border-light-primary dark:hover:border-dark-primary transition-colors shadow-sm"
                >
                  <div className="relative aspect-[616/353] w-full overflow-hidden img-frame-sheen">
                    <ResilientImage
                      src={art.image}
                      alt={art.title}
                      className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-500"
                    />
                    <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-light-surface/95 dark:bg-dark-surface/95 text-light-primary dark:text-dark-primary font-label text-[12px]">
                      {art.category}
                    </span>
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      {art.videoUrl && (
                        <span className="px-2.5 py-0.5 rounded-full bg-dark-primary/95 text-dark-on-primary font-label text-[11px] inline-flex items-center gap-1 shadow">
                          <Play className="w-3 h-3 fill-current" />
                          <span>ویدیو</span>
                        </span>
                      )}
                      {onToggleBookmark && (
                        <button
                          type="button"
                          aria-label="ذخیره مقاله"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onToggleBookmark('article', art.id);
                            playUiSound('bookmark');
                          }}
                          className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm border transition-colors cursor-pointer ${
                            isItemBookmarked(data, 'article', art.id)
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                              : 'bg-light-surface/90 dark:bg-dark-surface/90 text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isItemBookmarked(data, 'article', art.id) ? 'fill-current' : ''}`} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="p-gutter-md flex flex-col gap-2 flex-1">
                    <div className="flex items-center gap-2 text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span>{art.date}</span>
                      <span>•</span>
                      <span>{art.readTime}</span>
                    </div>
                    <h2 className="font-title text-title-lg line-clamp-2 group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                      {art.title}
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                      {art.summary}
                    </p>
                  </div>
                </TiltCard>
              </a>
            );
          })}
          </div>
        </div>
      )}
    </main>
  );
}

/* ==================== ARTICLE DETAIL PAGE ==================== */
export function ArticleDetailPage({
  data,
  slug,
  onToggleBookmark,
  onAddComment,
  onRecordArticleRead,
}: {
  data: AppDataState;
  slug: string;
  onToggleBookmark?: (type: BookmarkTargetType, id: string) => void;
  onAddComment?: (payload: CommentSubmitPayload) => void;
  onRecordArticleRead?: () => void;
}) {
  const article = matchArticleBySlug(data.articles, slug);
  const [fontSize, setFontSize] = useState<ReaderFontSize>('md');
  const [focusMode, setFocusMode] = useState(false);

  useEffect(() => {
    if (!article) return;
    onRecordArticleRead?.();
  }, [article?.id, onRecordArticleRead]);

  useEffect(() => {
    document.documentElement.classList.toggle('gw-reading-focus', focusMode);
    return () => {
      document.documentElement.classList.remove('gw-reading-focus');
    };
  }, [focusMode]);

  if (!article) return <NotFoundPage path={`/articles/${slug}`} />;

  const url = getArticleUrl(article);
  const bookmarked = isItemBookmarked(data, 'article', article.id);
  const related = data.articles
    .filter((a) => a.id !== article.id && a.status === 'published')
    .slice(0, 3);

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-7">
      <Breadcrumb items={[{ label: 'مقالات', href: '/articles' }, { label: article.title }]} />

      <div className="flex flex-col gap-4">
        <span className="self-start px-3 py-1 rounded-full bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-label text-label-sm">
          {article.category}
        </span>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-balance">
          {article.title}
        </h1>
        <div className="flex flex-wrap items-center gap-4 text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            {article.date}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            زمان مطالعه: {article.readTime}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <User className="w-4 h-4" />
            {article.author}
          </span>
        </div>
        <CopyPermalinkButton path={url} />
        <ReaderToolbar
          bookmarked={bookmarked}
          onToggleBookmark={onToggleBookmark ? () => onToggleBookmark('article', article.id) : undefined}
          fontSize={fontSize}
          onFontSizeChange={setFontSize}
          focusMode={focusMode}
          onToggleFocus={() => setFocusMode((v) => !v)}
        />
      </div>

      {article.videoUrl ? (
        <CustomVideoPlayer
          videoUrl={article.videoUrl}
          posterUrl={article.image}
          title={article.title}
          caption={article.videoCaption}
          tag="ویدیوی اختصاصی مقاله"
        />
      ) : (
        <div className="aspect-[616/353] w-full rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-md">
          <ResilientImage
            src={article.image}
            alt={article.title}
            motionVariant="pan-right"
            className="w-full h-full object-cover object-center"
          />
        </div>
      )}

      <p className="font-title text-title-lg leading-relaxed text-light-on-surface dark:text-dark-on-surface">
        {article.summary}
      </p>

      <article
        data-read-size={fontSize}
        className="space-y-5 font-body text-body-lg leading-9 text-light-on-surface-variant dark:text-dark-on-surface-variant"
      >
        {article.content.split('\n\n').map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </article>

      {focusMode && (
        <button
          type="button"
          onClick={() => setFocusMode(false)}
          className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shadow-xl cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>خروج از حالت مطالعه آرام</span>
        </button>
      )}

      <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
        <a
          href="/articles"
          onClick={(e) => go(e, '/articles')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:border-light-primary dark:hover:border-dark-primary"
        >
          <ArrowRight className="w-4 h-4" />
          <span>مشاهده همه مقالات</span>
        </a>
      </div>

      {onAddComment && (
        <CommentsRatingSection
          targetType="article"
          targetId={article.id}
          targetTitle={article.shortTitle || article.title}
          comments={data.comments || []}
          autoApprove={data.engagementSettings?.autoApproveComments ?? true}
          onAddComment={onAddComment}
        />
      )}

      {related.length > 0 && (
        <section className="pt-8 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-5">
          <h2 className="font-headline text-headline-md">مطالب مرتبط</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {related.map((item) => {
              const rHref = getArticleUrl(item);
              return (
                <a
                  key={item.id}
                  href={rHref}
                  onClick={(e) => go(e, rHref)}
                  className="group rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                >
                  <div className="aspect-[616/353] overflow-hidden">
                    <ResilientImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-3">
                    <span className="font-label text-[11px] text-light-primary dark:text-dark-primary">
                      {item.category}
                    </span>
                    <h3 className="font-title text-title-md line-clamp-2 mt-1">{item.title}</h3>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}

/* ==================== GAMES ARCHIVE ==================== */
const GENRE_FILTERS: { key: 'all' | GameGenreKey; label: string }[] = [
  { key: 'all', label: 'همه ژانرها' },
  { key: 'rpg', label: 'نقش‌آفرینی' },
  { key: 'scifi', label: 'علمی‌تخیلی' },
  { key: 'racing', label: 'مسابقه‌ای' },
  { key: 'indie', label: 'مستقل' },
];

export function GamesArchivePage({
  data,
  search = '',
  onToggleBookmark,
}: {
  data: AppDataState;
  search?: string;
  onToggleBookmark?: (type: BookmarkTargetType, id: string) => void;
}) {
  const chrome = data.siteChrome || INITIAL_APP_STATE.siteChrome;
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'score' | 'newest'>('score');
  const [genreFilter, setGenreFilter] = useState<'all' | GameGenreKey>('all');
  const [specialTag, setSpecialTag] = useState<'none' | 'top' | 'openworld' | 'horror'>('none');

  useEffect(() => {
    const param = new URLSearchParams(search).get('filter') || '';
    setSpecialTag('none');
    if (param === 'top') {
      setGenreFilter('all');
      setSortBy('score');
      setSpecialTag('top');
    } else if (param === 'new') {
      setGenreFilter('all');
      setSortBy('newest');
    } else if (param === 'indie') {
      setGenreFilter('indie');
    } else if (param === 'action') {
      setGenreFilter('rpg');
    } else if (param === 'openworld') {
      setGenreFilter('all');
      setSpecialTag('openworld');
    } else if (param === 'horror') {
      setGenreFilter('all');
      setSpecialTag('horror');
    } else {
      setGenreFilter('all');
      setSortBy('score');
    }
  }, [search]);

  const handleRandomGame = () => {
    if (data.games.length === 0) return;
    const pick = data.games[Math.floor(Math.random() * data.games.length)];
    playUiSound('chime');
    navigateTo(getGameUrl(pick));
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...data.games]
      .filter((g) => {
        const matchQ =
          !q ||
          g.title.toLowerCase().includes(q) ||
          g.englishTitle.toLowerCase().includes(q) ||
          g.genreLabel.toLowerCase().includes(q);
        const matchG = genreFilter === 'all' || g.genre === genreFilter;
        const matchP = platformFilter === 'all' || g.platforms.includes(platformFilter);
        const matchSpecial =
          specialTag === 'none'
            ? true
            : specialTag === 'top'
              ? g.score >= 9.2
              : specialTag === 'openworld'
                ? /جهان‌باز|جهان باز|کاوش|مکزیک|سرزمین/.test(`${g.summary} ${g.fullReview} ${g.genreLabel}`)
                : /ترسناک|تاریک|بقا|وحشت|سیاه/.test(`${g.summary} ${g.fullReview} ${g.genreLabel}`);
        return matchQ && matchG && matchP && matchSpecial;
      })
      .sort((a, b) => (sortBy === 'score' ? b.score - a.score : b.releaseOrder - a.releaseOrder));
  }, [data.games, searchQuery, platformFilter, genreFilter, sortBy, specialTag]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-gutter-lg py-10">
      <Breadcrumb items={[{ label: 'بازی‌ها' }]} />
      <div className="flex flex-col gap-5 mb-8">
        <AnimatedSectionHeading instant kicker="فهرست کامل بازی‌ها" title={chrome.explorerHeading} />
        <CopyPermalinkButton path="/games" />
        <div className="p-4 sm:p-5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجوی نام بازی (فارسی یا انگلیسی)..."
                className="w-full min-h-[44px] pr-10 pl-4 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              />
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant pointer-events-none" />
            </div>
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="md:col-span-3 min-h-[44px] px-3 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
            >
              <option value="all">همه پلتفرم‌ها</option>
              <option value="PS5">پلی‌استیشن ۵</option>
              <option value="Xbox">ایکس‌باکس</option>
              <option value="Steam">استیم و رایانه</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'score' | 'newest')}
              className="md:col-span-3 min-h-[44px] px-3 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
            >
              <option value="score">بالاترین امتیاز</option>
              <option value="newest">جدیدترین انتشار</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {GENRE_FILTERS.map((gf) => (
                <button
                  key={gf.key}
                  type="button"
                  onClick={() => setGenreFilter(gf.key)}
                  className={`px-4 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                    genreFilter === gf.key
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {gf.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRandomGame}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
                <span>پیشنهاد تصادفی</span>
              </button>
              <a
                href="/compare"
                onClick={(e) => go(e, '/compare')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-label text-label-sm"
              >
                <Scale className="w-3.5 h-3.5" />
                <span>مقایسه بازی‌ها</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
        {filtered.map((game) => {
          const href = getGameUrl(game);
          return (
            <a key={game.id} href={href} onClick={(e) => go(e, href)} className="block h-full group">
              <TiltCard
                maxTilt={6}
                className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between hover:border-light-primary dark:hover:border-dark-primary transition-colors"
              >
                <div className="relative aspect-[616/353] w-full overflow-hidden img-frame-sheen">
                  <ResilientImage
                    src={game.image}
                    alt={game.title}
                    className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-500"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-light-surface/95 dark:bg-dark-surface/90 font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">
                    {game.score.toFixed(1)}
                  </span>
                  {onToggleBookmark && (
                    <button
                      type="button"
                      aria-label="ذخیره بازی"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onToggleBookmark('game', game.id);
                        playUiSound('bookmark');
                      }}
                      className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm border transition-colors cursor-pointer ${
                        isItemBookmarked(data, 'game', game.id)
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                          : 'bg-light-surface/90 dark:bg-dark-surface/90 text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isItemBookmarked(data, 'game', game.id) ? 'fill-current' : ''}`} />
                    </button>
                  )}
                </div>
                <div className="p-gutter-md flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                    {game.genreLabel}
                  </span>
                  <h2 className="font-title text-title-md group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                    {game.shortTitle}
                  </h2>
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {game.platformText}
                  </span>
                </div>
              </TiltCard>
            </a>
          );
        })}
      </div>
    </main>
  );
}

/* ==================== GAME DETAIL PAGE ==================== */
export function GameDetailPage({
  data,
  slug,
  onToggleBookmark,
  onAddComment,
  onRecordCardDownload,
}: {
  data: AppDataState;
  slug: string;
  onToggleBookmark?: (type: BookmarkTargetType, id: string) => void;
  onAddComment?: (payload: CommentSubmitPayload) => void;
  onRecordCardDownload?: () => void;
}) {
  const game = matchGameBySlug(data.games, slug);
  const [downloading, setDownloading] = useState(false);
  if (!game) return <NotFoundPage path={`/games/${slug}`} />;

  const url = getGameUrl(game);
  const bookmarked = isItemBookmarked(data, 'game', game.id);
  const related = data.games.filter((g) => g.id !== game.id).slice(0, 4);

  const handleDownloadCard = async () => {
    setDownloading(true);
    const ok = await downloadScoreCard({
      title: game.title,
      subtitle: game.summary,
      score: game.score,
      genreLabel: game.genreLabel,
      platformText: game.platformText,
      imageUrl: game.image,
      brandName: data.siteChrome?.brandName || 'دنیای بازی',
    });
    setDownloading(false);
    if (ok) {
      playUiSound('success');
      onRecordCardDownload?.();
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-8">
      <Breadcrumb items={[{ label: 'بازی‌ها', href: '/games' }, { label: game.title }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 aspect-[616/353] w-full rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-lg">
          <ResilientImage
            src={game.image}
            alt={game.title}
            motionVariant="breathe"
            className="w-full h-full object-cover object-center"
          />
        </div>
        <div className="lg:col-span-5 flex flex-col gap-4">
          <span className="self-start px-3 py-1 rounded-full bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-label text-label-sm">
            {game.genreLabel}
          </span>
          <h1 className="font-display text-headline-lg md:text-display-lg">{game.title}</h1>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-display-xl-mobile text-light-primary dark:text-dark-primary tabular-nums leading-none">
              {game.score.toFixed(1)}
            </span>
            <span className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              از ۱۰
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-light-surface-container dark:bg-dark-surface-container-highest overflow-hidden">
            <motion.div
              initial={{ width: `${Math.min(100, game.score * 10)}%` }}
              animate={{ width: `${Math.min(100, game.score * 10)}%` }}
              transition={{ duration: 0.12 }}
              className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
            />
          </div>
          <div className="space-y-2 p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md">
            <div className="flex items-center justify-between gap-2">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">پلتفرم‌ها</span>
              <span className="font-mono">{game.platformText}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">سازنده</span>
              <span className="font-mono">{game.developer}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">تاریخ انتشار</span>
              <span>{game.releaseDate}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {onToggleBookmark && (
          <button
            type="button"
            onClick={() => {
              onToggleBookmark('game', game.id);
              playUiSound('bookmark');
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-label text-label-sm border cursor-pointer transition-colors ${
              bookmarked
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
            <span>{bookmarked ? 'ذخیره شده' : 'ذخیره بازی'}</span>
          </button>
        )}
        <a
          href={`/compare?a=${encodeURIComponent(game.id)}`}
          onClick={(e) => go(e, `/compare?a=${encodeURIComponent(game.id)}`)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm"
        >
          <Scale className="w-4 h-4 text-light-primary dark:text-dark-primary" />
          <span>مقایسه با بازی دیگر</span>
        </a>
        <button
          type="button"
          onClick={() => void handleDownloadCard()}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          <span>{downloading ? 'در حال ساخت تصویر...' : 'دانلود کارت امتیاز'}</span>
        </button>
      </div>

      <CopyPermalinkButton path={url} />

      <section className="p-6 sm:p-8 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
        <h2 className="font-headline text-headline-md flex items-center gap-2">
          <Gamepad2 className="w-5 h-5 text-light-primary dark:text-dark-primary" />
          <span>معرفی و بررسی تخصصی</span>
        </h2>
        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
          {game.summary}
        </p>
        <p className="font-body text-body-lg leading-9 text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {game.fullReview}
        </p>
      </section>

      <div className="flex">
        <a
          href="/games"
          onClick={(e) => go(e, '/games')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:border-light-primary dark:hover:border-dark-primary"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به فهرست بازی‌ها</span>
        </a>
      </div>

      {onAddComment && (
        <CommentsRatingSection
          targetType="game"
          targetId={game.id}
          targetTitle={game.shortTitle || game.title}
          comments={data.comments || []}
          autoApprove={data.engagementSettings?.autoApproveComments ?? true}
          onAddComment={onAddComment}
        />
      )}

      {related.length > 0 && (
        <section className="pt-8 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-5">
          <h2 className="font-headline text-headline-md">بازی‌های مشابه</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((rg) => {
              const rHref = getGameUrl(rg);
              return (
                <a
                  key={rg.id}
                  href={rHref}
                  onClick={(e) => go(e, rHref)}
                  className="group rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                >
                  <div className="aspect-[616/353] overflow-hidden">
                    <ResilientImage
                      src={rg.image}
                      alt={rg.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2">
                    <h3 className="font-title text-title-md truncate">{rg.shortTitle}</h3>
                    <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary shrink-0">
                      {rg.score.toFixed(1)}
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}

/* ==================== TRAILERS ARCHIVE & DETAIL ==================== */
export function TrailersArchivePage({
  data,
  search = '',
  onToggleBookmark,
}: {
  data: AppDataState;
  search?: string;
  onToggleBookmark?: (type: BookmarkTargetType, id: string) => void;
}) {
  const chrome = data.siteChrome || INITIAL_APP_STATE.siteChrome;
  const [tab, setTab] = useState<'official' | 'gameplay' | 'gallery'>('official');
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);

  useEffect(() => {
    const param = new URLSearchParams(search).get('tab') || '';
    if (param === 'gameplay') setTab('gameplay');
    else if (param === 'gallery') setTab('gallery');
    else setTab('official');
  }, [search]);

  const galleryItems = useMemo(
    () => [
      ...data.games.map((g) => ({ id: `gal-${g.id}`, title: g.title, subtitle: g.genreLabel, src: g.image })),
      ...data.trailers.map((t) => ({ id: `gal-${t.id}`, title: t.title, subtitle: t.tag, src: t.image })),
    ],
    [data.games, data.trailers],
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-8">
      <Breadcrumb items={[{ label: 'تریلر و گالری' }]} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <AnimatedSectionHeading instant kicker="گالری رسانه‌ای KIARASH GAME" title={chrome.trailersHeading} />
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'official', label: 'تریلرهای رسمی' },
              { key: 'gameplay', label: 'ویدیوهای گیم‌پلی' },
              { key: 'gallery', label: 'تصاویر بازی‌ها' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`px-4 py-2 rounded-full font-label text-label-sm cursor-pointer transition-colors ${
                tab === item.key
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <CopyPermalinkButton path="/trailers" />

      {tab === 'gallery' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {galleryItems.map((img) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setLightboxImage({ src: img.src, title: img.title })}
              className="group text-right rounded-2xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
            >
              <div className="aspect-[16/10] overflow-hidden">
                <ResilientImage
                  src={img.src}
                  alt={img.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-4">
                <h2 className="font-title text-title-md truncate">{img.title}</h2>
                <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {img.subtitle}
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {data.trailers.map((tr) => {
            const href = getTrailerUrl(tr);
            return (
              <a key={tr.id} href={href} onClick={(e) => go(e, href)} className="group block">
                <TiltCard className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden hover:border-light-primary dark:hover:border-dark-primary">
                  <div className="relative aspect-video overflow-hidden">
                    <ResilientImage
                      src={tr.image}
                      alt={tr.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 flex items-center justify-center transition-colors">
                      <span className="w-14 h-14 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shadow-lg">
                        <Play className="w-6 h-6 fill-current mr-[-2px]" />
                      </span>
                    </div>
                    {onToggleBookmark && (
                      <button
                        type="button"
                        aria-label="ذخیره تریلر"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onToggleBookmark('trailer', tr.id);
                          playUiSound('bookmark');
                        }}
                        className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm border transition-colors cursor-pointer z-10 ${
                          isItemBookmarked(data, 'trailer', tr.id)
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                            : 'bg-light-surface/90 dark:bg-dark-surface/90 text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${isItemBookmarked(data, 'trailer', tr.id) ? 'fill-current' : ''}`} />
                      </button>
                    )}
                  </div>
                  <div className="p-gutter-md flex flex-col gap-1">
                    <h2 className="font-title text-title-md">{tr.title}</h2>
                    <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {tr.duration} · {tr.tag}
                    </span>
                  </div>
                </TiltCard>
              </a>
            );
          })}
        </div>
      )}

      {/* Gallery Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-[#030A0F]/92 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full rounded-2xl overflow-hidden bg-[#07131B] border border-[#1C3B49] shadow-2xl"
          >
            <img
              src={lightboxImage.src}
              alt={lightboxImage.title}
              className="w-full max-h-[78dvh] object-contain bg-black"
            />
            <div className="px-5 py-3.5 flex items-center justify-between gap-4 border-t border-[#1C3B49]">
              <span className="font-title text-title-md text-[#F2F7FA]">{lightboxImage.title}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="px-4 py-1.5 rounded-lg bg-[#102632] text-[#F2F7FA] border border-[#1C3B49] font-label text-label-sm cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export function TrailerDetailPage({ data, slug }: { data: AppDataState; slug: string }) {
  const trailer = matchTrailerBySlug(data.trailers, slug);
  const [seekSignal, setSeekSignal] = useState<{ timePct: number; nonce: number } | null>(null);
  if (!trailer) return <NotFoundPage path={`/trailers/${slug}`} />;

  const url = getTrailerUrl(trailer);
  const others = data.trailers.filter((t) => t.id !== trailer.id);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-7">
      <Breadcrumb items={[{ label: 'تریلرها', href: '/trailers' }, { label: trailer.title }]} />
      <h1 className="font-display text-display-lg-mobile md:text-display-lg">{trailer.title}</h1>
      <CopyPermalinkButton path={url} />
      <CustomVideoPlayer
        videoUrl={trailer.videoUrl}
        posterUrl={trailer.image}
        title={trailer.title}
        tag={trailer.tag}
        fallbackDurationSeconds={trailer.durationSeconds}
        fallbackDurationLabel={trailer.duration}
        externalSeekSignal={seekSignal}
        autoStart
      />
      <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {trailer.summary}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
        {trailer.chapters.map((ch, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() =>
              setSeekSignal((prev) => ({
                timePct: idx === 0 ? 0 : idx === 1 ? 40 : 75,
                nonce: (prev?.nonce ?? 0) + 1,
              }))
            }
            className="text-right p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
          >
            <span className="block font-mono text-label-sm text-light-primary dark:text-dark-primary">
              {ch.time}
            </span>
            <span className="font-label text-label-sm">{ch.label}</span>
          </button>
        ))}
      </div>
      {others.length > 0 && (
        <section className="pt-8 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
          <h2 className="font-headline text-headline-md">سایر تریلرها</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {others.map((ot) => {
              const oHref = getTrailerUrl(ot);
              return (
                <a
                  key={ot.id}
                  href={oHref}
                  onClick={(e) => go(e, oHref)}
                  className="group rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary"
                >
                  <div className="aspect-video overflow-hidden">
                    <ResilientImage src={ot.image} alt={ot.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </div>
                  <div className="p-3">
                    <h3 className="font-title text-title-md">{ot.title}</h3>
                    <span className="font-mono text-[12px] text-light-on-surface-variant">{ot.duration}</span>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}

/* ==================== SPOTLIGHT REVIEW PAGE ==================== */
export function ReviewSpotlightPage({
  data,
  onRecordCardDownload,
}: {
  data: AppDataState;
  onRecordCardDownload?: () => void;
}) {
  const review = data.reviewSpotlight;
  const [downloading, setDownloading] = useState(false);

  const handleDownloadCard = async () => {
    setDownloading(true);
    const ok = await downloadScoreCard({
      title: review.title,
      subtitle: review.summary,
      score: review.score,
      verdict: review.verdict,
      genreLabel: 'نقد و بررسی ویژه',
      platformText: `منتقد: ${review.critic}`,
      imageUrl: review.image,
      brandName: data.siteChrome?.brandName || 'دنیای بازی',
    });
    setDownloading(false);
    if (ok) {
      playUiSound('success');
      onRecordCardDownload?.();
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-7">
      <Breadcrumb items={[{ label: 'نقد و بررسی تخصصی' }]} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-display-lg-mobile md:text-display-lg">{review.title}</h1>
        <button
          type="button"
          onClick={() => void handleDownloadCard()}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          <span>{downloading ? 'در حال ساخت تصویر...' : 'دانلود کارت امتیاز'}</span>
        </button>
      </div>
      <CopyPermalinkButton path="/reviews" />
      <div className="relative aspect-[616/353] w-full rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-lg">
        <ResilientImage src={review.image} alt={review.title} motionVariant="pan-left" className="w-full h-full object-cover" />
        <div className="absolute bottom-4 right-4 px-5 py-3 rounded-xl bg-light-surface/95 dark:bg-dark-surface/95 border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-4">
          <span className="font-display text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
            {review.score.toFixed(1)}
          </span>
          <div>
            <span className="block font-label text-label-lg">{review.verdict}</span>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              منتقد: {review.critic}
            </span>
          </div>
        </div>
      </div>
      <p className="font-title text-title-lg leading-relaxed">{review.summary}</p>
      <div className="space-y-5 font-body text-body-lg leading-9 text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {review.fullText.split('\n\n').map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          <span className="font-label text-label-lg text-light-secondary dark:text-dark-primary flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-5 h-5" />
            نقاط قوت
          </span>
          <ul className="space-y-2 font-body text-body-md">
            {review.pros.map((pro, i) => (
              <li key={i}>• {pro}</li>
            ))}
          </ul>
        </div>
        <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          <span className="font-label text-label-lg text-light-error dark:text-dark-error flex items-center gap-2 mb-3">
            <AlertCircle className="w-5 h-5" />
            نقاط ضعف
          </span>
          <ul className="space-y-2 font-body text-body-md">
            {review.cons.map((con, i) => (
              <li key={i}>• {con}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* All Games Ratings & Review Table */}
      <section className="pt-8 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-headline text-headline-md">جدول امتیازدهی و نقد بازی‌ها</h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              مرتب‌شده بر اساس امتیاز نهایی تحریریه KIARASH GAME
            </p>
          </div>
          <a
            href="/compare"
            onClick={(e) => go(e, '/compare')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-label text-label-sm hover:border-light-primary dark:hover:border-dark-primary transition-colors"
          >
            <Scale className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            <span>مقایسه بازی‌ها</span>
          </a>
        </div>
        <div className="rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
          {[...data.games]
            .sort((a, b) => b.score - a.score)
            .map((g, idx) => (
              <a
                key={g.id}
                href={getGameUrl(g)}
                onClick={(e) => go(e, getGameUrl(g))}
                className="p-4 flex items-center justify-between gap-4 hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant w-6 tabular-nums shrink-0">
                    {(idx + 1).toLocaleString('fa-IR')}
                  </span>
                  <img
                    src={g.image}
                    alt={g.title}
                    className="w-16 h-10 rounded-lg object-cover shrink-0 border border-light-outline-variant dark:border-dark-outline-variant"
                  />
                  <div className="min-w-0">
                    <span className="block font-title text-title-md truncate">{g.title}</span>
                    <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {g.genreLabel} · {g.platformText}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-title-lg text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                  {g.score.toFixed(1)}
                </span>
              </a>
            ))}
        </div>
      </section>
    </main>
  );
}

/* ==================== EDITORS CHOICE ARCHIVE & DETAIL ==================== */
export function EditorsArchivePage({ data }: { data: AppDataState }) {
  const chrome = data.siteChrome || INITIAL_APP_STATE.siteChrome;
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-8">
      <Breadcrumb items={[{ label: 'انتخاب سردبیر' }]} />
      <AnimatedSectionHeading instant kicker="انتخاب سردبیر" title={chrome.editorsHeading} />
      <CopyPermalinkButton path="/editors-choice" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        {data.editorialPicks.map((pick) => {
          const href = getPickUrl(pick);
          return (
            <a key={pick.id} href={href} onClick={(e) => go(e, href)} className="group block h-full">
              <TiltCard
                maxTilt={5}
                className="h-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col hover:border-light-primary dark:hover:border-dark-primary"
              >
                <div className="aspect-[616/353] overflow-hidden">
                  <ResilientImage src={pick.image} alt={pick.title} className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500" />
                </div>
                <div className="p-gutter-lg flex flex-col gap-2">
                  <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                    {pick.category}
                  </span>
                  <h2 className="font-title text-title-lg">{pick.title}</h2>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pick.summary}
                  </p>
                </div>
              </TiltCard>
            </a>
          );
        })}
      </div>
    </main>
  );
}

export function EditorDetailPage({
  data,
  slug,
  onToggleBookmark,
  onAddComment,
  onRecordArticleRead,
}: {
  data: AppDataState;
  slug: string;
  onToggleBookmark?: (type: BookmarkTargetType, id: string) => void;
  onAddComment?: (payload: CommentSubmitPayload) => void;
  onRecordArticleRead?: () => void;
}) {
  const pick = matchPickBySlug(data.editorialPicks, slug);
  const [fontSize, setFontSize] = useState<ReaderFontSize>('md');
  const [focusMode, setFocusMode] = useState(false);

  useEffect(() => {
    if (!pick) return;
    onRecordArticleRead?.();
  }, [pick?.id, onRecordArticleRead]);

  useEffect(() => {
    document.documentElement.classList.toggle('gw-reading-focus', focusMode);
    return () => {
      document.documentElement.classList.remove('gw-reading-focus');
    };
  }, [focusMode]);

  if (!pick) return <NotFoundPage path={`/editors-choice/${slug}`} />;
  const url = getPickUrl(pick);
  const bookmarked = isItemBookmarked(data, 'pick', pick.id);

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-7">
      <Breadcrumb items={[{ label: 'انتخاب سردبیر', href: '/editors-choice' }, { label: pick.title }]} />
      <span className="self-start px-3 py-1 rounded-full bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-label text-label-sm">
        {pick.category}
      </span>
      <h1 className="font-display text-display-lg-mobile md:text-display-lg">{pick.title}</h1>
      <div className="flex flex-wrap items-center gap-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <span>نویسنده: {pick.author}</span>
        <span>·</span>
        <span>زمان مطالعه: {pick.readTime}</span>
      </div>
      <CopyPermalinkButton path={url} />
      <ReaderToolbar
        bookmarked={bookmarked}
        onToggleBookmark={onToggleBookmark ? () => onToggleBookmark('pick', pick.id) : undefined}
        fontSize={fontSize}
        onFontSizeChange={setFontSize}
        focusMode={focusMode}
        onToggleFocus={() => setFocusMode((v) => !v)}
      />
      <div className="aspect-[616/353] w-full rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-md">
        <ResilientImage src={pick.image} alt={pick.title} motionVariant="drift" className="w-full h-full object-cover" />
      </div>
      <p className="font-title text-title-lg leading-relaxed">{pick.summary}</p>
      <article
        data-read-size={fontSize}
        className="space-y-5 font-body text-body-lg leading-9 text-light-on-surface-variant dark:text-dark-on-surface-variant"
      >
        {pick.content.split('\n\n').map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </article>
      {focusMode && (
        <button
          type="button"
          onClick={() => setFocusMode(false)}
          className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shadow-xl cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>خروج از حالت مطالعه آرام</span>
        </button>
      )}
      <a
        href="/editors-choice"
        onClick={(e) => go(e, '/editors-choice')}
        className="w-fit inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
      >
        <ArrowRight className="w-4 h-4" />
        <span>بازگشت به انتخاب سردبیر</span>
      </a>
      {onAddComment && (
        <CommentsRatingSection
          targetType="pick"
          targetId={pick.id}
          targetTitle={pick.title}
          comments={data.comments || []}
          autoApprove={data.engagementSettings?.autoApproveComments ?? true}
          onAddComment={onAddComment}
        />
      )}
    </main>
  );
}

/* ==================== MASCOT STUDIO PAGE ==================== */
const MOTION_PRESETS: { key: MascotMotionMode; label: string }[] = [
  { key: 'float', label: 'شناور آرام' },
  { key: 'energy', label: 'پالس انرژی' },
  { key: 'orbit', label: 'چرخشی سه‌بعدی' },
  { key: 'bounce', label: 'جهش تعاملی' },
];

export function MascotLabPage({
  data,
  onChangeAura,
}: {
  data: AppDataState;
  onChangeAura: (tone: AuraTone) => void;
}) {
  const chrome = data.siteChrome || INITIAL_APP_STATE.siteChrome;
  const [mode, setMode] = useState<MascotMotionMode>('float');

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-6">
      <Breadcrumb items={[{ label: 'کاراکتر سه‌بعدی' }]} />
      <CopyPermalinkButton path="/mascot" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-6 flex flex-col gap-5">
          <h1 className="font-display text-display-lg-mobile md:text-display-lg">
            {chrome.mascotHeading}
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            روی کاراکتر کلیک کنید تا حرکت سه‌بعدی اجرا شود و از گزینه‌های زیر نورپردازی و نوع انیمیشن را تغییر دهید.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onChangeAura('primary')}
              className={`px-4 py-2 rounded-xl font-label text-label-sm cursor-pointer ${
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
              className={`px-4 py-2 rounded-xl font-label text-label-sm cursor-pointer ${
                data.mascotHero.auraTone === 'tertiary'
                  ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
                  : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              نورپردازی گرم / بنفش
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {MOTION_PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setMode(p.key)}
                className={`px-4 py-2 rounded-xl font-label text-label-sm cursor-pointer ${
                  mode === p.key
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <div className="lg:col-span-6">
          <MascotStage
            floatingIdle={data.mascotHero.floatingIdle}
            mouseParallax={data.mascotHero.mouseParallax}
            themeLighting={data.mascotHero.themeLighting}
            auraTone={data.mascotHero.auraTone}
            motionMode={mode}
            size="lab"
            showHintBadge
          />
        </div>
      </div>
    </main>
  );
}
