import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { SlidersHorizontal, Save } from 'lucide-react';
import type { SiteChromeSettings } from '../data/initialData';

interface SiteCustomizerTabProps {
  siteChrome: SiteChromeSettings;
  onSave: (next: SiteChromeSettings) => void;
  onNotify: (msg: string) => void;
}

export function SiteCustomizerTab({ siteChrome, onSave, onNotify }: SiteCustomizerTabProps) {
  const [draft, setDraft] = useState<SiteChromeSettings>(siteChrome);
  const [marqueeText, setMarqueeText] = useState(siteChrome.marqueeItems.join('\n'));

  useEffect(() => {
    setDraft(siteChrome);
    setMarqueeText(siteChrome.marqueeItems.join('\n'));
  }, [siteChrome]);

  const handleSubmit = () => {
    const items = marqueeText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    onSave({
      ...draft,
      marqueeItems: items.length > 0 ? items : siteChrome.marqueeItems,
    });
    onNotify('تمامی متن‌ها، تیترها و تنظیمات ظاهری سایت ذخیره و منتشر شد.');
  };

  const inputCls =
    'px-gutter-md py-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary';

  return (
    <motion.section
      key="tab-customize"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-gutter-lg"
    >
      <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-title-lg flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-light-primary dark:text-dark-primary" />
            <span>سفارشی‌ساز کامل سایت (مشابه وردپرس)</span>
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            نام برند، دکمه‌های صفحه اول، نوار اخبار متحرک، تیتر تمام بخش‌ها و فوتر را به‌صورت زنده تغییر دهید.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSubmit}
          className="btn-sheen inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>ذخیره تغییرات کل سایت</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        {/* Brand & Hero */}
        <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3.5">
          <h3 className="font-headline text-title-md text-light-primary dark:text-dark-primary">
            برند، هدر و دکمه‌های صفحه اول
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>نام سایت (فارسی)</span>
              <input
                type="text"
                value={draft.brandName}
                onChange={(e) => setDraft((d) => ({ ...d, brandName: e.target.value }))}
                className={inputCls}
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>زیرنام برند (انگلیسی)</span>
              <input
                type="text"
                dir="ltr"
                value={draft.brandSubtitle}
                onChange={(e) => setDraft((d) => ({ ...d, brandSubtitle: e.target.value }))}
                className={`${inputCls} font-mono text-left`}
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>برچسب هیرو (حالت شب)</span>
              <input
                type="text"
                value={draft.issueBadgeDark}
                onChange={(e) => setDraft((d) => ({ ...d, issueBadgeDark: e.target.value }))}
                className={inputCls}
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>برچسب هیرو (حالت روز)</span>
              <input
                type="text"
                value={draft.issueBadgeLight}
                onChange={(e) => setDraft((d) => ({ ...d, issueBadgeLight: e.target.value }))}
                className={inputCls}
              />
            </label>
          </div>
          <label className="flex flex-col gap-1 font-label text-label-sm">
            <span>کد شماره مجله (Issue Code)</span>
            <input
              type="text"
              dir="ltr"
              value={draft.issueCode}
              onChange={(e) => setDraft((d) => ({ ...d, issueCode: e.target.value }))}
              className={`${inputCls} font-mono text-left`}
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>متن دکمه اصلی هیرو</span>
              <input
                type="text"
                value={draft.heroPrimaryCta}
                onChange={(e) => setDraft((d) => ({ ...d, heroPrimaryCta: e.target.value }))}
                className={inputCls}
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>متن دکمه تریلر هیرو</span>
              <input
                type="text"
                value={draft.heroSecondaryCta}
                onChange={(e) => setDraft((d) => ({ ...d, heroSecondaryCta: e.target.value }))}
                className={inputCls}
              />
            </label>
          </div>
        </div>

        {/* All 7 Section Headings */}
        <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3.5">
          <h3 className="font-headline text-title-md text-light-primary dark:text-dark-primary">
            تیتر تمامی بخش‌های صفحه اصلی
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                ['newsHeading', 'بخش اخبار'],
                ['featuredHeading', 'بازی‌های برگزیده'],
                ['explorerHeading', 'کاوشگر بازی'],
                ['reviewsHeading', 'نقد و بررسی'],
                ['trailersHeading', 'گالری تریلرها'],
                ['mascotHeading', 'کاراکتر سه‌بعدی'],
                ['editorsHeading', 'انتخاب سردبیر'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex flex-col gap-1 font-label text-label-sm">
                <span>{label}</span>
                <input
                  type="text"
                  value={draft[key]}
                  onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                  className={inputCls}
                />
              </label>
            ))}
          </div>
        </div>

        {/* Marquee Ticker */}
        <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
          <h3 className="font-headline text-title-md text-light-primary dark:text-dark-primary">
            نوار اخبار متحرک (Marquee)
          </h3>
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            هر خط یک عبارت نمایش‌داده‌شده در نوار متحرک زیر بخش هیرو است.
          </p>
          <textarea
            rows={7}
            value={marqueeText}
            onChange={(e) => setMarqueeText(e.target.value)}
            className={`${inputCls} leading-7`}
          />
        </div>

        {/* Footer & Newsletter */}
        <div className="p-gutter-lg rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3.5">
          <h3 className="font-headline text-title-md text-light-primary dark:text-dark-primary">
            فوتر، خبرنامه و کپی‌رایت
          </h3>
          <label className="flex flex-col gap-1 font-label text-label-sm">
            <span>توضیحات معرفی مجله در فوتر</span>
            <textarea
              rows={2}
              value={draft.footerDescription}
              onChange={(e) => setDraft((d) => ({ ...d, footerDescription: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 font-label text-label-sm">
            <span>عنوان باکس خبرنامه</span>
            <input
              type="text"
              value={draft.newsletterTitle}
              onChange={(e) => setDraft((d) => ({ ...d, newsletterTitle: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 font-label text-label-sm">
            <span>متن دعوت به عضویت خبرنامه</span>
            <textarea
              rows={2}
              value={draft.newsletterDescription}
              onChange={(e) => setDraft((d) => ({ ...d, newsletterDescription: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 font-label text-label-sm">
            <span>متن کپی‌رایت پایین سایت</span>
            <input
              type="text"
              value={draft.copyrightText}
              onChange={(e) => setDraft((d) => ({ ...d, copyrightText: e.target.value }))}
              className={inputCls}
            />
          </label>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSubmit}
          className="btn-sheen inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer shadow-md"
        >
          <Save className="w-4 h-4" />
          <span>ذخیره و اعمال در کل سایت</span>
        </button>
      </div>
    </motion.section>
  );
}
