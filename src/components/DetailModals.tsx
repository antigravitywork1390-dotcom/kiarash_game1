import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Calendar,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
  Gamepad2,
} from 'lucide-react';
import type { Article, EditorialPick, GameItem, ReviewSpotlight, TrailerItem } from '../data/initialData';
import { ResilientImage } from './ResilientImage';
import { CustomVideoPlayer } from './CustomVideoPlayer';

export type ActiveModal =
  | { type: 'article'; item: Article }
  | { type: 'game'; item: GameItem }
  | { type: 'trailer'; item: TrailerItem }
  | { type: 'review'; item: ReviewSpotlight }
  | { type: 'pick'; item: EditorialPick }
  | null;

interface DetailModalsProps {
  modal: ActiveModal;
  onClose: () => void;
}

export function DetailModals({ modal, onClose }: DetailModalsProps) {
  const [seekSignal, setSeekSignal] = useState<{ timePct: number; nonce: number } | null>(null);

  useEffect(() => {
    if (!modal) return;
    setSeekSignal(null);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modal, onClose]);

  return (
    <AnimatePresence>
      {modal && (
        <motion.div
          key="detail-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 bg-dark-scrim/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-label={modal.item.title}
          onClick={onClose}
        >
          <motion.div
            key="detail-modal-panel"
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 18 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="w-full max-w-3xl max-h-[90dvh] flex flex-col rounded-lg bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-4 sm:px-gutter-lg py-3 sm:py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3 sm:gap-gutter-md shrink-0">
              <h3 className="font-headline text-title-md sm:text-title-lg text-light-on-surface dark:text-dark-on-surface line-clamp-1">
                {modal.item.title}
              </h3>
              <motion.button
                type="button"
                whileHover={{ rotate: 90, scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                transition={{ duration: 0.2 }}
                onClick={onClose}
                aria-label="بستن"
                className="w-9 h-9 shrink-0 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface flex items-center justify-center hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-bright transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-gutter-lg overflow-y-auto flex flex-col gap-5 sm:gap-gutter-lg">
              {modal.type === 'article' && (
                <>
                  {modal.item.videoUrl ? (
                    <CustomVideoPlayer
                      videoUrl={modal.item.videoUrl}
                      posterUrl={modal.item.image}
                      title={modal.item.title}
                      caption={modal.item.videoCaption}
                      tag="ویدیوی اختصاصی مقاله"
                    />
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, scale: 1.03 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.45 }}
                      className="relative aspect-[616/353] w-full rounded-md overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant"
                    >
                      <ResilientImage
                        src={modal.item.image}
                        alt={modal.item.title}
                        motionVariant="pan-right"
                        className="w-full h-full object-cover object-center"
                      />
                    </motion.div>
                  )}
                  <div className="flex flex-wrap items-center gap-gutter-md text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                    <span className="text-light-primary dark:text-dark-primary font-bold">
                      {modal.item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {modal.item.date}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      زمان مطالعه: {modal.item.readTime}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      {modal.item.author}
                    </span>
                  </div>
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {modal.item.summary}
                  </p>
                  <div className="space-y-4 font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant leading-8">
                    {modal.item.content.split('\n\n').map((para, idx) => (
                      <motion.p
                        key={idx}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.12 + idx * 0.08, duration: 0.4 }}
                      >
                        {para}
                      </motion.p>
                    ))}
                  </div>
                </>
              )}

              {modal.type === 'game' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-lg items-center">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.4 }}
                      className="sm:col-span-6 aspect-[616/353] w-full rounded-md overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant"
                    >
                      <ResilientImage
                        src={modal.item.image}
                        alt={modal.item.title}
                        motionVariant="breathe"
                        className="w-full h-full object-cover object-center"
                      />
                    </motion.div>
                    <div className="sm:col-span-6 flex flex-col gap-gutter-sm">
                      <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                        {modal.item.genreLabel}
                      </span>
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-display-lg text-light-primary dark:text-dark-primary tabular-nums leading-none">
                          {modal.item.score.toFixed(1)}
                        </span>
                        <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          / 10
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-highest overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, modal.item.score * 10)}%` }}
                          transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
                        />
                      </div>
                      <div className="mt-2 space-y-1.5 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <div className="flex items-center justify-between gap-2">
                          <span>پلتفرم‌ها</span>
                          <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface">
                            {modal.item.platformText}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span>سازنده</span>
                          <span className="font-mono text-label-sm text-light-on-surface dark:text-dark-on-surface">
                            {modal.item.developer}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span>تاریخ انتشار</span>
                          <span className="text-light-on-surface dark:text-dark-on-surface">
                            {modal.item.releaseDate}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3 border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-md">
                    <h4 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
                      <Gamepad2 className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                      بررسی تخصصی تحریریه
                    </h4>
                    <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant leading-8">
                      {modal.item.fullReview}
                    </p>
                  </div>
                </>
              )}

              {modal.type === 'trailer' && (
                <>
                  <CustomVideoPlayer
                    videoUrl={modal.item.videoUrl}
                    posterUrl={modal.item.image}
                    title={modal.item.title}
                    tag={modal.item.tag}
                    fallbackDurationSeconds={modal.item.durationSeconds}
                    fallbackDurationLabel={modal.item.duration}
                    externalSeekSignal={seekSignal}
                    autoStart
                  />

                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {modal.item.summary}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                    {modal.item.chapters.map((ch, idx) => (
                      <motion.button
                        key={idx}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          const targetPct = idx === 0 ? 0 : idx === 1 ? 40 : 75;
                          setSeekSignal((prev) => ({
                            timePct: targetPct,
                            nonce: (prev?.nonce ?? 0) + 1,
                          }));
                        }}
                        className="text-right p-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
                      >
                        <span className="block font-mono text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
                          {ch.time}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                          {ch.label}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </>
              )}

              {modal.type === 'review' && (
                <>
                  <div className="relative aspect-[616/353] w-full rounded-md overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
                    <ResilientImage
                      src={modal.item.image}
                      alt={modal.item.title}
                      motionVariant="pan-left"
                      className="w-full h-full object-cover object-center"
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.18, type: 'spring', stiffness: 260, damping: 22 }}
                      className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 px-3.5 py-2 sm:px-gutter-lg sm:py-gutter-md rounded-md bg-light-surface/95 dark:bg-dark-surface/95 border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2.5 sm:gap-gutter-md max-w-[calc(100%-24px)]"
                    >
                      <span className="font-display text-headline-md sm:text-headline-lg text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                        {modal.item.score.toFixed(1)}
                      </span>
                      <div className="min-w-0">
                        <span className="block font-label text-label-sm sm:text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                          {modal.item.verdict}
                        </span>
                        <span className="font-label text-[11px] sm:text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate block">
                          منتقد: {modal.item.critic}
                        </span>
                      </div>
                    </motion.div>
                  </div>
                  <div className="space-y-4 font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant leading-8">
                    {modal.item.fullText.split('\n\n').map((para, idx) => (
                      <motion.p
                        key={idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 + idx * 0.08 }}
                      >
                        {para}
                      </motion.p>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                      <span className="font-label text-label-lg text-light-secondary dark:text-dark-primary flex items-center gap-2 mb-gutter-xs">
                        <CheckCircle2 className="w-4 h-4" />
                        نقاط قوت
                      </span>
                      <ul className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant space-y-1.5">
                        {modal.item.pros.map((pro, i) => (
                          <li key={i}>• {pro}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                      <span className="font-label text-label-lg text-light-error dark:text-dark-error flex items-center gap-2 mb-gutter-xs">
                        <AlertCircle className="w-4 h-4" />
                        نقاط ضعف
                      </span>
                      <ul className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant space-y-1.5">
                        {modal.item.cons.map((con, i) => (
                          <li key={i}>• {con}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              )}

              {modal.type === 'pick' && (
                <>
                  <div className="aspect-[616/353] w-full rounded-md overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
                    <ResilientImage
                      src={modal.item.image}
                      alt={modal.item.title}
                      motionVariant="drift"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                  <div className="flex items-center gap-gutter-md text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                    <span className="text-light-primary dark:text-dark-primary font-bold">
                      {modal.item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>نویسنده: {modal.item.author}</span>
                    <span aria-hidden="true">·</span>
                    <span>زمان مطالعه: {modal.item.readTime}</span>
                  </div>
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {modal.item.summary}
                  </p>
                  <div className="space-y-4 font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant leading-8">
                    {modal.item.content.split('\n\n').map((para, idx) => (
                      <motion.p
                        key={idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.12 + idx * 0.08 }}
                      >
                        {para}
                      </motion.p>
                    ))}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
