import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Check,
  ChevronLeft,
  Compass,
  Gamepad2,
  Globe,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { IMAGES, type AppDataState, type ContactMessage } from '../data/initialData';
import { getGameUrl, navigateTo } from '../lib/routing';
import { playUiSound } from '../lib/sound';
import { ResilientImage } from './ResilientImage';
import { WeeklyPollSection } from './WeeklyPollSection';

function go(e: React.MouseEvent<HTMLAnchorElement>, path: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  navigateTo(path);
}

function SimpleBreadcrumb({ label }: { label: string }) {
  return (
    <nav aria-label="مسیر صفحه" className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-6">
      <a href="/" onClick={(e) => go(e, '/')} className="hover:text-light-primary dark:hover:text-dark-primary">
        خانه
      </a>
      <ChevronLeft className="w-3.5 h-3.5 opacity-60" />
      <span className="text-light-on-surface dark:text-dark-on-surface font-bold">{label}</span>
    </nav>
  );
}

/* ==================== WEEKLY POLL PAGE (/poll) ==================== */
export function PollPage({
  data,
  onVotePoll,
}: {
  data: AppDataState;
  onVotePoll: (optionId: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const topGames = [...data.games].sort((a, b) => b.score - a.score).slice(0, 3);
  const totalVotes = data.weeklyPoll.options.reduce((sum, o) => sum + o.votes, 0);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-10">
      <div>
        <SimpleBreadcrumb label="نظرسنجی هفتگی" />
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-6">
          <div className="flex flex-col gap-2 max-w-2xl">
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary inline-flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4" />
              <span>بخش تعاملی مخاطبان</span>
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg">
              نظرسنجی هفتگی KIARASH GAME
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              نظر شما مسیر ویژه‌نامه‌ها و مقایسه بعدی تحریریه را مشخص می‌کند. هر کاربر یک رأی فعال دارد و درصدها بلافاصله به‌روز می‌شوند.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="min-h-[42px] px-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-label text-label-sm inline-flex items-center gap-2 hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-light-primary dark:text-dark-primary" /> : <Send className="w-4 h-4" />}
            <span>{copied ? 'لینک کپی شد' : 'اشتراک‌گذاری نظرسنجی'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Poll Widget */}
      <div className="-mx-4 sm:-mx-gutter-lg">
        <WeeklyPollSection poll={data.weeklyPoll} onVote={onVotePoll} />
      </div>

      {/* Summary & Top Games Link */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        <div className="md:col-span-5 p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              آمار مشارکت
            </span>
            <span className="font-display text-display-lg tabular-nums">
              {totalVotes.toLocaleString('fa-IR')}
            </span>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              رأی ثبت‌شده در این دوره. می‌توانید پیش از تصمیم‌گیری، صفحه مقایسه بازی‌ها را بررسی کنید.
            </p>
          </div>
          <a
            href="/compare"
            onClick={(e) => go(e, '/compare')}
            className="w-fit inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
          >
            <span>ورود به مقایسه بازی‌ها</span>
            <ArrowLeft className="w-4 h-4" />
          </a>
        </div>

        <div className="md:col-span-7 p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-lg flex items-center gap-2">
              <Trophy className="w-5 h-5 text-light-primary dark:text-dark-primary" />
              <span>بالاترین امتیازهای فعلی تحریریه</span>
            </h2>
            <a
              href="/games"
              onClick={(e) => go(e, '/games')}
              className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
            >
              همه بازی‌ها
            </a>
          </div>
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {topGames.map((g) => (
              <a
                key={g.id}
                href={getGameUrl(g)}
                onClick={(e) => go(e, getGameUrl(g))}
                className="py-3 flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={g.image}
                    alt={g.title}
                    className="w-16 h-10 rounded-lg object-cover shrink-0 border border-light-outline-variant dark:border-dark-outline-variant"
                  />
                  <div className="min-w-0">
                    <span className="block font-title text-title-md truncate group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                      {g.title}
                    </span>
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
        </div>
      </section>
    </main>
  );
}

/* ==================== ABOUT PAGE (/about) ==================== */
export function AboutPage({ data }: { data: AppDataState }) {
  const pillars = [
    {
      icon: Gamepad2,
      title: 'پوشش جامع پلتفرم‌ها',
      text: 'اخبار، بررسی‌ها و راهنمای انتخاب بازی روی پلی‌استیشن ۵، ایکس‌باکس و استیم بدون جانبداری.',
    },
    {
      icon: ShieldCheck,
      title: 'نقد تحلیلی و مستقل',
      text: 'ارزیابی دقیق گیم‌پلی، طراحی هنری، عملکرد فنی و نقاط قوت و ضعف واقعی هر اثر.',
    },
    {
      icon: Compass,
      title: 'تجربه کاربری مدرن',
      text: 'ساختار چندصفحه‌ای سریع، استوری‌ساز همگانی، مقایسه کنار هم بازی‌ها و حالت مطالعه آرام.',
    },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-12">
      <div>
        <SimpleBreadcrumb label="درباره ما" />
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              هویت و رسالت برند
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-balance">
              درباره مجله تخصصی KIARASH GAME
            </h1>
            <p className="font-body text-body-lg leading-9 text-light-on-surface-variant dark:text-dark-on-surface-variant">
              KIARASH GAME یک مجله مدرن بازی‌های ویدیویی برای مخاطبان فارسی‌زبان است که با تمرکز بر کیفیت بصری، سرعت دسترسی و محتوای تحلیلی دقیق طراحی شده است. هدف ما فراهم کردن مرجعی منظم برای دنبال‌کردن جدیدترین بازی‌ها، نقد و بررسی‌های تخصصی، تریلرهای رسمی و مشارکت مستقیم جامعه گیمرهاست.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="/games"
                onClick={(e) => go(e, '/games')}
                className="min-h-[46px] px-6 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm inline-flex items-center gap-2"
              >
                <span>آرشیو بازی‌ها</span>
                <ArrowLeft className="w-4 h-4" />
              </a>
              <a
                href="/contact"
                onClick={(e) => go(e, '/contact')}
                className="min-h-[46px] px-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-label text-label-sm inline-flex items-center gap-2 hover:border-light-primary dark:hover:border-dark-primary transition-colors"
              >
                <span>تماس با تحریریه</span>
              </a>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
              <ResilientImage
                src={data.siteChrome?.heroBgImage || IMAGES.heroBg}
                alt="دنیای سینمایی KIARASH GAME"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Stats Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 border-y border-light-outline-variant dark:border-dark-outline-variant py-8">
        <div className="flex flex-col gap-1">
          <span className="font-display text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
            {data.games.length.toLocaleString('fa-IR')}+
          </span>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            بازی ثبت‌شده و بررسی‌شده
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="font-display text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
            {data.articles.filter((a) => a.status === 'published').length.toLocaleString('fa-IR')}+
          </span>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            مقاله و گزارش تحلیلی
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="font-display text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
            {data.trailers.length.toLocaleString('fa-IR')}+
          </span>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            تریلر و ویدیوی اختصاصی
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="font-display text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
            ۱۰
          </span>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            تم رنگی و ۸ فونت فارسی
          </span>
        </div>
      </section>

      {/* Editorial Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {pillars.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3"
            >
              <span className="w-11 h-11 rounded-xl bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </span>
              <h2 className="font-headline text-title-lg">{item.title}</h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {item.text}
              </p>
            </div>
          );
        })}
      </section>

      {/* Mascot Feature Banner */}
      <section className="p-6 sm:p-8 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <img
            src={IMAGES.mascot}
            alt="کاراکتر ربات KIARASH GAME"
            className="w-20 h-20 object-contain shrink-0"
          />
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-md">آشنایی با کاراکتر تعاملی سایت</h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              نورپردازی و حالت حرکت ربات اختصاصی KIARASH GAME را در صفحه کاراکتر تعاملی امتحان کنید.
            </p>
          </div>
        </div>
        <a
          href="/mascot"
          onClick={(e) => go(e, '/mascot')}
          className="shrink-0 min-h-[44px] px-5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm inline-flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          <span>ورود به بخش تعاملی</span>
        </a>
      </section>
    </main>
  );
}

/* ==================== CONTACT PAGE (/contact) ==================== */
export function ContactPage({
  data,
  onSubmitContact,
}: {
  data: AppDataState;
  onSubmitContact: (msg: Omit<ContactMessage, 'id' | 'createdAt'>) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    onSubmitContact({
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim() || 'پیام عمومی',
      message: message.trim(),
    });
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
    setSent(true);
    playUiSound('success');
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-gutter-lg py-10 flex flex-col gap-10">
      <div>
        <SimpleBreadcrumb label="تماس با ما" />
        <div className="max-w-2xl flex flex-col gap-2">
          <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
            ارتباط مستقیم با تحریریه
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg">
            تماس با KIARASH GAME
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            برای پیشنهاد بازی، ارسال بازخورد، گزارش خطا یا درخواست همکاری رسانه‌ای، پیام خود را از طریق فرم زیر ارسال کنید.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-5"
        >
          {sent && (
            <div
              role="status"
              className="p-4 rounded-xl bg-light-primary/12 dark:bg-dark-primary/15 border border-light-primary/40 dark:border-dark-primary/40 flex items-center gap-2.5 font-label text-label-sm text-light-primary dark:text-dark-primary"
            >
              <Check className="w-5 h-5 shrink-0" />
              <span>پیام شما با موفقیت ثبت شد. از همراهی شما سپاسگزاریم.</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm">نام و نام خانوادگی</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="نام شما"
                className="min-h-[44px] px-4 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm">ایمیل</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                dir="ltr"
                className="min-h-[44px] px-4 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-left focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm">موضوع پیام</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="مثلاً: پیشنهاد نقد یک بازی یا همکاری"
              className="min-h-[44px] px-4 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm">متن پیام</span>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="پیام خود را با جزئیات بنویسید..."
              className="p-4 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary resize-none"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              تعداد پیام‌های ثبت‌شده: {(data.contactMessages?.length || 0).toLocaleString('fa-IR')}
            </span>
            <button
              type="submit"
              className="min-h-[46px] px-7 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>ارسال پیام</span>
            </button>
          </div>
        </form>

        {/* Contact Info */}
        <aside className="lg:col-span-5 flex flex-col gap-4">
          <div className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-start gap-4">
            <span className="w-11 h-11 rounded-xl bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-headline text-title-md">ایمیل تحریریه</h2>
              <p dir="ltr" className="font-mono text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 text-left">
                kiarashpouyafard0@gmail.com
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-start gap-4">
            <span className="w-11 h-11 rounded-xl bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-headline text-title-md">پوشش موضوعی</h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                اخبار و بررسی تخصصی بازی‌های پلی‌استیشن ۵، ایکس‌باکس، استیم و آثار مستقل.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-start gap-4">
            <span className="w-11 h-11 rounded-xl bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-headline text-title-md">پاسخ‌گویی سریع</h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                تمام پیام‌ها، پیشنهادهای بازی و دیدگاه‌های ارسالی به‌صورت مستقیم توسط تیم KIARASH GAME بررسی می‌شوند.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
