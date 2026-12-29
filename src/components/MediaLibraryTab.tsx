import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Upload,
  Link2,
  Film,
  Image as ImageIcon,
  Trash2,
  Copy,
  Check,
  X,
  Eye,
  Server,
  HardDrive,
  ShieldAlert,
} from 'lucide-react';
import type { MediaItem } from '../data/initialData';
import { auth } from '../lib/firebase';
import {
  compressImageFile,
  formatBytes,
  saveMediaBlob,
  uploadMediaToHost,
} from '../lib/mediaStorage';
import { ResilientImage } from './ResilientImage';
import { CustomVideoPlayer } from './CustomVideoPlayer';

interface MediaLibraryTabProps {
  mediaItems: MediaItem[];
  onAddMedia: (item: MediaItem) => void;
  onDeleteMedia: (id: string) => void;
  onNotify: (msg: string, tone?: 'ok' | 'err') => void;
}

export function MediaLibraryTab({
  mediaItems,
  onAddMedia,
  onDeleteMedia,
  onNotify,
}: MediaLibraryTabProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState<'all' | 'image' | 'video'>('all');
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [uploadFileName, setUploadFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [extUrl, setExtUrl] = useState('');
  const [extName, setExtName] = useState('');
  const [extType, setExtType] = useState<'image' | 'video'>('video');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null);
  const [hasGoogleAdmin, setHasGoogleAdmin] = useState<boolean>(() => Boolean(auth.currentUser));

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((user) => {
      setHasGoogleAdmin(Boolean(user));
    });
    return () => unsub();
  }, []);

  const filtered = mediaItems.filter((item) => filter === 'all' || item.type === filter);
  const imageCount = mediaItems.filter((m) => m.type === 'image').length;
  const videoCount = mediaItems.filter((m) => m.type === 'video').length;
  const hostCount = mediaItems.filter((m) => m.source === 'host').length;

  const processFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files);
    if (!arr.length) return;
    setUploading(true);
    let hostOk = 0;
    let localOk = 0;
    let hadFallback = false;

    try {
      for (const file of arr) {
        const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv|ogg)$/i.test(file.name);
        const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name);
        if (!isVideo && !isImage) continue;

        const mediaType: 'image' | 'video' = isVideo ? 'video' : 'image';
        const blobToSave = mediaType === 'image' ? await compressImageFile(file) : file;

        if (mediaType === 'video' && blobToSave.size > 120 * 1024 * 1024) {
          onNotify(`حجم ویدیو «${file.name}» بیشتر از ۱۲۰ مگابایت است.`, 'err');
          continue;
        }
        if (mediaType === 'image' && blobToSave.size > 12 * 1024 * 1024) {
          onNotify(`حجم تصویر «${file.name}» بیشتر از ۱۲ مگابایت است.`, 'err');
          continue;
        }

        setUploadFileName(file.name);
        setUploadPct(0);

        let uploadedToHost = false;
        const user = auth.currentUser;
        if (user) {
          try {
            const idToken = await user.getIdToken();
            const hosted = await uploadMediaToHost(blobToSave, file.name, idToken, (pct) =>
              setUploadPct(pct),
            );
            onAddMedia({
              id: hosted.id,
              name: hosted.name,
              type: hosted.type,
              source: 'host',
              url: hosted.url,
              mimeType: hosted.mimeType,
              sizeBytes: hosted.sizeBytes,
              createdAt: hosted.createdAt,
            });
            hostOk += 1;
            uploadedToHost = true;
          } catch (err) {
            const msg = err instanceof Error ? err.message : '';
            if (/فرمت|حجم|پشتیبانی|بیشتر|120|12|unsupported|large/i.test(msg)) {
              onNotify(msg, 'err');
              continue;
            }
            hadFallback = true;
          }
        }

        if (!uploadedToHost) {
          const id = `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          const refUrl = await saveMediaBlob(id, blobToSave);
          onAddMedia({
            id,
            name: file.name,
            type: mediaType,
            source: 'upload',
            url: refUrl,
            mimeType: blobToSave.type || file.type,
            sizeBytes: blobToSave.size,
            createdAt: new Date().toLocaleDateString('fa-IR'),
          });
          localOk += 1;
          setUploadPct(100);
        }
      }

      if (hostOk > 0 && localOk === 0) {
        onNotify(`${hostOk} فایل با موفقیت روی هاست سایت آپلود شد و در همه دستگاه‌ها قابل پخش است.`);
      } else if (hostOk > 0 && localOk > 0) {
        onNotify(`${hostOk} فایل روی هاست سایت و ${localOk} فایل به‌صورت محلی در مرورگر ذخیره شد.`);
      } else if (localOk > 0) {
        onNotify(
          hadFallback
            ? `${localOk} فایل به‌صورت موقت در مرورگر ذخیره شد؛ برای آپلود دائمی روی هاست، با حساب گوگل مدیر وارد شوید.`
            : `${localOk} فایل در حافظه مرورگر ذخیره شد. برای آپلود دائمی روی هاست با حساب گوگل مدیر وارد شوید.`,
        );
      } else if (arr.length > 0 && hostOk === 0 && localOk === 0) {
        onNotify('فرمت فایل پشتیبانی نمی‌شود. تصویر (JPG/PNG/WebP) یا ویدیو (MP4/WebM/MOV) انتخاب کنید.', 'err');
      }
    } catch {
      onNotify('آپلود یا ذخیره فایل با خطا مواجه شد. اتصال و فضای مرورگر را بررسی کنید.', 'err');
    } finally {
      setUploading(false);
      setUploadPct(null);
      setUploadFileName('');
    }
  };

  const handleAddExternal = () => {
    const clean = extUrl.trim();
    if (!clean) return;
    const isLikelyVideo =
      extType === 'video' ||
      /youtube\.com|youtu\.be|aparat\.com|\.(mp4|webm|mov|m4v)(\?|$)/i.test(clean);
    onAddMedia({
      id: `med-${Date.now()}`,
      name: extName.trim() || clean.split('/').pop()?.slice(0, 42) || (isLikelyVideo ? 'ویدیو خارجی' : 'تصویر خارجی'),
      type: isLikelyVideo ? 'video' : 'image',
      source: 'url',
      url: clean,
      createdAt: new Date().toLocaleDateString('fa-IR'),
    });
    setExtUrl('');
    setExtName('');
    onNotify('پیوند رسانه به کتابخانه اضافه شد.');
  };

  const handleCopy = async (item: MediaItem) => {
    try {
      const fullUrl = item.url.startsWith('/') ? `${window.location.origin}${item.url}` : item.url;
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(item.id);
      onNotify('نشانی کامل رسانه کپی شد و در همه بخش‌های سایت قابل استفاده است.');
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify('کپی انجام نشد.', 'err');
    }
  };

  const getSourceBadge = (source: MediaItem['source']) => {
    if (source === 'host') {
      return {
        label: 'هاست سایت',
        icon: <Server className="w-3 h-3" />,
        className: 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary',
      };
    }
    if (source === 'upload') {
      return {
        label: 'محلی مرورگر',
        icon: <HardDrive className="w-3 h-3" />,
        className: 'bg-dark-surface/85 text-dark-tertiary',
      };
    }
    return {
      label: 'لینک خارجی',
      icon: <Link2 className="w-3 h-3" />,
      className: 'bg-dark-surface/85 text-dark-on-surface',
    };
  };

  return (
    <motion.section
      key="tab-media"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-gutter-lg"
    >
      {/* Host Storage Mode Banner */}
      {!hasGoogleAdmin && (
        <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-warning/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-body-md">
            <ShieldAlert className="w-5 h-5 text-warning dark:text-dark-tertiary shrink-0 mt-0.5" />
            <div>
              <span className="font-label text-label-lg block">حالت ذخیره محلی مرورگر فعال است</span>
              <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                برای آپلود مستقیم و دائمی ویدیوها و تصاویر روی هاست سایت (قابل پخش در همه گوشی‌ها و دستگاه‌ها)، با حساب گوگل مدیر وارد پنل شوید.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files) void processFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed p-6 sm:p-8 transition-colors flex flex-col items-center text-center gap-3 ${
          isDragging
            ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/10'
            : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,video/x-m4v,video/ogg"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) void processFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="w-14 h-14 rounded-2xl bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center">
          <Upload className="w-7 h-7" />
        </div>
        <div>
          <h2 className="font-headline text-title-lg">
            {hasGoogleAdmin ? 'آپلود مستقیم روی هاست سایت' : 'کتابخانه رسانه (مشابه وردپرس)'}
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            تصاویر (تا ۱۲ مگابایت) و ویدیوهای MP4 / WebM / MOV (تا ۱۲۰ مگابایت) را بکشید و رها کنید یا از دستگاه انتخاب کنید.
          </p>
        </div>

        {uploading && uploadPct !== null ? (
          <div className="w-full max-w-md flex flex-col gap-1.5 mt-1">
            <div className="flex items-center justify-between font-label text-label-sm">
              <span className="truncate">{uploadFileName || 'در حال آپلود...'}</span>
              <span className="font-mono text-light-primary dark:text-dark-primary tabular-nums">
                {uploadPct}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-light-surface-container dark:bg-dark-surface overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${uploadPct}%` }}
                transition={{ ease: 'easeOut', duration: 0.2 }}
                className="h-full bg-light-primary dark:bg-dark-primary rounded-full"
              />
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="btn-sheen mt-1 px-6 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
          >
            {hasGoogleAdmin ? 'آپلود تصویر یا ویدیو روی هاست' : 'انتخاب و ذخیره تصویر یا ویدیو'}
          </button>
        )}

        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex items-center gap-1.5">
          {hasGoogleAdmin ? (
            <>
              <Server className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
              <span>متصل به هاست سایت — همه فایل‌ها با لینک دائمی /uploads/ و قابلیت استریم پخش می‌شوند.</span>
            </>
          ) : (
            <>
              <HardDrive className="w-3.5 h-3.5" />
              <span>بدون ورود گوگل، فایل‌ها فعلاً فقط در مرورگر همین دستگاه ذخیره می‌شوند.</span>
            </>
          )}
        </span>
      </div>

      {/* Add external URL (MP4 / YouTube / Aparat / Image) */}
      <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
        <h3 className="font-headline text-title-md flex items-center gap-2">
          <Link2 className="w-4 h-4 text-light-primary dark:text-dark-primary" />
          <span>افزودن از طریق لینک مستقیم (MP4، آپارات، یوتیوب یا تصویر)</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <select
            value={extType}
            onChange={(e) => setExtType(e.target.value as 'image' | 'video')}
            className="md:col-span-2 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
          >
            <option value="video">ویدیو</option>
            <option value="image">تصویر</option>
          </select>
          <input
            type="text"
            value={extName}
            onChange={(e) => setExtName(e.target.value)}
            placeholder="نام نمایشی (اختیاری)"
            className="md:col-span-3 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
          />
          <input
            type="url"
            dir="ltr"
            value={extUrl}
            onChange={(e) => setExtUrl(e.target.value)}
            placeholder="https://... (MP4, YouTube, Aparat, JPG)"
            className="md:col-span-5 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md text-left"
          />
          <button
            type="button"
            onClick={handleAddExternal}
            className="md:col-span-2 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
          >
            افزودن لینک
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'all', label: `همه (${mediaItems.length})` },
              { key: 'image', label: `تصاویر (${imageCount})` },
              { key: 'video', label: `ویدیوها (${videoCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`px-4 py-1.5 rounded-full font-label text-label-sm cursor-pointer transition-colors ${
                filter === f.key
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {hostCount > 0 && (
          <span className="font-label text-label-sm text-light-primary dark:text-dark-primary inline-flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5" />
            <span>{hostCount} فایل روی هاست سایت</span>
          </span>
        )}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          هنوز فایلی در این بخش آپلود یا ثبت نشده است. از کادر بالا فایل اضافه کنید.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-gutter-md">
          {filtered.map((item) => {
            const badge = getSourceBadge(item.source);
            return (
              <div
                key={item.id}
                className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  className="relative aspect-[16/10] w-full bg-dark-surface-container-lowest overflow-hidden cursor-pointer group"
                >
                  {item.type === 'image' ? (
                    <ResilientImage
                      src={item.url}
                      alt={item.name}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-dark-primary bg-gradient-to-br from-dark-surface to-dark-surface-container">
                      <Film className="w-10 h-10" />
                      <span className="font-label text-[11px] text-dark-on-surface-variant">
                        {item.source === 'host'
                          ? 'ویدیوی هاست سایت'
                          : item.source === 'upload'
                            ? 'ویدیوی محلی مرورگر'
                            : 'ویدیوی خارجی'}
                      </span>
                    </div>
                  )}
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-dark-surface/85 text-dark-on-surface font-label text-[11px] inline-flex items-center gap-1">
                    {item.type === 'video' ? <Film className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
                    {item.type === 'video' ? 'ویدیو' : 'تصویر'}
                  </span>
                  <span
                    className={`absolute top-2 left-2 px-2 py-0.5 rounded font-label text-[10px] inline-flex items-center gap-1 ${badge.className}`}
                  >
                    {badge.icon}
                    {badge.label}
                  </span>
                  <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <Eye className="w-6 h-6 text-white" />
                  </span>
                </button>

                <div className="p-3 flex flex-col gap-2">
                  <span className="font-label text-label-sm truncate" title={item.name}>
                    {item.name}
                  </span>
                  <div className="flex items-center justify-between text-[11px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>{item.createdAt}</span>
                    <span>{item.sizeBytes ? formatBytes(item.sizeBytes) : item.source === 'url' ? 'URL' : ''}</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleCopy(item)}
                      className="flex-1 py-1.5 px-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface hover:border-light-primary dark:hover:border-dark-primary font-label text-[12px] inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedId === item.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === item.id ? 'کپی شد' : 'کپی لینک'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteMedia(item.id);
                        onNotify('فایل از کتابخانه رسانه حذف شد.');
                      }}
                      aria-label="حذف رسانه"
                      className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:text-light-error dark:hover:text-dark-error cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      <AnimatePresence>
        {previewItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewItem(null)}
            className="fixed inset-0 z-50 bg-dark-scrim/80 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[90dvh] overflow-y-auto rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-headline text-title-md truncate">{previewItem.name}</h4>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="w-8 h-8 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {previewItem.type === 'video' ? (
                <CustomVideoPlayer
                  videoUrl={previewItem.url}
                  title={previewItem.name}
                  tag={
                    previewItem.source === 'host'
                      ? 'فایل روی هاست سایت'
                      : previewItem.source === 'upload'
                        ? 'فایل محلی مرورگر'
                        : 'ویدیو خارجی'
                  }
                  autoStart
                />
              ) : (
                <div className="rounded-lg overflow-hidden bg-black/5 max-h-[65dvh] flex items-center justify-center">
                  <ResilientImage
                    src={previewItem.url}
                    alt={previewItem.name}
                    className="max-h-[65dvh] w-auto object-contain"
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2 text-label-sm font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="truncate" dir="ltr">
                  {previewItem.url.startsWith('/') ? `${window.location.origin}${previewItem.url}` : previewItem.url}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(previewItem)}
                  className="shrink-0 px-3 py-1 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label cursor-pointer"
                >
                  کپی نشانی
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
