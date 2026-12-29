import { useMemo, useState, type FormEvent } from 'react';
import { Check, MessageSquare, Send, Star, ShieldCheck } from 'lucide-react';
import type { CommentEntry } from '../lib/engagement';
import { playUiSound } from '../lib/sound';

interface CommentsRatingSectionProps {
  targetType: 'article' | 'game' | 'pick';
  targetId: string;
  targetTitle: string;
  comments: CommentEntry[];
  autoApprove: boolean;
  onAddComment: (payload: {
    targetType: 'article' | 'game' | 'pick';
    targetId: string;
    targetTitle: string;
    authorName: string;
    rating: number;
    text: string;
  }) => void;
}

export function CommentsRatingSection({
  targetType,
  targetId,
  targetTitle,
  comments,
  autoApprove,
  onAddComment,
}: CommentsRatingSectionProps) {
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(9);
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const visibleComments = useMemo(
    () =>
      comments.filter(
        (c) => c.targetType === targetType && c.targetId === targetId && c.approved,
      ),
    [comments, targetId, targetType],
  );

  const averageScore = useMemo(() => {
    const rated = visibleComments.filter((c) => typeof c.rating === 'number' && c.rating > 0);
    if (rated.length === 0) return null;
    const sum = rated.reduce((acc, c) => acc + (c.rating || 0), 0);
    return sum / rated.length;
  }, [visibleComments]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !text.trim()) return;
    onAddComment({
      targetType,
      targetId,
      targetTitle,
      authorName: authorName.trim(),
      rating,
      text: text.trim(),
    });
    playUiSound('success');
    setAuthorName('');
    setText('');
    setFeedback(
      autoApprove
        ? 'دیدگاه و امتیاز شما با موفقیت منتشر شد.'
        : 'دیدگاه شما ثبت شد و پس از تأیید مدیر نمایش داده می‌شود.',
    );
    window.setTimeout(() => setFeedback(null), 4000);
  };

  return (
    <section className="pt-8 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-headline-md flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-light-primary dark:text-dark-primary" />
            <span>امتیاز و دیدگاه کاربران</span>
          </h2>
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            {visibleComments.length.toLocaleString('fa-IR')} دیدگاه تأییدشده
            {averageScore !== null && (
              <>
                <span aria-hidden="true"> · </span>
                <span>
                  میانگین امتیاز کاربران:{' '}
                  <strong className="text-light-primary dark:text-dark-primary tabular-nums">
                    {averageScore.toFixed(1)} از ۱۰
                  </strong>
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-5 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 font-label text-label-sm">
            <span>نام شما</span>
            <input
              type="text"
              required
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="مثال: کیارش"
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>
          <div className="flex flex-col gap-1.5 font-label text-label-sm">
            <span>
              امتیاز شما:{' '}
              <strong className="text-light-primary dark:text-dark-primary tabular-nums">
                {rating.toLocaleString('fa-IR')} از ۱۰
              </strong>
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setRating(num);
                    playUiSound('click');
                  }}
                  aria-label={`امتیاز ${num} از ۱۰`}
                  className={`w-8 h-8 rounded-lg font-mono text-[12px] tabular-nums transition-colors cursor-pointer ${
                    num <= rating
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="flex flex-col gap-1.5 font-label text-label-sm">
          <span>نظر یا تجربهٔ شما</span>
          <textarea
            rows={3}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="دیدگاه خود را درباره این اثر بنویسید..."
            className="px-3.5 py-2.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {feedback ? (
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary dark:text-dark-primary">
              <Check className="w-4 h-4" />
              <span>{feedback}</span>
            </span>
          ) : (
            <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              دیدگاه‌ها از داخل پنل مدیریت قابل بررسی و پاسخ‌دهی هستند.
            </span>
          )}
          <button
            type="submit"
            className="btn-sheen min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>ثبت دیدگاه</span>
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-3">
        {visibleComments.length === 0 ? (
          <div className="p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            هنوز دیدگاهی ثبت نشده است. اولین نفر باشید!
          </div>
        ) : (
          visibleComments.map((cm) => (
            <article
              key={cm.id}
              className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-title text-title-md">{cm.authorName}</span>
                  <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {cm.createdAt}
                  </span>
                </div>
                {typeof cm.rating === 'number' && (
                  <span className="inline-flex items-center gap-1 font-mono text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>{cm.rating.toFixed(0)} از ۱۰</span>
                  </span>
                )}
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {cm.text}
              </p>
              {cm.adminReply && (
                <div className="mt-1 p-3.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-primary/25 dark:border-dark-primary/25 flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1.5 font-label text-[12px] text-light-primary dark:text-dark-primary">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>پاسخ سردبیر</span>
                  </span>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {cm.adminReply}
                  </p>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
