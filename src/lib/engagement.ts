export type BookmarkTargetType = 'article' | 'game' | 'trailer' | 'pick';

export interface SavedBookmark {
  key: string; // e.g. "game:game-elden-ring"
  type: BookmarkTargetType;
  id: string;
  savedAt: string;
}

export interface CommentEntry {
  id: string;
  targetType: 'article' | 'game' | 'pick';
  targetId: string;
  targetTitle: string;
  authorName: string;
  rating?: number; // 1..10
  text: string;
  createdAt: string;
  approved: boolean;
  adminReply?: string;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface WeeklyPollSettings {
  enabled: boolean;
  question: string;
  subtitle: string;
  options: PollOption[];
  userVotedOptionId?: string | null;
}

export interface CalendarRelease {
  id: string;
  title: string;
  monthLabel: string;
  dayLabel: string;
  platforms: string;
  genreLabel: string;
  statusLabel: string;
  note: string;
  image?: string;
}

export interface ReaderStats {
  articlesRead: number;
  gamesCompared: number;
  votesCast: number;
  commentsPosted: number;
  cardsDownloaded: number;
}

export interface EngagementSettings {
  autoApproveComments: boolean;
  soundEffectsEnabled: boolean;
}

export function bookmarkKey(type: BookmarkTargetType, id: string): string {
  return `${type}:${id}`;
}

export const DEFAULT_WEEKLY_POLL: WeeklyPollSettings = {
  enabled: true,
  question: 'بهترین بازی این فصل از نگاه شما کدام است؟',
  subtitle: 'در نظرسنجی هفتگی دنیای بازی شرکت کنید و نتیجه را زنده ببینید.',
  options: [
    { id: 'opt-1', label: 'الدن رینگ', votes: 142 },
    { id: 'opt-2', label: 'خدای جنگ رگناروک', votes: 118 },
    { id: 'opt-3', label: 'شبح سوشیما', votes: 96 },
    { id: 'opt-4', label: 'سایبرپانک ۲۰۷۷', votes: 84 },
  ],
  userVotedOptionId: null,
};

export const DEFAULT_CALENDAR_RELEASES: CalendarRelease[] = [
  {
    id: 'cal-1',
    title: 'دووم: عصر تاریکی',
    monthLabel: 'بهمن ۱۴۰۵',
    dayLabel: '۲۱ بهمن',
    platforms: 'پلی‌استیشن ۵ • ایکس‌باکس • استیم',
    genreLabel: 'اکشن پرسرعت',
    statusLabel: 'تأییدشده',
    note: 'بازگشت اکشن سنگین با سپر اره‌ای و نبردهای تاریک.',
  },
  {
    id: 'cal-2',
    title: 'شبح یوتی',
    monthLabel: 'اسفند ۱۴۰۵',
    dayLabel: '۱۰ اسفند',
    platforms: 'پلی‌استیشن ۵',
    genreLabel: 'اکشن سامورایی',
    statusLabel: 'مورد انتظار',
    note: 'ادامهٔ روح معنوی شبح سوشیما در شمال ژاپن.',
  },
  {
    id: 'cal-3',
    title: 'هالو نایت: سیلک‌سانگ',
    monthLabel: 'فروردین ۱۴۰۶',
    dayLabel: '۱۵ فروردین',
    platforms: 'استیم • پلی‌استیشن • ایکس‌باکس',
    genreLabel: 'مستقل ماجراجویی',
    statusLabel: 'به‌زودی',
    note: 'پادشاهی تازه با سرعت مبارزه بالاتر و طراحی دستی.',
  },
  {
    id: 'cal-4',
    title: 'مسابقه افق: بسته الحاقی صحرا',
    monthLabel: 'اردیبهشت ۱۴۰۶',
    dayLabel: '۵ اردیبهشت',
    platforms: 'ایکس‌باکس • استیم • پلی‌استیشن ۵',
    genreLabel: 'مسابقه‌ای',
    statusLabel: 'معرفی‌شده',
    note: 'مسیرهای بیابانی جدید با چرخهٔ آب‌وهوایی طوفان شن.',
  },
];

export const DEFAULT_COMMENTS: CommentEntry[] = [
  {
    id: 'cm-1',
    targetType: 'game',
    targetId: 'game-elden-ring',
    targetTitle: 'Elden Ring',
    authorName: 'آرش نادری',
    rating: 10,
    text: 'هنوز هیچ بازی جهان‌بازی به اندازه این اثر حس کشف واقعی و آزادی را بهم نداده است.',
    createdAt: '۷ دی ۱۴۰۵',
    approved: true,
    adminReply: 'ممنون از دیدگاهت آرش جان؛ واقعاً طراحی محیطی و حس کنجکاوی در این اثر کم‌نظیر است.',
  },
  {
    id: 'cm-2',
    targetType: 'article',
    targetId: 'art-1',
    targetTitle: 'انقلاب گرافیکی نسل نهم روی PS5 و Steam',
    authorName: 'مهسا کریمی',
    rating: 9,
    text: 'مقاله خیلی دقیق و خواندنی بود. مقایسه نورپردازی و نرخ فریم واقعاً کاربردی است.',
    createdAt: '۷ دی ۱۴۰۵',
    approved: true,
  },
];

export const DEFAULT_READER_STATS: ReaderStats = {
  articlesRead: 0,
  gamesCompared: 0,
  votesCast: 0,
  commentsPosted: 0,
  cardsDownloaded: 0,
};

export const DEFAULT_ENGAGEMENT_SETTINGS: EngagementSettings = {
  autoApproveComments: true,
  soundEffectsEnabled: true,
};

export interface ReaderBadge {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
  progressText: string;
}

export function computeReaderBadges(
  stats: ReaderStats,
  bookmarksCount: number,
  remindersCount: number,
): ReaderBadge[] {
  return [
    {
      id: 'b-reader',
      title: 'مطالعه‌گر پیگیر',
      desc: 'حداقل ۳ مقاله را باز کرده و مطالعه کنید.',
      unlocked: stats.articlesRead >= 3,
      progressText: `${Math.min(stats.articlesRead, 3).toLocaleString('fa-IR')} از ۳`,
    },
    {
      id: 'b-collector',
      title: 'گردآورندهٔ هوشمند',
      desc: 'حداقل ۲ مطلب یا بازی را ذخیره کنید.',
      unlocked: bookmarksCount >= 2,
      progressText: `${Math.min(bookmarksCount, 2).toLocaleString('fa-IR')} از ۲`,
    },
    {
      id: 'b-analyst',
      title: 'تحلیلگر مقایسه',
      desc: 'حداقل یک بار دو بازی را کنار هم مقایسه کنید.',
      unlocked: stats.gamesCompared >= 1,
      progressText: `${Math.min(stats.gamesCompared, 1).toLocaleString('fa-IR')} از ۱`,
    },
    {
      id: 'b-voice',
      title: 'صدای جامعه',
      desc: 'در نظرسنجی هفتگی رأی دهید یا نظر ثبت کنید.',
      unlocked: stats.votesCast + stats.commentsPosted >= 1,
      progressText: `${Math.min(stats.votesCast + stats.commentsPosted, 1).toLocaleString('fa-IR')} از ۱`,
    },
    {
      id: 'b-designer',
      title: 'سازندهٔ کارت امتیاز',
      desc: 'یک کارت امتیاز گرافیکی دانلود کنید.',
      unlocked: stats.cardsDownloaded >= 1,
      progressText: `${Math.min(stats.cardsDownloaded, 1).toLocaleString('fa-IR')} از ۱`,
    },
    {
      id: 'b-scout',
      title: 'رصدگر انتشارها',
      desc: 'برای یک بازی آینده یادآور تنظیم کنید.',
      unlocked: remindersCount >= 1,
      progressText: `${Math.min(remindersCount, 1).toLocaleString('fa-IR')} از ۱`,
    },
  ];
}
