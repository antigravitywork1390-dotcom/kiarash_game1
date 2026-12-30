import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  ImagePlus,
  Link2,
  Pause,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { IMAGE_OPTIONS, type StoryAccent, type StoryItem } from '../data/initialData';
import { isExternalHref, navigateTo, sanitizeSiteHref } from '../lib/routing';
import { playUiSound } from '../lib/sound';
import { ResilientImage } from './ResilientImage';

interface StoryBarProps {
  stories: StoryItem[];
  onAddStory: (story: Omit<StoryItem, 'id' | 'createdAt' | 'likes'>) => void;
  onDeleteStory: (id: string) => void;
  onLikeStory: (id: string) => void;
}

const ACCENT_RING_MAP: Record<StoryAccent, { ring: string; dot: string; label: string; badge: string }> = {
  cyan: {
    ring: 'bg-gradient-to-tr from-[#2779FF] via-[#19D5E8] to-[#6CE4F2]',
    dot: 'bg-[#19D5E8]',
    label: 'فیروزه‌ای',
    badge: 'bg-[#19D5E8] text-[#04151E]',
  },
  blue: {
    ring: 'bg-gradient-to-tr from-[#1D4ED8] via-[#2779FF] to-[#60A5FA]',
    dot: 'bg-[#2779FF]',
    label: 'آبی',
    badge: 'bg-[#2779FF] text-white',
  },
  violet: {
    ring: 'bg-gradient-to-tr from-[#6D28D9] via-[#8B5CF6] to-[#C4B5FD]',
    dot: 'bg-[#8B5CF6]',
    label: 'بنفش',
    badge: 'bg-[#7C3AED] text-white',
  },
  amber: {
    ring: 'bg-gradient-to-tr from-[#D97706] via-[#F59E0B] to-[#FDE68A]',
    dot: 'bg-[#F59E0B]',
    label: 'طلایی',
    badge: 'bg-[#F59E0B] text-[#1A1202]',
  },
  rose: {
    ring: 'bg-gradient-to-tr from-[#BE123C] via-[#F43F5E] to-[#FDA4AF]',
    dot: 'bg-[#F43F5E]',
    label: 'سرخ',
    badge: 'bg-[#E11D48] text-white',
  },
  emerald: {
    ring: 'bg-gradient-to-tr from-[#047857] via-[#10B981] to-[#6EE7B7]',
    dot: 'bg-[#10B981]',
    label: 'زمردی',
    badge: 'bg-[#10B981] text-[#032419]',
  },
};

const STORY_DURATION_MS = 5500;
const PRESET_ARTWORKS = IMAGE_OPTIONS.slice(0, 6);

export function StoryBar({ stories, onAddStory, onDeleteStory, onLikeStory }: StoryBarProps) {
  const [viewedIds, setViewedIds] = useState<Set<string>>(() => new Set());
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [creatorOpen, setCreatorOpen] = useState(false);

  // Creator form state
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [author, setAuthor] = useState('');
  const [image, setImage] = useState(PRESET_ARTWORKS[0]?.url || '');
  const [accent, setAccent] = useState<StoryAccent>('cyan');
  const [linkHref, setLinkHref] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeStory = activeIndex !== null ? stories[activeIndex] ?? null : null;

  const markViewed = (id: string) => {
    setViewedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const openStoryAt = (idx: number) => {
    if (idx < 0 || idx >= stories.length) return;
    setActiveIndex(idx);
    setProgress(0);
    setIsPaused(false);
    markViewed(stories[idx].id);
    playUiSound('click');
  };

  const closeViewer = () => {
    setActiveIndex(null);
    setProgress(0);
    setIsPaused(false);
  };

  const goNext = () => {
    if (activeIndex === null) return;
    if (activeIndex + 1 < stories.length) {
      openStoryAt(activeIndex + 1);
    } else {
      closeViewer();
    }
  };

  const goPrev = () => {
    if (activeIndex === null) return;
    if (activeIndex > 0) {
      openStoryAt(activeIndex - 1);
    } else {
      setProgress(0);
    }
  };

  // Auto-advance timer for active story
  useEffect(() => {
    if (activeIndex === null || isPaused || !activeStory) return;
    const stepMs = 80;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / STORY_DURATION_MS) * 100;
        if (next >= 100) {
          if (activeIndex + 1 < stories.length) {
            const targetIdx = activeIndex + 1;
            setActiveIndex(targetIdx);
            if (stories[targetIdx]) markViewed(stories[targetIdx].id);
            return 0;
          }
          setActiveIndex(null);
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [activeIndex, isPaused, activeStory, stories]);

  // Keyboard navigation inside viewer
  useEffect(() => {
    if (activeIndex === null && !creatorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (creatorOpen) setCreatorOpen(false);
        else closeViewer();
      } else if (activeIndex !== null && e.key === 'ArrowLeft') {
        goNext();
      } else if (activeIndex !== null && e.key === 'ArrowRight') {
        goPrev();
      } else if (activeIndex !== null && e.key === ' ') {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('لطفاً یک فایل تصویری معتبر انتخاب کنید.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImage(reader.result);
        setFormError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitStory = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanCaption = caption.trim();
    const cleanAuthor = author.trim() || 'کاربر';
    if (!cleanTitle) {
      setFormError('عنوان استوری نمی‌تواند خالی باشد.');
      return;
    }
    if (!image.trim()) {
      setFormError('لطفاً یک تصویر برای استوری انتخاب کنید.');
      return;
    }
    onAddStory({
      title: cleanTitle,
      caption: cleanCaption || cleanTitle,
      author: cleanAuthor,
      image: image.trim(),
      accent,
      linkHref: linkHref.trim() || undefined,
      linkLabel: linkLabel.trim() || (linkHref.trim() ? 'مشاهده مطلب' : undefined),
      isUserCreated: true,
    });
    setTitle('');
    setCaption('');
    setAuthor('');
    setLinkHref('');
    setLinkLabel('');
    setAccent('cyan');
    setFormError('');
    setCreatorOpen(false);
    playUiSound('success');
  };

  const handleLike = (id: string) => {
    if (likedIds.has(id)) return;
    setLikedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    onLikeStory(id);
    playUiSound('chime');
  };

  const handleStoryLinkClick = (rawHref: string) => {
    const safe = sanitizeSiteHref(rawHref);
    closeViewer();
    if (isExternalHref(safe)) {
      window.open(safe, '_blank', 'noopener,noreferrer');
      return;
    }
    navigateTo(safe);
  };

  const handleDeleteCurrent = (id: string) => {
    onDeleteStory(id);
    closeViewer();
  };

  return (
    <>
      {/* Top Horizontal Story Bar */}
      <section
        aria-label="استوری‌های کوتاه"
        className="border-b border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-low/80 dark:bg-dark-surface-container-low/95"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg py-3.5">
          <div className="flex items-start gap-4 sm:gap-5 overflow-x-auto pb-1 scrollbar-thin">
            {/* Add Story Button */}
            <button
              type="button"
              onClick={() => {
                setCreatorOpen(true);
                playUiSound('click');
              }}
              className="group shrink-0 flex flex-col items-center gap-1.5 w-[74px] sm:w-[82px] cursor-pointer focus-visible:outline-none"
            >
              <div className="relative w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full p-[2px] border-2 border-dashed border-light-primary/70 dark:border-dark-primary/75 group-hover:border-light-primary dark:group-hover:border-dark-primary transition-colors flex items-center justify-center bg-light-surface dark:bg-dark-surface-container">
                <span className="w-full h-full rounded-full bg-light-primary/10 dark:bg-dark-primary/12 flex items-center justify-center text-light-primary dark:text-dark-primary group-hover:bg-light-primary/18 dark:group-hover:bg-dark-primary/20 transition-colors">
                  <Plus className="w-6 h-6" />
                </span>
              </div>
              <span className="font-label text-[11px] sm:text-[12px] text-light-on-surface dark:text-dark-on-surface truncate w-full text-center">
                افزودن استوری
              </span>
            </button>

            {/* Stories List */}
            {stories.map((story, idx) => {
              const seen = viewedIds.has(story.id);
              const palette = ACCENT_RING_MAP[story.accent] || ACCENT_RING_MAP.cyan;
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => openStoryAt(idx)}
                  className="group shrink-0 flex flex-col items-center gap-1.5 w-[74px] sm:w-[82px] cursor-pointer focus-visible:outline-none"
                >
                  <div
                    className={`w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full p-[2.5px] transition-opacity ${
                      seen
                        ? 'bg-light-outline-variant dark:bg-dark-outline-variant opacity-80'
                        : palette.ring
                    }`}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden border-2 border-light-surface dark:border-dark-surface-container-low bg-dark-surface-container">
                      <ResilientImage
                        src={story.image}
                        alt={story.title}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                  </div>
                  <span
                    className={`font-label text-[11px] sm:text-[12px] truncate w-full text-center ${
                      seen
                        ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        : 'text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {story.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Story Viewer Modal */}
      <AnimatePresence>
        {activeStory && activeIndex !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activeStory.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={closeViewer}
            className="fixed inset-0 z-50 bg-[#030A0F]/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          >
            {/* Prev / Next desktop controls */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              disabled={activeIndex === 0}
              aria-label="استوری قبلی"
              className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 ml-4 disabled:opacity-30 cursor-pointer transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[420px] aspect-[9/16] max-h-[88dvh] rounded-2xl overflow-hidden bg-[#07131B] border border-[#1C3B49] shadow-2xl flex flex-col justify-between"
            >
              {/* Background Story Image */}
              <ResilientImage
                src={activeStory.image}
                alt={activeStory.title}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-[#07131B]/80 via-transparent to-[#07131B]/95"
              />

              {/* Tap Navigation Zones */}
              <div className="absolute inset-y-20 inset-x-0 z-10 flex">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="قبلی"
                  className="w-1/3 h-full cursor-pointer bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? 'ادامه پخش' : 'توقف موقت'}
                  className="w-1/3 h-full cursor-pointer bg-transparent"
                />
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="بعدی"
                  className="w-1/3 h-full cursor-pointer bg-transparent"
                />
              </div>

              {/* Top Progress Bars + Author Header */}
              <div className="relative z-20 p-4 flex flex-col gap-3">
                <div className="flex items-center gap-1" dir="ltr">
                  {stories.map((st, idx) => (
                    <div
                      key={st.id}
                      className="flex-1 h-[3px] rounded-full bg-white/25 overflow-hidden"
                    >
                      <div
                        className="h-full bg-[#19D5E8] transition-all duration-75"
                        style={{
                          width:
                            idx < activeIndex
                              ? '100%'
                              : idx === activeIndex
                                ? `${Math.min(100, progress)}%`
                                : '0%',
                        }}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-9 h-9 rounded-full p-[1.5px] shrink-0 ${(ACCENT_RING_MAP[activeStory.accent] || ACCENT_RING_MAP.cyan).ring}`}>
                      <img
                        src={activeStory.image}
                        alt=""
                        className="w-full h-full rounded-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="block font-title text-[14px] text-white truncate">
                        {activeStory.title}
                      </span>
                      <span className="block font-label text-[11px] text-[#A7BAC5] truncate">
                        {activeStory.author} · {activeStory.createdAt}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsPaused((p) => !p)}
                      aria-label={isPaused ? 'ادامه پخش' : 'توقف موقت'}
                      className="w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center cursor-pointer transition-colors"
                    >
                      {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    </button>
                    {activeStory.isUserCreated && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCurrent(activeStory.id)}
                        aria-label="حذف استوری"
                        className="w-9 h-9 rounded-full bg-black/40 hover:bg-red-600/80 text-white flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={closeViewer}
                      aria-label="بستن استوری"
                      className="w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom Caption & Actions */}
              <div className="relative z-20 p-5 flex flex-col gap-3.5">
                <p className="font-body text-[15px] leading-relaxed text-[#F2F7FA]">
                  {activeStory.caption}
                </p>
                <div className="flex items-center justify-between gap-3">
                  {activeStory.linkHref ? (
                    <button
                      type="button"
                      onClick={() => handleStoryLinkClick(activeStory.linkHref!)}
                      className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#19D5E8] hover:bg-[#3CE0F0] text-[#04151E] font-label text-label-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Link2 className="w-4 h-4" />
                      <span>{activeStory.linkLabel || 'مشاهده مطلب'}</span>
                    </button>
                  ) : (
                    <div className="flex-1" />
                  )}
                  <button
                    type="button"
                    onClick={() => handleLike(activeStory.id)}
                    aria-label="پسندیدن استوری"
                    className={`min-h-[44px] px-4 rounded-xl border font-mono text-label-sm inline-flex items-center gap-2 cursor-pointer transition-colors tabular-nums ${
                      likedIds.has(activeStory.id)
                        ? 'bg-[#F43F5E]/20 border-[#F43F5E] text-[#FDA4AF]'
                        : 'bg-black/40 border-white/20 text-white hover:border-[#19D5E8]'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${likedIds.has(activeStory.id) ? 'fill-current text-[#F43F5E]' : ''}`}
                    />
                    <span>{activeStory.likes.toLocaleString('fa-IR')}</span>
                  </button>
                </div>
              </div>
            </motion.div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              disabled={activeIndex === stories.length - 1}
              aria-label="استوری بعدی"
              className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 mr-4 disabled:opacity-30 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Story Creator Modal */}
      <AnimatePresence>
        {creatorOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="ساخت استوری جدید"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setCreatorOpen(false)}
            className="fixed inset-0 z-50 bg-[#030A0F]/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl my-auto rounded-2xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ImagePlus className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                  <h2 className="font-headline text-title-lg">استوری‌ساز همگانی</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCreatorOpen(false)}
                  aria-label="بستن"
                  className="w-9 h-9 rounded-xl bg-light-surface-container dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitStory} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Form Controls */}
                <div className="md:col-span-7 flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm">عنوان کوتاه استوری</span>
                      <input
                        type="text"
                        maxLength={28}
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="مثلاً: لحظه طلایی من"
                        className="min-h-[42px] px-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm">نام شما</span>
                      <input
                        type="text"
                        maxLength={20}
                        value={author}
                        onChange={(e) => setAuthor(e.target.value)}
                        placeholder="مثلاً: کیارش"
                        className="min-h-[42px] px-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-sm">متن توضیح استوری</span>
                    <textarea
                      rows={3}
                      maxLength={200}
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="یک توضیح کوتاه درباره بازی، رکورد یا خبر مورد نظرتان بنویسید..."
                      className="p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary resize-none"
                    />
                  </label>

                  <div className="flex flex-col gap-2">
                    <span className="font-label text-label-sm">انتخاب تصویر پس‌زمینه</span>
                    <div className="grid grid-cols-6 gap-2">
                      {PRESET_ARTWORKS.map((art) => (
                        <button
                          key={art.url}
                          type="button"
                          onClick={() => setImage(art.url)}
                          className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer transition-colors ${
                            image === art.url
                              ? 'border-light-primary dark:border-dark-primary'
                              : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img src={art.url} alt={art.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 mt-1">
                      <input
                        type="url"
                        value={image.startsWith('data:') ? '' : image}
                        onChange={(e) => setImage(e.target.value)}
                        placeholder="یا لینک مستقیم تصویر را وارد کنید..."
                        className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                      />
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFilePick}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[40px] px-3.5 rounded-xl bg-light-surface-container dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-[12px] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>آپلود عکس</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="font-label text-label-sm">رنگ حلقه استوری</span>
                    <div className="flex flex-wrap gap-2">
                      {(Object.keys(ACCENT_RING_MAP) as StoryAccent[]).map((key) => {
                        const info = ACCENT_RING_MAP[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setAccent(key)}
                            className={`px-3 py-1.5 rounded-full border font-label text-[12px] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                              accent === key
                                ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                                : 'border-light-outline-variant dark:border-dark-outline-variant'
                            }`}
                          >
                            <span className={`w-2.5 h-2.5 rounded-full ${info.dot}`} />
                            <span>{info.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm">لینک اختیاری</span>
                      <input
                        type="text"
                        value={linkHref}
                        onChange={(e) => setLinkHref(e.target.value)}
                        placeholder="/games یا https://..."
                        dir="ltr"
                        className="min-h-[40px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-left"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm">متن دکمه لینک</span>
                      <input
                        type="text"
                        value={linkLabel}
                        onChange={(e) => setLinkLabel(e.target.value)}
                        placeholder="مثلاً: مشاهده بازی"
                        className="min-h-[40px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
                      />
                    </label>
                  </div>

                  {formError && (
                    <p className="font-label text-[12px] text-red-500">{formError}</p>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setCreatorOpen(false)}
                      className="min-h-[42px] px-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm cursor-pointer"
                    >
                      انصراف
                    </button>
                    <button
                      type="submit"
                      className="min-h-[42px] px-6 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                    >
                      انتشار استوری
                    </button>
                  </div>
                </div>

                {/* Live Preview */}
                <div className="md:col-span-5 flex flex-col items-center justify-center gap-3">
                  <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    پیش‌نمایش زنده
                  </span>
                  <div className="relative w-full max-w-[230px] aspect-[9/16] rounded-2xl overflow-hidden bg-[#07131B] border border-[#1C3B49] flex flex-col justify-between">
                    {image ? (
                      <img src={image} alt="پیش‌نمایش استوری" className="absolute inset-0 w-full h-full object-cover" />
                    ) : null}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-b from-[#07131B]/75 via-transparent to-[#07131B]/95"
                    />
                    <div className="relative z-10 p-3 flex items-center gap-2">
                      <span className={`w-7 h-7 rounded-full p-[1.5px] shrink-0 ${ACCENT_RING_MAP[accent].ring}`}>
                        <span className="block w-full h-full rounded-full overflow-hidden bg-[#07131B]">
                          {image && <img src={image} alt="" className="w-full h-full object-cover" />}
                        </span>
                      </span>
                      <div className="min-w-0">
                        <span className="block font-title text-[12px] text-white truncate">
                          {title.trim() || 'عنوان استوری'}
                        </span>
                        <span className="block font-label text-[10px] text-[#A7BAC5] truncate">
                          {author.trim() || 'کاربر'} · اکنون
                        </span>
                      </div>
                    </div>
                    <div className="relative z-10 p-3 flex flex-col gap-2">
                      <p className="font-body text-[12px] text-[#F2F7FA] line-clamp-3">
                        {caption.trim() || 'متن توضیح استوری شما اینجا نمایش داده می‌شود.'}
                      </p>
                      {linkHref.trim() && (
                        <span className={`w-full py-1.5 rounded-lg text-center font-label text-[11px] ${ACCENT_RING_MAP[accent].badge}`}>
                          {linkLabel.trim() || 'مشاهده مطلب'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
