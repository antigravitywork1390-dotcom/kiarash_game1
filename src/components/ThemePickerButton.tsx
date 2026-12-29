import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import { COLOR_THEMES, resolveColorTheme, type ColorThemeId } from '../lib/themes';

interface ThemePickerButtonProps {
  colorThemeId: ColorThemeId;
  isDark: boolean;
  onSelectColorTheme: (id: ColorThemeId, mode?: 'dark' | 'light') => void;
  onToggleMode: () => void;
  compact?: boolean;
  dropAlign?: 'left' | 'right';
}

export function ThemePickerButton({
  colorThemeId,
  isDark,
  onSelectColorTheme,
  onToggleMode,
  compact = false,
  dropAlign = 'left',
}: ThemePickerButtonProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const active = resolveColorTheme(colorThemeId);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="انتخاب تم رنگی"
        aria-expanded={open}
        title={`تم فعال: ${active.label}`}
        className="inline-flex items-center gap-1.5 px-3 h-10 rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors whitespace-nowrap cursor-pointer"
      >
        <span
          className="w-3.5 h-3.5 rounded-full ring-2 ring-black/10 dark:ring-white/20 shrink-0"
          data-theme-dot={active.id}
        />
        <Palette className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
        <span className={`font-label text-label-sm ${compact ? 'hidden sm:inline' : 'hidden 2xl:inline'}`}>
          تم رنگی
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute top-12 z-50 w-[288px] sm:w-[316px] p-3.5 rounded-2xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl flex flex-col gap-3 ${
              dropAlign === 'right' ? 'right-0' : 'left-0'
            }`}
            role="menu"
            aria-label="پالت ۱۰ تم رنگی"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70">
              <div className="flex flex-col">
                <span className="font-headline text-title-md leading-tight">تم‌های رنگی</span>
                <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  فعال: {active.label}
                </span>
              </div>
              <button
                type="button"
                onClick={onToggleMode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-light-surface-container dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-[12px] cursor-pointer"
              >
                {isDark ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-dark-primary" />
                    <span>روشن</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-light-primary" />
                    <span>تیره</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {COLOR_THEMES.map((theme) => {
                const selected = theme.id === colorThemeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    onClick={() => {
                      onSelectColorTheme(theme.id, theme.defaultMode);
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-right flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      selected
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                        : 'border-light-outline-variant/75 dark:border-dark-outline-variant/75 bg-light-surface-container-low dark:bg-dark-surface hover:border-light-primary/60 dark:hover:border-dark-primary/60'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className="w-5 h-5 rounded-full shrink-0 ring-2 ring-black/10 dark:ring-white/15 flex items-center justify-center"
                        data-theme-dot={theme.id}
                      >
                        {selected && <Check className="w-3 h-3 text-white drop-shadow" />}
                      </span>
                      <span className="font-label text-[12px] truncate">{theme.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
