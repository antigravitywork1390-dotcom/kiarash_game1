import gamingMascotImg from '../assets/images/gaming_mascot_transparent.png';
import heroCitadelImg from '../assets/images/hero_gaming_citadel_1798567035177.jpg';
import cardSamuraiImg from '../assets/images/card_samurai_storm_1798567034727.jpg';
import cardDarkKnightImg from '../assets/images/card_dark_knight_ruins_1798567035552.jpg';
import cardHypercarImg from '../assets/images/card_hypercar_desert_1798567035568.jpg';
import cardOrbitalImg from '../assets/images/card_orbital_explorer_1798567035969.jpg';
import cardMythicImg from '../assets/images/card_mythic_underground_1798567036421.jpg';
import {
  DEFAULT_CALENDAR_RELEASES,
  DEFAULT_COMMENTS,
  DEFAULT_ENGAGEMENT_SETTINGS,
  DEFAULT_READER_STATS,
  DEFAULT_WEEKLY_POLL,
  type CalendarRelease,
  type CommentEntry,
  type EngagementSettings,
  type ReaderStats,
  type SavedBookmark,
  type WeeklyPollSettings,
} from '../lib/engagement';

const steamHero = (appId: number) =>
  `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/library_hero.jpg`;
const steamCapsule = (appId: number) =>
  `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/capsule_616x353.jpg`;
const steamHeader = (appId: number) =>
  `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`;

export const IMAGES = {
  // Permanent locally bundled 3D interactive mascot + 6 ultra-detailed graphic artworks
  mascot: gamingMascotImg,
  heroBg: heroCitadelImg,
  newsFeatured1: cardSamuraiImg,
  newsArticle2: cardHypercarImg,
  gameCover1: cardDarkKnightImg,
  gameCover2: cardSamuraiImg,
  gameCover3: heroCitadelImg,
  starfield: cardOrbitalImg,
  hollowKnight: cardMythicImg,
  hades2: cardMythicImg,
  tlou1: cardDarkKnightImg,
  rdr2: cardHypercarImg,
  baldursGate3: cardDarkKnightImg,
  blackMythWukong: cardSamuraiImg,
  spiderMan2: steamHeader(2651280),
  upcomingShowcase: cardOrbitalImg,
  upcomingCapsule: cardOrbitalImg,
  reviewArtwork: cardSamuraiImg,
  reviewCapsule: cardSamuraiImg,
  // Extra official Steam CDN options
  steamEldenRing: steamCapsule(1245620),
  steamCyberpunk: steamHero(1091500),
  steamGow: steamCapsule(2322010),
  steamTsushima: steamCapsule(2215430),
  steamForza: steamCapsule(1551360),
  steamStarfield: steamCapsule(1716740),
  steamHollow: steamCapsule(367520),
  steamHades2: steamCapsule(1145350),
  steamTlou1: steamCapsule(1888930),
  steamRdr2: steamCapsule(1174180),
  steamBg3: steamCapsule(1086940),
  steamWukong: steamCapsule(2358720),
  steamDoom: steamCapsule(3017860),
  steamMetro: steamCapsule(412020),
} as const;

export const IMAGE_OPTIONS = [
  { label: 'ارگ معلق گرافیکی (اختصاصی، پرجزئیات)', url: heroCitadelImg },
  { label: 'سامورایی طوفان سرخ (اختصاصی، پرجزئیات)', url: cardSamuraiImg },
  { label: 'شوالیه خورشیدگرفتگی (اختصاصی، پرجزئیات)', url: cardDarkKnightImg },
  { label: 'ابرماشین دره طلایی (اختصاصی، پرجزئیات)', url: cardHypercarImg },
  { label: 'کاوشگر مداری و سیاره حلقه‌دار (اختصاصی)', url: cardOrbitalImg },
  { label: 'قلمرو اساطیری زیرزمینی (اختصاصی، پرجزئیات)', url: cardMythicImg },
  { label: 'الدن رینگ (رسمی)', url: steamCapsule(1245620) },
  { label: 'خدای جنگ رگناروک (رسمی)', url: steamCapsule(2322010) },
  { label: 'سایبرپانک ۲۰۷۷ (رسمی)', url: steamCapsule(1091500) },
  { label: 'شبح سوشیما (رسمی)', url: steamCapsule(2215430) },
  { label: 'فورزا هورایزن ۵ (رسمی)', url: steamCapsule(1551360) },
  { label: 'استارفیلد (رسمی)', url: steamCapsule(1716740) },
  { label: 'هالو نایت (رسمی)', url: steamCapsule(367520) },
  { label: 'هیدیس ۲ (رسمی)', url: steamCapsule(1145350) },
  { label: 'آخرین ما بخش اول (رسمی)', url: steamCapsule(1888930) },
  { label: 'رد دد ریدمپشن ۲ (رسمی)', url: steamCapsule(1174180) },
  { label: 'بالدورز گیت ۳ (رسمی)', url: steamCapsule(1086940) },
  { label: 'افسانه سیاه: ووکونگ (رسمی)', url: steamCapsule(2358720) },
  { label: 'دووم: عصر تاریکی (رسمی)', url: steamCapsule(3017860) },
  { label: 'مترو اکسدس (رسمی)', url: steamCapsule(412020) },
];

export type ContentStatus = 'published' | 'draft';
export type ContentCategory =
  | 'گزارش ویژه'
  | 'پیش‌نمایش'
  | 'صنعت گیم'
  | 'نقد و بررسی'
  | 'بازی‌های آینده'
  | 'مقاله تحلیلی';
export type GameGenreKey = 'rpg' | 'scifi' | 'racing' | 'indie';
export type DefaultThemePreference = 'os' | 'dark' | 'light';
export type AuraTone = 'primary' | 'tertiary';

export interface Article {
  id: string;
  slug?: string;
  title: string;
  shortTitle?: string;
  summary: string;
  content: string;
  category: ContentCategory;
  date: string;
  isoDate: string;
  readTime: string;
  author: string;
  image: string;
  videoUrl?: string;
  videoCaption?: string;
  status: ContentStatus;
  featuredLead?: boolean;
  tone?: 'default' | 'secondary' | 'tertiary';
}

export interface GameItem {
  id: string;
  slug?: string;
  title: string;
  englishTitle: string;
  shortTitle: string;
  genre: GameGenreKey;
  genreLabel: string;
  platforms: string[];
  platformText: string;
  score: number;
  releaseOrder: number;
  summary: string;
  fullReview: string;
  developer: string;
  releaseDate: string;
  image: string;
  featured?: boolean;
}

export interface TrailerItem {
  id: string;
  slug?: string;
  title: string;
  duration: string;
  durationSeconds: number;
  tag: string;
  summary: string;
  image: string;
  videoUrl?: string;
  chapters: { time: string; label: string }[];
}

export interface ReviewSpotlight {
  id: string;
  title: string;
  verdict: string;
  critic: string;
  score: number;
  summary: string;
  fullText: string;
  pros: string[];
  cons: string[];
  image: string;
}

export interface EditorialPick {
  id: string;
  slug?: string;
  category: string;
  title: string;
  summary: string;
  content: string;
  author: string;
  readTime: string;
  image: string;
}

export interface MascotHeroSettings {
  floatingIdle: boolean;
  mouseParallax: boolean;
  themeLighting: boolean;
  auraTone: AuraTone;
  heroHeadline: string;
  heroDescription: string;
  breakingNews: string;
}

export interface ThemeSeoSettings {
  defaultTheme: DefaultThemePreference;
  fontFamily: string;
  seoTitle: string;
  seoDescription: string;
}

export interface AdminAuthSettings {
  username: string;
  passwordHash: string;
  isDefaultPassword: boolean;
  updatedAt?: string;
}

export interface UpcomingShowcase {
  title: string;
  badge: string;
  platforms: string;
  releaseDate: string;
  targetDateIso?: string;
  image: string;
}

export interface MediaItem {
  id: string;
  name: string;
  type: 'image' | 'video';
  source: 'host' | 'upload' | 'url';
  url: string;
  mimeType?: string;
  sizeBytes?: number;
  createdAt: string;
}

export interface SiteLinkItem {
  id: string;
  label: string;
  href: string;
}

export interface SiteChromeSettings {
  brandName: string;
  brandSubtitle: string;
  issueBadgeDark: string;
  issueBadgeLight: string;
  issueCode: string;
  heroPrimaryCta: string;
  heroPrimaryHref: string;
  heroSecondaryCta: string;
  heroSecondaryHref: string;
  navLinks: SiteLinkItem[];
  footerLinks: SiteLinkItem[];
  quickLinks: SiteLinkItem[];
  marqueeItems: string[];
  newsHeading: string;
  featuredHeading: string;
  explorerHeading: string;
  reviewsHeading: string;
  trailersHeading: string;
  mascotHeading: string;
  editorsHeading: string;
  footerDescription: string;
  newsletterTitle: string;
  newsletterDescription: string;
  copyrightText: string;
  heroBgImage?: string;
}

export type StoryAccent = 'cyan' | 'blue' | 'violet' | 'amber' | 'rose' | 'emerald';

export interface StoryItem {
  id: string;
  title: string;
  caption: string;
  author: string;
  image: string;
  linkHref?: string;
  linkLabel?: string;
  accent: StoryAccent;
  createdAt: string;
  likes: number;
  isUserCreated?: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface AppDataState {
  articles: Article[];
  games: GameItem[];
  trailers: TrailerItem[];
  reviewSpotlight: ReviewSpotlight;
  upcomingShowcase: UpcomingShowcase;
  editorialPicks: EditorialPick[];
  mascotHero: MascotHeroSettings;
  themeSeo: ThemeSeoSettings;
  siteChrome: SiteChromeSettings;
  mediaItems: MediaItem[];
  adminAuth: AdminAuthSettings;
  subscribers: string[];
  bookmarks: SavedBookmark[];
  reminders: string[];
  comments: CommentEntry[];
  weeklyPoll: WeeklyPollSettings;
  releaseCalendar: CalendarRelease[];
  readerStats: ReaderStats;
  engagementSettings: EngagementSettings;
  stories: StoryItem[];
  contactMessages: ContactMessage[];
}

export const INITIAL_APP_STATE: AppDataState = {
  articles: [
    {
      id: 'art-1',
      title: 'انقلاب گرافیکی نسل نهم؛ از Ghost of Tsushima تا Cyberpunk 2077 روی PS5 و Steam',
      shortTitle: 'انقلاب گرافیکی نسل نهم روی PS5 و Steam',
      summary:
        'بررسی تخصصی نورپردازی پویا، رهگیری پرتو و کیفیت اجرای دو شاهکار جهان‌باز روی پلی‌استیشن ۵، ایکس‌باکس و استیم.',
      content:
        'در سال‌های اخیر، عرضه نسخه Director\'s Cut بازی Ghost of Tsushima روی استیم و به‌روزرسانی‌های بزرگ Cyberpunk 2077 برای کنسول‌های نسل نهم، نشان داد که نورپردازی حجمی و طراحی هنری دقیق چگونه می‌توانند استاندارد بصری جهان‌های باز را جابه‌جا کنند.\n\nدر Ghost of Tsushima هدایت بازیکن به جای نشانگرهای شلوغ رابط کاربری، با وزش باد و نورپردازی محیطی انجام می‌شود. در سوی دیگر، Cyberpunk 2077 در حالت Ray Tracing Overdrive روی استیم، بازتاب نورهای نئون روی خیابان‌های خیس Night City را به سطحی سینمایی می‌رساند.\n\nمقایسه اجرای این آثار روی PlayStation 5، Xbox Series X و Steam نشان می‌دهد که فناوری‌های بازسازی تصویر هوشمند و نرخ ۶۰ فریم ثابت، اکنون مهم‌ترین اولویت گیمرها در انتخاب پلتفرم هستند.',
      category: 'گزارش ویژه',
      date: '۷ دی ۱۴۰۵',
      isoDate: '1405/10/07',
      readTime: '۶ دقیقه',
      author: 'سارا رادمنش',
      image: IMAGES.newsFeatured1,
      status: 'published',
      featuredLead: true,
      tone: 'default',
    },
    {
      id: 'art-2',
      title: 'Forza Horizon 5؛ استاندارد طلایی ریسینگ روی Xbox، Steam و PS5',
      summary:
        'چرا جاده‌های مکزیک، فیزیک رانندگی و لیست صدها خودروی لایسنس‌شده هنوز Forza Horizon 5 را بی‌رقیب نگه داشته‌اند؟',
      content:
        'Forza Horizon 5 ساخته Playground Games، یکی از چشم‌نوازترین و خوش‌ساخت‌ترین بازی‌های مسابقه‌ای تاریخ است که تجربه آن روی Xbox Series X، استیم و پلی‌استیشن ۵ همچنان میلیون‌ها بازیکن فعال دارد.\n\nتنوع آب‌وهوایی از طوفان‌های شن بیابانی تا جاده‌های جنگلی مرطوب، در کنار صدای موتور واقعی و شخصی‌سازی دقیق سیستم تعلیق، باعث شده چه طرفداران آرکید و چه علاقه‌مندان شبیه‌سازی از آن لذت ببرند.',
      category: 'پیش‌نمایش',
      date: '۵ دی ۱۴۰۵',
      isoDate: '1405/10/05',
      readTime: '۴ دقیقه',
      author: 'کیان فرهادی',
      image: IMAGES.newsArticle2,
      status: 'published',
      tone: 'secondary',
    },
    {
      id: 'art-3',
      title: 'درخشش بازی‌های مستقل در استیم؛ از Hollow Knight تا Hades II',
      summary:
        'نگاهی به آثاری که با تیم‌های کوچک اما طراحی هنری و گیم‌پلی درخشان، دل گیمرهای Steam، PS5 و Xbox را تسخیر کردند.',
      content:
        'فروشگاه استیم همواره خانه بهترین بازی‌های مستقل جهان بوده است. Hollow Knight با اتمسفر تاریک و نقشه هزارتویی‌اش، استاندارد جدیدی در ژانر مترویدوانیا ایجاد کرد و حالا Hades II با همان ریتم تند و روایت جذاب اساطیری، رکوردهای استقبال را جابه‌جا می‌کند.\n\nاین موفقیت‌ها بار دیگر ثابت کرد که خلاقیت، کنترل پاسخ‌گو و احترام به مخاطب می‌تواند با بزرگ‌ترین تولیدات پرهزینه رقابت کند.',
      category: 'صنعت گیم',
      date: '۳ دی ۱۴۰۵',
      isoDate: '1405/10/03',
      readTime: '۵ دقیقه',
      author: 'نیلوفر افشار',
      image: IMAGES.hades2,
      status: 'published',
      tone: 'tertiary',
    },
    {
      id: 'art-4',
      title: 'بررسی دوباره Metro Exodus روی PS5، Xbox Series X و Steam',
      summary:
        'تحلیل نسخه بهینه‌شده نسل نهم، نورپردازی سراسری با رهگیری پرتو و اتمسفر فراموش‌نشدنی سفر با قطار آرورا.',
      content:
        'Metro Exodus یکی از معدود شوترهای داستان‌محوری است که تنش بقا و سکوت سنگین را تا این حد استادانه ترکیب می‌کند. نسخه Enhanced Edition روی استیم و کنسول‌های نسل نهم با نورپردازی کاملاً پویا و صدای سه‌بعدی، حس واقعی حضور در سرزمین‌های یخ‌زده را منتقل می‌کند.',
      category: 'نقد و بررسی',
      date: '۶ دی ۱۴۰۵',
      isoDate: '1405/10/06',
      readTime: '۸ دقیقه',
      author: 'آرمان سهرابی',
      image: IMAGES.reviewCapsule,
      status: 'published',
      tone: 'default',
    },
    {
      id: 'art-5',
      title: 'DOOM: The Dark Ages — پیش‌نمایش اختصاصی نسخه PS5، Xbox و Steam',
      summary:
        'نگاهی نزدیک به سلاح‌های سنگین قرون‌وسطایی، سپر اره‌ای و نبردهای پرسرعت در پیش‌درآمد حماسی DOOM.',
      content:
        'id Software با DOOM: The Dark Ages حال‌وهوایی سنگین‌تر و تاریک‌تر به این مجموعه افسانه‌ای بخشیده است. ترکیب سپر اره‌ای برای دفع پرتابه‌ها و ضربات کوبنده نزدیک در کنار موسیقی متال حماسی، نوید یکی از هیجان‌انگیزترین اکشن‌های نسل نهم را می‌دهد.',
      category: 'بازی‌های آینده',
      date: '۵ دی ۱۴۰۵',
      isoDate: '1405/10/05',
      readTime: '۶ دقیقه',
      author: 'پویا شریفی',
      image: IMAGES.upcomingCapsule,
      status: 'draft',
      tone: 'secondary',
    },
  ],
  games: [
    {
      id: 'game-elden-ring',
      title: 'Elden Ring',
      englishTitle: 'Elden Ring',
      shortTitle: 'Elden Ring',
      genre: 'rpg',
      genreLabel: 'اکشن نقش‌آفرینی',
      platforms: ['PS5', 'Xbox', 'Steam'],
      platformText: 'پلی‌استیشن ۵ • ایکس‌باکس • استیم',
      score: 9.6,
      releaseOrder: 7,
      summary: 'شاهکار جهان‌باز FromSoftware با باس‌فایت‌های فراموش‌نشدنی و آزادی مطلق در اکتشاف سرزمین Lands Between.',
      fullReview:
        'Elden Ring نقطه اوج طراحی بازی‌های سولزلایک است. تلفیق ساختار پیچیده سیاه‌چال‌ها با یک نقشه جهان‌باز پررازورمز و هنری کم‌نظیر، باعث می‌شود هر ساعت از بازی یک کشف تازه باشد. اجرا روی PS5، Xbox Series X و Steam بسیار روان و پرجزئیات است.',
      developer: 'FromSoftware',
      releaseDate: '۱۴۰۰ (۲۰۲۲)',
      image: IMAGES.gameCover1,
      featured: true,
    },
    {
      id: 'game-gow-ragnarok',
      title: 'God of War Ragnarök',
      englishTitle: 'God of War Ragnarok',
      shortTitle: 'God of War Ragnarök',
      genre: 'rpg',
      genreLabel: 'اکشن ماجراجویی',
      platforms: ['PS5', 'Steam'],
      platformText: 'پلی‌استیشن ۵ • استیم',
      score: 9.4,
      releaseOrder: 8,
      summary: 'ادامه حماسه کریتوس و آترئوس در نه قلمرو نورس با مبارزات سنگین، کارگردانی تک‌شات و روایتی عمیق.',
      fullReview:
        'God of War Ragnarök یکی از قوی‌ترین پرچم‌داران PlayStation است که حالا روی Steam نیز با پشتیبانی از نمایشگرهای فوق‌عریض و نرخ فریم نامحدود در دسترس قرار گرفته است. عمق رابطه پدر و پسر، صداپیشگی درخشان و طراحی باس‌ها این اثر را در رده ماندگارترین آثار تاریخ قرار می‌دهد.',
      developer: 'Santa Monica Studio',
      releaseDate: '۱۴۰۳ (نسخه Steam)',
      image: IMAGES.gameCover2,
      featured: true,
    },
    {
      id: 'game-cyberpunk-2077',
      title: 'Cyberpunk 2077',
      englishTitle: 'Cyberpunk 2077',
      shortTitle: 'Cyberpunk 2077',
      genre: 'scifi',
      genreLabel: 'علمی‌تخیلی نقش‌آفرینی',
      platforms: ['PS5', 'Xbox', 'Steam'],
      platformText: 'پلی‌استیشن ۵ • ایکس‌باکس • استیم',
      score: 9.2,
      releaseOrder: 6,
      summary: 'بازگشت شکوهمند در شهر نئونی Night City با گیم‌پلی بازطراحی‌شده، داستان نفس‌گیر و گرافیک نسل نهمی.',
      fullReview:
        'پس از آپدیت بزرگ ۲.۰ و بسته الحاقی Phantom Liberty، بازی Cyberpunk 2077 به یکی از بهترین تجربه‌های علمی‌تخیلی نسل نهم تبدیل شده است. درخت مهارت جدید، نبردهای وسایل نقلیه و داستان‌پردازی سینمایی آن روی Steam، PS5 و Xbox ارزش تجربه بالایی دارد.',
      developer: 'CD PROJEKT RED',
      releaseDate: 'آپدیت ۲.۰',
      image: IMAGES.gameCover3,
      featured: true,
    },
    {
      id: 'game-forza-horizon-5',
      title: 'Forza Horizon 5',
      englishTitle: 'Forza Horizon 5',
      shortTitle: 'Forza Horizon 5',
      genre: 'racing',
      genreLabel: 'مسابقه‌ای',
      platforms: ['Xbox', 'Steam', 'PS5'],
      platformText: 'ایکس‌باکس • استیم • پلی‌استیشن ۵',
      score: 9.2,
      releaseOrder: 5,
      summary: 'رانندگی آزاد در طبیعت خیره‌کننده مکزیک با صدها خودروی واقعی و رویدادهای آنلاین بی‌پایان.',
      fullReview:
        'Forza Horizon 5 یکی از پرمحتواترین و زیباترین بازی‌های ریسینگ جهان‌باز است. حس فرمان‌پذیری بی‌نقص، فیزیک پویا و گرافیک فوق‌العاده باعث شده تجربه آن در Xbox Game Pass، Steam و PlayStation 5 برای هر علاقه‌مند به سرعت ضروری باشد.',
      developer: 'Playground Games',
      releaseDate: '۱۴۰۰ (آپدیت PS5)',
      image: IMAGES.newsArticle2,
      featured: false,
    },
    {
      id: 'game-starfield',
      title: 'Starfield',
      englishTitle: 'Starfield',
      shortTitle: 'Starfield',
      genre: 'scifi',
      genreLabel: 'علمی‌تخیلی',
      platforms: ['Xbox', 'Steam'],
      platformText: 'ایکس‌باکس • استیم',
      score: 8.6,
      releaseOrder: 4,
      summary: 'کاوش فضایی عظیم Bethesda با قابلیت ساخت سفینه شخصی و سفر میان صدها منظومه ناشناخته.',
      fullReview:
        'Starfield به شما اجازه می‌دهد سفینه رویایی خود را طراحی کنید، خدمه جذب کنید و در میان داستان جناح‌های مختلف کهکشان قدم بردارید. این عنوان از پرچم‌داران اکوسیستم Xbox و همچنین بسیار محبوب میان مادهای جامعه Steam است.',
      developer: 'Bethesda Game Studios',
      releaseDate: '۱۴۰۲ (۲۰۲۳)',
      image: IMAGES.starfield,
      featured: false,
    },
    {
      id: 'game-ghost-of-tsushima',
      title: "Ghost of Tsushima Director's Cut",
      englishTitle: 'Ghost of Tsushima Directors Cut',
      shortTitle: 'Ghost of Tsushima',
      genre: 'rpg',
      genreLabel: 'اکشن سامورایی',
      platforms: ['PS5', 'Steam'],
      platformText: 'پلی‌استیشن ۵ • استیم',
      score: 9.3,
      releaseOrder: 9,
      summary: 'سفری شاعرانه به ژاپن فئودال با مبارزات دقیق کاتانا، عکاسی چشم‌نواز و اتمسفر بی‌رقیب.',
      fullReview:
        'Ghost of Tsushima ترکیب خیره‌کننده‌ای از هنر نقاشی ژاپنی و مبارزات پرتنش سامورایی است. عرضه نسخه کامل روی Steam با پشتیبانی از کنترلر DualSense، همان حس منحصربه‌فرد PS5 را به کاربران رایانه منتقل کرده است.',
      developer: 'Sucker Punch Productions',
      releaseDate: '۱۴۰۳ (نسخه Steam)',
      image: IMAGES.newsFeatured1,
      featured: false,
    },
    {
      id: 'game-hollow-knight',
      title: 'Hollow Knight',
      englishTitle: 'Hollow Knight',
      shortTitle: 'Hollow Knight',
      genre: 'indie',
      genreLabel: 'مستقل مترویدوانیا',
      platforms: ['Steam', 'PS5', 'Xbox'],
      platformText: 'استیم • پلی‌استیشن ۵ • ایکس‌باکس',
      score: 9.5,
      releaseOrder: 2,
      summary: 'ماجراجویی فراموش‌نشدنی در پادشاهی زیرزمینی هالونست با طراحی دستی و موسیقی متن مسحورکننده.',
      fullReview:
        'Hollow Knight ثابت می‌کند که یک تیم مستقل کوچک می‌تواند یکی از بهترین بازی‌های تاریخ را خلق کند. مبارزات دقیق، نقشه گسترده و رازهای پنهان در هر گوشه، ساعت‌ها شما را غرق خود خواهد کرد.',
      developer: 'Team Cherry',
      releaseDate: '۱۳۹۶ (۲۰۱۷)',
      image: IMAGES.hollowKnight,
      featured: false,
    },
    {
      id: 'game-hades-2',
      title: 'Hades II',
      englishTitle: 'Hades II',
      shortTitle: 'Hades II',
      genre: 'indie',
      genreLabel: 'مستقل روگ‌لایک',
      platforms: ['Steam'],
      platformText: 'استیم و رایانه',
      score: 9.3,
      releaseOrder: 10,
      summary: 'دنباله پرانرژی Supergiant Games با مبارزات جادویی، اساطیر یونانی و طراحی هنری بی‌نظیر در استیم.',
      fullReview:
        'Hades II تمام نقاط قوت نسخه اول را بزرگ‌تر و عمیق‌تر کرده است. ترکیب جادو و سرعت عمل بالا، دیالوگ‌های هوشمندانه و موسیقی پویا، آن را به یکی از بالاترین امتیازهای کاربران در Steam تبدیل کرده است.',
      developer: 'Supergiant Games',
      releaseDate: '۱۴۰۳ - ۱۴۰۴',
      image: IMAGES.hades2,
      featured: false,
    },
  ],
  trailers: [
    {
      id: 'tr-1',
      title: 'تریلر رسمی الدن رینگ',
      duration: '۰۳:۴۵',
      durationSeconds: 225,
      tag: 'پلی‌استیشن ۵ • ایکس‌باکس • استیم',
      summary:
        'نمایشی حماسی از نبردهای پایانی، جادوهای باستانی و مناظر باشکوه سرزمین الدن رینگ.',
      image: IMAGES.gameCover1,
      chapters: [
        { time: '۰۰:۰۰', label: 'معرفی دنیای بازی' },
        { time: '۰۱:۰۵', label: 'نبرد با غول‌های کلیدی' },
        { time: '۰۲:۲۰', label: 'سلاح‌ها و جادوهای جدید' },
      ],
    },
    {
      id: 'tr-2',
      title: 'معرفی سینمایی دووم: عصر تاریکی',
      duration: '۰۲:۱۸',
      durationSeconds: 138,
      tag: 'کیفیت بالا',
      summary:
        'رونمایی رسمی از سپر اره‌ای، نبرد با هیولاهای جهنمی و دنیای تاریک قرون‌وسطایی بازی.',
      image: IMAGES.upcomingCapsule,
      chapters: [
        { time: '۰۰:۰۰', label: 'آغاز نبرد تاریک' },
        { time: '۰۰:۵۲', label: 'معرفی سپر اره‌ای' },
        { time: '۰۱:۴۰', label: 'نمایش پلتفرم‌ها' },
      ],
    },
    {
      id: 'tr-3',
      title: 'نگاهی به بازسازی آخرین بازمانده',
      duration: '۰۴:۱۲',
      durationSeconds: 252,
      tag: 'پلی‌استیشن ۵ • استیم',
      summary:
        'مقایسه جزئیات چهره، نورپردازی و هوش مصنوعی همراهان در بازسازی تحسین‌شده نسخه اول.',
      image: IMAGES.tlou1,
      chapters: [
        { time: '۰۰:۰۰', label: 'تحول انیمیشن چهره' },
        { time: '۰۱:۳۰', label: 'طراحی صدای سه‌بعدی' },
        { time: '۰۳:۱۰', label: 'ویژگی‌های نسخه رایانه' },
      ],
    },
  ],
  reviewSpotlight: {
    id: 'rev-metro',
    title: 'بررسی بازی Metro Exodus',
    verdict: 'شاهکار اتمسفریک',
    critic: 'آرمان سهرابی',
    score: 9.3,
    summary:
      'تجربه‌ای نفس‌گیر از بقا در سرزمین‌های ویران‌شده با طراحی صدای بی‌رقیب، گرافیک چشم‌نواز و سفری به‌یادماندنی با قطار آرورا روی PS5، Xbox و Steam.',
    fullText:
      'Metro Exodus یادآوری قدرتمندی است که شوترهای تک‌نفره داستان‌محور همچنان می‌توانند عمیق‌ترین احساسات را در مخاطب برانگیزند. از تونل‌های تاریک و خفقان‌آور مسکو تا بیابان‌های سوزان و جنگل‌های پاییزی، هر فصل حال‌وهوای منحصربه‌فرد خود را دارد.\n\nطراحی صدای فضایی، مدیریت مهمات و سیستم نورپردازی رهگیری پرتو در نسخه Enhanced Edition روی Steam، PS5 و Xbox Series X، این بازی را به یکی از ماندگارترین آثار ژانر بقا تبدیل کرده است.',
    pros: [
      'اتمسفر سنگین و گرافیک واقع‌گرایانه نسل نهمی',
      'تنوع محیطی عالی میان فضاهای بسته و جهان نیمه‌باز',
    ],
    cons: [
      'کنترل کمی سنگین شخصیت در برخی نبردهای نزدیک',
      'هوش مصنوعی ناهمگون دشمنان در نور روز',
    ],
    image: IMAGES.reviewCapsule,
  },
  upcomingShowcase: {
    title: 'DOOM: The Dark Ages',
    badge: 'ویژه‌نامه اکشن نسل نهم',
    platforms: 'PS5 • Xbox Series X • Steam',
    releaseDate: 'پاییز و زمستان ۱۴۰۵',
    targetDateIso: '2027-02-09T18:00:00Z',
    image: IMAGES.upcomingShowcase,
  },
  editorialPicks: [
    {
      id: 'pick-1',
      category: 'مقاله تحلیلی',
      title: 'روایت محیطی در The Last of Us Part I و بازی‌های مدرن',
      summary: 'چگونه جزئیات محیطی و طراحی چهره جای میان‌پرده‌های طولانی را گرفتند؟',
      content:
        'استودیو Naughty Dog در The Last of Us Part I با اتکا بر ظرافت نگاه شخصیت‌ها و روایت محیطی فضاهای متروکه، بدون نیاز به دیالوگ‌های اضافی بیشترین بار عاطفی را منتقل می‌کند.\n\nهمین الگو در Elden Ring و Ghost of Tsushima نیز باعث شده بازیکن خود را کاشف واقعی داستان بداند.',
      author: 'مهدی کاظمی',
      readTime: '۸ دقیقه',
      image: IMAGES.tlou1,
    },
    {
      id: 'pick-2',
      category: 'راهنمای پلتفرم',
      title: "مقایسه تجربه Baldur's Gate 3 روی PS5، Xbox و Steam",
      summary: 'بررسی رابط کاربری کنترلر، پشتیبانی از مادها و نرخ فریم در سه پلتفرم اصلی.',
      content:
        "Baldur's Gate 3 یکی از عمیق‌ترین نقش‌آفرینی‌های تاریخ است. نسخه Steam به دلیل کنترل موس و صفحه‌کلید و دسترسی گسترده به مادها برتری فنی دارد، در حالی که تجربه دو نفره روی مبل با کنترلر در PlayStation 5 و Xbox Series X لذت بی‌رقیبی ارائه می‌دهد.",
      author: 'رضا بهرامی',
      readTime: '۹ دقیقه',
      image: IMAGES.baldursGate3,
    },
    {
      id: 'pick-3',
      category: 'ویژه‌نامه تحریریه',
      title: 'چرا Red Dead Redemption 2 هنوز زنده‌ترین جهان باز تاریخ است؟',
      summary: 'مروری بر هوش مصنوعی حیوانات، فیزیک پویا و جزئیات شگفت‌انگیز ساخته Rockstar.',
      content:
        'سال‌ها پس از انتشار، هنوز هیچ جهان‌بازی نتوانسته به اندازه Red Dead Redemption 2 حس زنده بودن را در تک‌تک شهرها، اردوگاه‌ها و آب‌وهوای پویا خلق کند. اجرای نسخه Steam با وضوح بالا همچنان یکی از بهترین بنچمارک‌های بصری دنیای گیم است.',
      author: 'سارا رادمنش',
      readTime: '۷ دقیقه',
      image: IMAGES.rdr2,
    },
  ],
  mascotHero: {
    floatingIdle: true,
    mouseParallax: true,
    themeLighting: true,
    auraTone: 'primary',
    heroHeadline: 'جهانِ بازی‌ها؛ فراتر از مرزهای واقعیت',
    heroDescription:
      'مجله تخصصی KIARASH GAME با پوشش حرفه‌ای جدیدترین آثار پلی‌استیشن، ایکس‌باکس و استیم، نقد و بررسی‌های عمیق، تریلرهای رسمی و تجربه تعاملی نسل جدید.',
    breakingNews: 'ویژه‌نامه اختصاصی: بررسی آثار برتر پلی‌استیشن ۵، ایکس‌باکس و استیم با تصاویر رسمی',
  },
  themeSeo: {
    defaultTheme: 'dark',
    fontFamily: 'vazirmatn',
    seoTitle: 'KIARASH GAME — مجله تخصصی بازی‌های ویدیویی',
    seoDescription:
      'مجله تخصصی بازی‌های ویدیویی با پوشش اخبار، بررسی‌ها و تریلرهای رسمی بازی‌های پلی‌استیشن، ایکس‌باکس و استیم.',
  },
  siteChrome: {
    brandName: 'KIARASH GAME',
    brandSubtitle: 'مجله تخصصی بازی‌های ویدیویی',
    issueBadgeDark: 'نسخه سینمایی ۱۴۰۵',
    issueBadgeLight: 'نسخه تحریریه روشن ۱۴۰۵',
    issueCode: 'شماره ۱۴۸ • نسخه فارسی',
    heroPrimaryCta: 'مشاهده دنیای بازی‌ها',
    heroPrimaryHref: '/games',
    heroSecondaryCta: 'مشاهده آخرین اخبار',
    heroSecondaryHref: '/articles',
    navLinks: [
      { id: 'nav-home', label: 'خانه', href: '/' },
      { id: 'nav-articles', label: 'مقالات', href: '/articles' },
      { id: 'nav-games', label: 'بازی‌ها', href: '/games' },
      { id: 'nav-compare', label: 'مقایسه', href: '/compare' },
      { id: 'nav-calendar', label: 'تقویم انتشار', href: '/calendar' },
      { id: 'nav-trailers', label: 'تریلرها', href: '/trailers' },
      { id: 'nav-mascot', label: 'کاراکتر سه‌بعدی', href: '/mascot' },
    ],
    footerLinks: [
      { id: 'ft-articles', label: 'آرشیو مقالات و اخبار', href: '/articles' },
      { id: 'ft-games', label: 'فهرست بازی‌ها', href: '/games' },
      { id: 'ft-reviews', label: 'نقد و بررسی تخصصی', href: '/reviews' },
      { id: 'ft-trailers', label: 'گالری تریلرها', href: '/trailers' },
      { id: 'ft-editors', label: 'انتخاب سردبیر', href: '/editors-choice' },
      { id: 'ft-compare', label: 'مقایسه بازی‌ها', href: '/compare' },
      { id: 'ft-calendar', label: 'تقویم انتشار', href: '/calendar' },
    ],
    quickLinks: [
      { id: 'qk-home', label: 'صفحه اصلی', href: '/' },
      { id: 'qk-saved', label: 'ذخیره‌شده‌ها و مدال‌ها', href: '/saved' },
      { id: 'qk-mascot', label: 'کاراکتر سه‌بعدی', href: '/mascot' },
    ],
    marqueeItems: [
      'الدن رینگ — امتیاز ۹.۶',
      'خدای جنگ رگناروک — پلی‌استیشن و استیم',
      'فورزا هورایزن ۵ — ایکس‌باکس و استیم',
      'سایبرپانک ۲۰۷۷ — نسل نهم',
      'شبح سوشیما — پلی‌استیشن و استیم',
      'دووم: عصر تاریکی — اکشن مورد انتظار',
      'هالو نایت — مستقل برتر',
      'هیدیز ۲ — ویژه استیم',
      'استارفیلد — ایکس‌باکس و استیم',
    ],
    newsHeading: 'آخرین اخبار و گزارش‌ها',
    featuredHeading: 'بازی‌های برگزیده فصل',
    explorerHeading: 'کاوشگر هوشمند بازی‌ها',
    reviewsHeading: 'نقد و بررسی تخصصی',
    trailersHeading: 'گالری تریلرهای سینمایی',
    mascotHeading: 'همراه تعاملی شما در دنیای بازی',
    editorsHeading: 'انتخاب سردبیر',
    footerDescription:
      'مجله تخصصی بازی‌های ویدیویی، بررسی‌های عمیق، تریلرهای سینمایی و روایت تعاملی برای گیمرهای فارسی‌زبان.',
    newsletterTitle: 'خبرنامه هفتگی',
    newsletterDescription:
      'مهم‌ترین اخبار، بررسی‌ها و تاریخ انتشار بازی‌های جدید را مستقیم در ایمیل خود دریافت کنید.',
    copyrightText: '© ۱۴۰۵ مجله KIARASH GAME — تمامی حقوق محفوظ است.',
    heroBgImage: heroCitadelImg,
  },
  mediaItems: [],
  adminAuth: {
    username: 'admin',
    passwordHash: '',
    isDefaultPassword: true,
  },
  subscribers: ['reader@gamingworld.ir'],
  bookmarks: [],
  reminders: [],
  comments: DEFAULT_COMMENTS,
  weeklyPoll: DEFAULT_WEEKLY_POLL,
  releaseCalendar: DEFAULT_CALENDAR_RELEASES,
  readerStats: DEFAULT_READER_STATS,
  engagementSettings: DEFAULT_ENGAGEMENT_SETTINGS,
  stories: [
    {
      id: 'st-1',
      title: 'الدن رینگ',
      caption: 'باس‌فایت‌های به‌یادماندنی و دنیای عظیم سرزمین میان‌دشت با امتیاز ۹.۶ از تحریریه.',
      author: 'کیارش',
      image: cardDarkKnightImg,
      linkHref: '/games/elden-ring',
      linkLabel: 'مشاهده صفحه بازی',
      accent: 'cyan',
      createdAt: '۱ ساعت پیش',
      likes: 128,
    },
    {
      id: 'st-2',
      title: 'شبح سوشیما',
      caption: 'بازتاب نورپردازی طوفان و گرافیک نسل نهمی نسخه کامپیوتر و پلی‌استیشن ۵.',
      author: 'تحریریه',
      image: cardSamuraiImg,
      linkHref: '/games/ghost-of-tsushima-directors-cut',
      linkLabel: 'بررسی گرافیکی',
      accent: 'rose',
      createdAt: '۳ ساعت پیش',
      likes: 96,
    },
    {
      id: 'st-3',
      title: 'دووم تاریک',
      caption: 'پیش‌نمایش سپر اره‌ای و اکشن پرسرعت در تازه‌ترین اثر اکشن سال.',
      author: 'آرمان',
      image: cardOrbitalImg,
      linkHref: '/trailers',
      linkLabel: 'تماشای تریلر',
      accent: 'amber',
      createdAt: '۵ ساعت پیش',
      likes: 84,
    },
    {
      id: 'st-4',
      title: 'فورزا هورایزن',
      caption: 'رقابت در جاده‌های طلایی مکزیک با صدها خودروی لایسنس‌شده.',
      author: 'کیان',
      image: cardHypercarImg,
      linkHref: '/games/forza-horizon-5',
      linkLabel: 'جزئیات بازی',
      accent: 'blue',
      createdAt: 'دیروز',
      likes: 73,
    },
    {
      id: 'st-5',
      title: 'هیدیس ۲',
      caption: 'درخشش بازی‌های مستقل در استیم با روایت اساطیری و مبارزات سریع.',
      author: 'نیلوفر',
      image: cardMythicImg,
      linkHref: '/games/hades-ii',
      linkLabel: 'مطالعه نقد',
      accent: 'violet',
      createdAt: 'دیروز',
      likes: 112,
    },
    {
      id: 'st-6',
      title: 'نظرسنجی هفته',
      caption: 'بهترین بازی سال از نگاه شما کدام عنوان است؟ همین حالا رأی بدهید.',
      author: 'انجمن',
      image: heroCitadelImg,
      linkHref: '/poll',
      linkLabel: 'شرکت در نظرسنجی',
      accent: 'emerald',
      createdAt: 'امروز',
      likes: 65,
    },
  ],
  contactMessages: [],
};

export const STORAGE_KEY = 'gw_app_state_v2';
export const LEGACY_STORAGE_KEY = 'gw_app_state_v1';
export const THEME_STORAGE_KEY = 'gw-theme';
