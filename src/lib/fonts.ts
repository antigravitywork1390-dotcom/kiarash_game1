export interface PersianFontOption {
  id: string;
  label: string;
  styleTag: string;
  description: string;
  cssFamily: string;
  sampleHeading: string;
  sampleBody: string;
}

export const PERSIAN_FONTS: PersianFontOption[] = [
  {
    id: 'vazirmatn',
    label: 'وزیرمتن',
    styleTag: 'پیش‌فرض • خوانا',
    description: 'متوازن، مدرن و عالی برای مجلات تخصصی و متن‌های طولانی.',
    cssFamily: "'Vazirmatn', system-ui, sans-serif",
    sampleHeading: 'جهانِ بازی‌ها؛ فراتر از مرزهای واقعیت',
    sampleBody: 'جدیدترین اخبار، بررسی‌های تخصصی و تریلرهای سینمایی با خوانایی بسیار بالا روی موبایل و دسکتاپ.',
  },
  {
    id: 'ibm-plex-sans-arabic',
    label: 'پلکس مدرن',
    styleTag: 'حرفه‌ای • تمیز',
    description: 'دقیق، منظم و مناسب سایت‌های خبری و تحلیلی روز.',
    cssFamily: "'IBM Plex Sans Arabic', 'Vazirmatn', sans-serif",
    sampleHeading: 'جهانِ بازی‌ها؛ فراتر از مرزهای واقعیت',
    sampleBody: 'جدیدترین اخبار، بررسی‌های تخصصی و تریلرهای سینمایی با خوانایی بسیار بالا روی موبایل و دسکتاپ.',
  },
  {
    id: 'readex-pro',
    label: 'ریدکس هندسی',
    styleTag: 'گیمینگ • آینده‌نگر',
    description: 'خطوط هندسی و مدرن که حال‌وهوای تکنولوژیک و بازی‌محور می‌سازد.',
    cssFamily: "'Readex Pro', 'Vazirmatn', sans-serif",
    sampleHeading: 'جهانِ بازی‌ها؛ فراتر از مرزهای واقعیت',
    sampleBody: 'جدیدترین اخبار، بررسی‌های تخصصی و تریلرهای سینمایی با خوانایی بسیار بالا روی موبایل و دسکتاپ.',
  },
  {
    id: 'cairo',
    label: 'قاهره پرانرژی',
    styleTag: 'پویا • مدرن',
    description: 'کمی کشیده و چشم‌گیر؛ مناسب تیترهای جسورانه و کارت‌های بازی.',
    cssFamily: "'Cairo', 'Vazirmatn', sans-serif",
    sampleHeading: 'جهانِ بازی‌ها؛ فراتر از مرزهای واقعیت',
    sampleBody: 'جدیدترین اخبار، بررسی‌های تخصصی و تریلرهای سینمایی با خوانایی بسیار بالا روی موبایل و دسکتاپ.',
  },
  {
    id: 'noto-sans-arabic',
    label: 'نوتو ساده',
    styleTag: 'رسمی • شفاف',
    description: 'طراحی بسیار تمیز و بدون حاشیه با هماهنگی کامل در تمام اندازه‌ها.',
    cssFamily: "'Noto Sans Arabic', 'Vazirmatn', sans-serif",
    sampleHeading: 'جهانِ بازی‌ها؛ فراتر از مرزهای واقعیت',
    sampleBody: 'جدیدترین اخبار، بررسی‌های تخصصی و تریلرهای سینمایی با خوانایی بسیار بالا روی موبایل و دسکتاپ.',
  },
  {
    id: 'noto-naskh-arabic',
    label: 'نوتو نسخ',
    styleTag: 'کلاسیک • مجله‌ای',
    description: 'حس نشریه چاپی و ادبیات فارسی برای نقدهای عمیق و بلند.',
    cssFamily: "'Noto Naskh Arabic', 'Vazirmatn', serif",
    sampleHeading: 'جهانِ بازی‌ها؛ فراتر از مرزهای واقعیت',
    sampleBody: 'جدیدترین اخبار، بررسی‌های تخصصی و تریلرهای سینمایی با خوانایی بسیار بالا روی موبایل و دسکتاپ.',
  },
  {
    id: 'markazi-text',
    label: 'مرکزی مطبوعاتی',
    styleTag: 'اصیل • تحریریه',
    description: 'ظریف، فاخر و مناسب مجلات فرهنگی و بررسی‌های تخصصی.',
    cssFamily: "'Markazi Text', 'Vazirmatn', serif",
    sampleHeading: 'جهانِ بازی‌ها؛ فراتر از مرزهای واقعیت',
    sampleBody: 'جدیدترین اخبار، بررسی‌های تخصصی و تریلرهای سینمایی با خوانایی بسیار بالا روی موبایل و دسکتاپ.',
  },
  {
    id: 'lalezar',
    label: 'لاله‌زار نمایشی',
    styleTag: 'ضخیم • پرقدرت',
    description: 'فونت بسیار جسورانه و پرانرژی برای ظاهر کاملاً متفاوت و متمایز.',
    cssFamily: "'Lalezar', 'Vazirmatn', sans-serif",
    sampleHeading: 'جهانِ بازی‌ها؛ فراتر از مرزهای واقعیت',
    sampleBody: 'جدیدترین اخبار، بررسی‌های تخصصی و تریلرهای سینمایی با حال‌وهوای ویژه و متمایز.',
  },
];

export function resolvePersianFont(savedValue?: string): PersianFontOption {
  const raw = (savedValue || '').trim().toLowerCase();
  if (!raw) return PERSIAN_FONTS[0];

  const byIdOrLabel = PERSIAN_FONTS.find(
    (f) =>
      raw === f.id ||
      raw === f.label.toLowerCase() ||
      raw.includes(f.id) ||
      raw.includes(f.label.toLowerCase()),
  );
  if (byIdOrLabel) return byIdOrLabel;

  if (raw.includes('vazir') || raw.includes('وزیر')) return PERSIAN_FONTS[0];
  if (raw.includes('plex') || raw.includes('پلکس')) return PERSIAN_FONTS[1];
  if (raw.includes('readex') || raw.includes('ریدکس')) return PERSIAN_FONTS[2];
  if (raw.includes('cairo') || raw.includes('قاهره')) return PERSIAN_FONTS[3];
  if (raw.includes('naskh') || raw.includes('نسخ')) return PERSIAN_FONTS[5];
  if (raw.includes('noto') || raw.includes('نوتو')) return PERSIAN_FONTS[4];
  if (raw.includes('markazi') || raw.includes('مرکزی')) return PERSIAN_FONTS[6];
  if (raw.includes('lalezar') || raw.includes('لاله')) return PERSIAN_FONTS[7];

  return PERSIAN_FONTS[0];
}

export function applyPersianFontToDocument(savedValue?: string): PersianFontOption {
  const font = resolvePersianFont(savedValue);
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--gw-font-active', font.cssFamily);
    document.documentElement.dataset.gwFont = font.id;
  }
  return font;
}
