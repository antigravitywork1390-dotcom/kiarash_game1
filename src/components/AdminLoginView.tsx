import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { signInWithPopup } from 'firebase/auth';
import {
  Gamepad2,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Sun,
  Moon,
  KeyRound,
  LogIn,
} from 'lucide-react';
import {
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_ADMIN_USERNAME,
  verifyPassword,
} from '../utils/auth';
import { auth, googleProvider } from '../lib/firebase';
import { isVerifiedAdminEmail } from '../services/firestoreService';
import type { AdminAuthSettings } from '../data/initialData';
import { MascotStage } from './MascotStage';
import { AmbientParticles } from './MotionPrimitives';

interface AdminLoginViewProps {
  adminAuth: AdminAuthSettings;
  isDark: boolean;
  onToggleTheme: () => void;
  onSuccess: (remember: boolean) => void;
  onBackToSite: () => void;
}

export function AdminLoginView({
  adminAuth,
  isDark,
  onToggleTheme,
  onSuccess,
  onBackToSite,
}: AdminLoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const userMatch = username.trim().toLowerCase() === adminAuth.username.trim().toLowerCase();
      const passMatch = await verifyPassword(password, adminAuth.passwordHash);

      if (userMatch && passMatch) {
        onSuccess(rememberMe);
      } else {
        setError('نام کاربری یا رمز عبور اشتباه است.');
        setShakeKey((k) => k + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (isVerifiedAdminEmail(cred.user.email, cred.user.emailVerified)) {
        onSuccess(true);
      } else {
        await auth.signOut();
        setError('این حساب گوگل دسترسی مدیریت محتوا ندارد.');
        setShakeKey((k) => k + 1);
      }
    } catch {
      setError('ورود با حساب گوگل انجام نشد. دوباره تلاش کنید.');
      setShakeKey((k) => k + 1);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleFillDefault = () => {
    setUsername(DEFAULT_ADMIN_USERNAME);
    setPassword(DEFAULT_ADMIN_PASSWORD);
    setError(null);
  };

  return (
    <div className="min-h-dvh w-full relative overflow-x-clip bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body flex flex-col transition-colors duration-300">
      <AmbientParticles />

      {/* Top quick actions */}
      <header className="relative z-20 max-w-6xl w-full mx-auto px-4 sm:px-gutter-lg min-h-[68px] sm:h-20 py-2 flex items-center justify-between gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-1.5 sm:gap-2 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span className="hidden xs:inline sm:inline">بازگشت به صفحه اصلی سایت</span>
          <span className="sm:hidden">بازگشت</span>
        </button>

        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.94 }}
          type="button"
          onClick={onToggleTheme}
          aria-label="تغییر تم"
          className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-gutter-md h-10 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-dark-primary" />
          ) : (
            <Moon className="w-4 h-4 text-light-primary" />
          )}
          <span>{isDark ? 'حالت روشن' : 'حالت تاریک'}</span>
        </motion.button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-gutter-lg py-gutter-lg">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          {/* Login Card */}
          <motion.div
            key={shakeKey}
            initial={shakeKey === 0 ? { opacity: 0, y: 24 } : { x: 0 }}
            animate={
              shakeKey === 0
                ? { opacity: 1, y: 0 }
                : { x: [0, -10, 10, -8, 8, -4, 4, 0] }
            }
            transition={{ duration: shakeKey === 0 ? 0.55 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 p-gutter-lg sm:p-gutter-xl rounded-xl bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant shadow-xl flex flex-col gap-gutter-lg"
          >
            <div className="flex items-center gap-gutter-sm">
              <div className="w-11 h-11 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
                <Gamepad2 className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-headline text-headline-md leading-tight">
                  ورود به پنل مدیریت
                </h1>
                <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                  مدیریت دنیای بازی
                </span>
              </div>
            </div>

            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              برای ویرایش مقالات، بازی‌ها، بررسی‌ها و ذخیره ابری اطلاعات وارد حساب مدیریت شوید.
            </p>

            {/* Primary Google Auth button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading}
              className="min-h-[46px] w-full py-2.5 px-4 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-label text-label-lg flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 text-light-primary dark:text-dark-primary" />
              <span>{googleLoading ? 'در حال اتصال...' : 'ورود با حساب گوگل'}</span>
            </motion.button>

            <div className="flex items-center gap-3 text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
              <span className="h-px flex-1 bg-light-outline-variant dark:bg-dark-outline-variant" />
              <span>یا ورود با نام کاربری</span>
              <span className="h-px flex-1 bg-light-outline-variant dark:bg-dark-outline-variant" />
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="cms-login-user"
                  className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  نام کاربری
                </label>
                <div className="relative">
                  <input
                    id="cms-login-user"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="مثال: admin"
                    dir="ltr"
                    className="w-full pr-10 pl-gutter-md py-2.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md text-left focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                  />
                  <User className="w-4 h-4 absolute right-3 top-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none" />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="cms-login-pass"
                  className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  رمز عبور
                </label>
                <div className="relative">
                  <input
                    id="cms-login-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="رمز عبور خود را وارد کنید..."
                    dir="ltr"
                    className="w-full pr-10 pl-10 py-2.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-md text-left focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                  />
                  <Lock className="w-4 h-4 absolute right-3 top-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none" />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'مخفی‌کردن رمز' : 'نمایش رمز'}
                    className="absolute left-3 top-3 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded accent-light-primary dark:accent-dark-primary cursor-pointer"
                />
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  مرا در این مرورگر به‌خاطر بسپار
                </span>
              </label>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="p-3 rounded-xl bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container flex items-center gap-2 font-label text-label-sm"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={submitting}
                className="btn-sheen min-h-[46px] w-full py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'در حال بررسی...' : 'ورود به پنل مدیریت'}
              </motion.button>
            </form>

            {/* Show default credentials helper only while still using default password */}
            {adminAuth.isDefaultPassword && (
              <div className="p-gutter-md rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-primary dark:text-dark-primary inline-flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4" />
                    اطلاعات ورود پیش‌فرض (فعلی)
                  </span>
                  <button
                    type="button"
                    onClick={handleFillDefault}
                    className="font-label text-label-sm text-light-secondary dark:text-dark-primary hover:underline cursor-pointer"
                  >
                    پر کردن خودکار
                  </button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>نام کاربری: <strong dir="ltr">{DEFAULT_ADMIN_USERNAME}</strong></span>
                  <span>رمز عبور: <strong dir="ltr">{DEFAULT_ADMIN_PASSWORD}</strong></span>
                </div>
                <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  پس از ورود، از تب «امنیت و رمز ورود» می‌توانید نام کاربری و رمز را تغییر دهید.
                </span>
              </div>
            )}
          </motion.div>

          {/* Animated Mascot Side Showcase */}
          <div className="lg:col-span-6 hidden lg:flex flex-col items-center justify-center">
            <MascotStage
              floatingIdle
              mouseParallax
              themeLighting
              auraTone="primary"
              motionMode="float"
              size="lab"
              showHintBadge
            />
          </div>
        </div>
      </main>
    </div>
  );
}
