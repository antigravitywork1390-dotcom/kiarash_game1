import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Upload,
  Film,
  Image as ImageIcon,
  Check,
  Link2,
  Server,
  HardDrive,
  ShieldAlert,
} from 'lucide-react';
import { IMAGE_OPTIONS, type MediaItem } from '../data/initialData';
import { auth } from '../lib/firebase';
import {
  compressImageFile,
  formatBytes,
  saveMediaBlob,
  uploadMediaToHost,
} from '../lib/mediaStorage';
import { ResilientImage } from './ResilientImage';

interface MediaPickerModalProps {
  open: boolean;
  acceptType: 'image' | 'video';
  mediaItems: MediaItem[];
  onClose: () => void;
  onSelect: (url: string) => void;
  onAddMedia: (item: MediaItem) => void;
}

export function MediaPickerModal({
  open,
  acceptType,
  mediaItems,
  onClose,
  onSelect,
  onAddMedia,
}: MediaPickerModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [urlDraft, setUrlDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [hasGoogleAdmin, setHasGoogleAdmin] = useState<boolean>(() => Boolean(auth.currentUser));

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((user) => {
      setHasGoogleAdmin(Boolean(user));
    });
    return () => unsub();
  }, []);

  const filtered = mediaItems.filter((m) => m.type === acceptType);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setUploadError('');
    setUploadPct(0);
    try {
      const blobToSave = acceptType === 'image' ? await compressImageFile(file) : file;

      if (acceptType === 'video' && blobToSave.size > 120 * 1024 * 1024) {
        setUploadError('حجم ویدیو نباید بیشتر از ۱۲۰ مگابایت باشد.');
        return;
      }
      if (acceptType === 'image' && blobToSave.size > 12 * 1024 * 1024) {
        setUploadError('حجم تصویر نباید بیشتر از ۱۲ مگابایت باشد.');
        return;
      }

      const user = auth.currentUser;
      if (user) {
        try {
          const idToken = await user.getIdToken();
          const hosted = await uploadMediaToHost(blobToSave, file.name, idToken, (pct) =>
            setUploadPct(pct),
          );
          const item: MediaItem = {
            id: hosted.id,
            name: hosted.name,
            type: hosted.type,
            source: 'host',
            url: hosted.url,
            mimeType: hosted.mimeType,
            sizeBytes: hosted.sizeBytes,
            createdAt: hosted.createdAt,
          };
          onAddMedia(item);
          onSelect(hosted.url);
          onClose();
          return;
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (/فرمت|حجم|پشتیبانی|بیشتر|120|12|unsupported|large/i.test(msg)) {
            setUploadError(msg);
            return;
          }
          // Fall back gracefully to local browser storage on auth/network issues
        }
      }

      const id = `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const refUrl = await saveMediaBlob(id, blobToSave);
      const item: MediaItem = {
        id,
        name: file.name,
        type: acceptType,
        source: 'upload',
        url: refUrl,
        mimeType: blobToSave.type || file.type,
        sizeBytes: blobToSave.size,
        createdAt: new Date().toLocaleDateString('fa-IR'),
      };
      onAddMedia(item);
      onSelect(refUrl);
      onClose();
    } catch {
      setUploadError('خطا در آپلود یا ذخیره‌سازی فایل.');
    } finally {
      setUploading(false);
      setUploadPct(null);
    }
  };

  const handleUseUrl = () => {
    const clean = urlDraft.trim();
    if (!clean) return;
    const item: MediaItem = {
      id: `med-${Date.now()}`,
      name: clean.split('/').pop()?.slice(0, 40) || (acceptType === 'video' ? 'ویدیو خارجی' : 'تصویر خارجی'),
      type: acceptType,
      source: 'url',
      url: clean,
      createdAt: new Date().toLocaleDateString('fa-IR'),
    };
    onAddMedia(item);
    onSelect(clean);
    setUrlDraft('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[88dvh] flex flex-col rounded-2xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {acceptType === 'video' ? (
                  <Film className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                ) : (
                  <ImageIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                )}
                <h3 className="font-headline text-title-lg">
                  {acceptType === 'video' ? 'انتخاب یا آپلود ویدیو' : 'انتخاب یا آپلود تصویر'}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center cursor-pointer"
                aria-label="بستن"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex flex-col gap-5">
              {!hasGoogleAdmin && (
                <div className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-warning/40 flex items-center gap-2 text-[12px] font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <ShieldAlert className="w-4 h-4 text-warning dark:text-dark-tertiary shrink-0" />
                  <span>
                    برای آپلود دائمی روی هاست سایت با حساب گوگل مدیر وارد شوید؛ فعلاً فایل‌ها در مرورگر ذخیره می‌شوند.
                  </span>
                </div>
              )}

              {/* Quick Upload & URL Bar */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="min-h-[48px] px-4 py-3 rounded-xl border-2 border-dashed border-light-primary/50 dark:border-dark-primary/50 bg-light-primary/5 dark:bg-dark-primary/10 hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 flex items-center justify-center gap-2 font-label text-label-sm text-light-primary dark:text-dark-primary cursor-pointer transition-colors disabled:opacity-70"
                >
                  <Upload className="w-4 h-4" />
                  <span>
                    {uploading
                      ? uploadPct !== null
                        ? `در حال آپلود... ${uploadPct}%`
                        : 'در حال ذخیره...'
                      : acceptType === 'video'
                        ? hasGoogleAdmin
                          ? 'آپلود ویدیو روی هاست (MP4 / WebM / MOV)'
                          : 'آپلود ویدیو (محلی مرورگر)'
                        : hasGoogleAdmin
                          ? 'آپلود تصویر روی هاست (PNG / JPG / WebP)'
                          : 'آپلود تصویر (محلی مرورگر)'}
                  </span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept={
                    acceptType === 'video'
                      ? 'video/mp4,video/webm,video/quicktime,video/x-m4v,video/ogg'
                      : 'image/jpeg,image/png,image/webp,image/gif'
                  }
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUpload(f);
                    e.target.value = '';
                  }}
                />

                <div className="flex gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Link2 className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                    <input
                      type="url"
                      dir="ltr"
                      value={urlDraft}
                      onChange={(e) => setUrlDraft(e.target.value)}
                      placeholder={
                        acceptType === 'video'
                          ? 'https://youtube.com/... یا MP4 / آپارات'
                          : 'https://... لینک تصویر'
                      }
                      className="w-full h-12 pr-9 pl-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm text-left font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleUseUrl}
                    className="h-12 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shrink-0 cursor-pointer"
                  >
                    استفاده
                  </button>
                </div>
              </div>

              {uploading && uploadPct !== null && (
                <div className="h-2 w-full rounded-full bg-light-surface-container dark:bg-dark-surface overflow-hidden">
                  <div
                    className="h-full bg-light-primary dark:bg-dark-primary transition-all duration-150"
                    style={{ width: `${uploadPct}%` }}
                  />
                </div>
              )}

              {uploadError && (
                <p className="text-label-sm font-label text-light-error dark:text-dark-error">
                  {uploadError}
                </p>
              )}

              {/* Uploaded items */}
              {filtered.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    رسانه‌های آپلود یا افزوده‌شده شما ({filtered.length})
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {filtered.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelect(item.url);
                          onClose();
                        }}
                        className="group text-right rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
                      >
                        <div className="aspect-[616/353] w-full overflow-hidden bg-light-surface-container dark:bg-dark-surface-container-highest flex items-center justify-center relative">
                          {item.type === 'image' ? (
                            <ResilientImage
                              src={item.url}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1 text-light-primary dark:text-dark-primary">
                              <Film className="w-8 h-8" />
                              <span className="font-label text-[10px]">
                                {item.source === 'host'
                                  ? 'هاست سایت'
                                  : item.source === 'upload'
                                    ? 'محلی مرورگر'
                                    : 'لینک ویدیو'}
                              </span>
                            </div>
                          )}
                          <span
                            className={`absolute top-2 right-2 px-1.5 py-0.5 rounded font-label text-[10px] inline-flex items-center gap-0.5 ${
                              item.source === 'host'
                                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                                : 'bg-dark-surface/80 text-dark-on-surface'
                            }`}
                          >
                            {item.source === 'host' ? (
                              <Server className="w-2.5 h-2.5" />
                            ) : item.source === 'upload' ? (
                              <HardDrive className="w-2.5 h-2.5" />
                            ) : (
                              <Link2 className="w-2.5 h-2.5" />
                            )}
                            {item.source === 'host'
                              ? 'هاست'
                              : item.source === 'upload'
                                ? 'محلی'
                                : 'خارجی'}
                          </span>
                          <span className="opacity-0 group-hover:opacity-100 absolute top-2 left-2 w-6 h-6 rounded-full bg-light-primary dark:bg-dark-primary text-white dark:text-dbg flex items-center justify-center transition-opacity">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="p-2">
                          <span className="block font-label text-[11px] truncate">{item.name}</span>
                          <span className="block font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {item.source === 'url' ? 'لینک خارجی' : formatBytes(item.sizeBytes)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Built-in official artwork library for images */}
              {acceptType === 'image' && (
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    گالری تصاویر رسمی آماده (PlayStation / Xbox / Steam)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {IMAGE_OPTIONS.map((opt) => (
                      <button
                        key={opt.url}
                        type="button"
                        onClick={() => {
                          onSelect(opt.url);
                          onClose();
                        }}
                        className="group text-right rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
                      >
                        <div className="aspect-[616/353] w-full overflow-hidden">
                          <ResilientImage
                            src={opt.url}
                            alt={opt.label}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <span className="block p-2 font-label text-[11px] truncate">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
