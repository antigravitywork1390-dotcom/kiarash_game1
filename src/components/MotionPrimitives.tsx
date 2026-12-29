import { useEffect, useRef, useState, type ReactNode, type MouseEvent as ReactMouseEvent } from 'react';
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  AnimatePresence,
} from 'framer-motion';

/**
 * Spring-smoothed Scroll Progress Reading Bar at the top edge of viewport
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[3px] origin-right z-50 bg-gradient-to-l from-light-primary via-light-tertiary to-light-secondary dark:from-dark-primary dark:via-dark-tertiary dark:to-dark-secondary pointer-events-none"
      aria-hidden="true"
    />
  );
}

/**
 * 3D Perspective Tilt Card with dynamic radial specular spotlight glare
 */
interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  onClick?: () => void;
}

export function TiltCard({ children, className = '', maxTilt = 7, onClick }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const [glare, setGlare] = useState({ x: 50, y: 50, active: false });

  const springCfg = { stiffness: 260, damping: 22, mass: 0.5 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [maxTilt, -maxTilt]), springCfg);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-maxTilt, maxTilt]), springCfg);

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !window.matchMedia('(pointer: fine)').matches) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    mouseX.set(nx - 0.5);
    mouseY.set(ny - 0.5);
    setGlare({ x: nx * 100, y: ny * 100, active: true });
  };

  const handleLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setGlare((g) => ({ ...g, active: false }));
  };

  return (
    <div style={{ perspective: 1000 }} className="h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onClick={onClick}
        style={{ rotateX, rotateY }}
        whileTap={onClick ? { scale: 0.985 } : undefined}
        className={`relative overflow-hidden ${className}`}
      >
        {children}
        {/* Dynamic specular glare */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300 z-20"
          style={{
            opacity: glare.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.16), transparent 65%)`,
          }}
        />
      </motion.div>
    </div>
  );
}

/**
 * Magnetic Button that gently pulls toward the cursor on hover
 */
interface MagneticWrapProps {
  children: ReactNode;
  strength?: number;
  className?: string;
}

export function MagneticWrap({ children, strength = 0.25, className = '' }: MagneticWrapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 300, damping: 18, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 300, damping: 18, mass: 0.4 });

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!ref.current || !window.matchMedia('(pointer: fine)').matches) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((e.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((e.clientY - (rect.top + rect.height / 2)) * strength);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ x: springX, y: springY }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Scroll-triggered Reveal Animation (fade + slide / clip mask / scale)
 */
interface RevealProps {
  children: ReactNode;
  delay?: number;
  direction?: 'up' | 'down' | 'right' | 'left' | 'none';
  className?: string;
}

export function Reveal({ children, delay = 0, direction = 'up', className = '' }: RevealProps) {
  const offset =
    direction === 'up'
      ? { y: 34, x: 0 }
      : direction === 'down'
        ? { y: -34, x: 0 }
        : direction === 'right'
          ? { x: -34, y: 0 }
          : direction === 'left'
            ? { x: 34, y: 0 }
            : { x: 0, y: 0 };

  return (
    <motion.div
      initial={{ opacity: 0, ...offset, scale: direction === 'none' ? 0.96 : 1 }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Section Heading with kinetic clip-mask entrance and animated underline sweep
 */
interface AnimatedSectionHeadingProps {
  kicker: string;
  title: string;
  className?: string;
  instant?: boolean;
}

export function AnimatedSectionHeading({
  kicker,
  title,
  className = '',
  instant = false,
}: AnimatedSectionHeadingProps) {
  if (instant) {
    return (
      <div className={className}>
        <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary inline-block">
          {kicker}
        </span>
        <div className="mt-gutter-xs">
          <h2 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            {title}
          </h2>
        </div>
        <div
          className="origin-right mt-3 h-[2px] w-20 rounded-full bg-light-primary/70 dark:bg-dark-primary/80"
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div className={className}>
      <motion.span
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="font-mono text-mono-md text-light-primary dark:text-dark-primary inline-block"
      >
        {kicker}
      </motion.span>
      <div className="overflow-hidden mt-gutter-xs">
        <motion.h2
          initial={{ y: '100%', opacity: 0 }}
          whileInView={{ y: '0%', opacity: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface"
        >
          {title}
        </motion.h2>
      </div>
      <motion.div
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.7, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="origin-right mt-3 h-[2px] w-20 rounded-full bg-light-primary/70 dark:bg-dark-primary/80"
        aria-hidden="true"
      />
    </div>
  );
}

/**
 * Staggered Word-by-Word Kinetic Masked Reveal for Hero Headline
 */
export function SplitHeadline({ text, className = '' }: { text: string; className?: string }) {
  const words = text.split(' ');
  return (
    <h1 className={className}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-top ml-[0.26em]">
          <motion.span
            initial={{ y: '110%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              duration: 0.65,
              delay: 0.1 + idx * 0.075,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="inline-block"
          >
            {word}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

/**
 * Flipping Digit Display for Live Countdown Timer
 */
export function FlipDigit({ value, label }: { value: string; label: string }) {
  return (
    <div className="text-center min-w-[46px]">
      <div className="relative h-9 overflow-hidden flex items-center justify-center">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ y: -22, opacity: 0, scale: 0.88 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 22, opacity: 0, scale: 0.88 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="block font-mono text-headline-md text-dark-primary tabular-nums"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="font-label text-label-sm text-dark-on-surface-variant">{label}</span>
    </div>
  );
}

/**
 * Smooth Animated Count-Up Number for KPI Cards
 */
export function AnimatedCounter({
  value,
  decimals = 0,
  suffix = '',
  className = '',
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 950;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(value * eased);
      if (elapsed < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString('en-US');

  return (
    <span className={`tabular-nums ${className}`}>
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Ambient Floating Orbs / Dust Particles for Hero Depth
 */
const HERO_PARTICLES = [
  { top: '14%', right: '8%', size: 6, dur: '7s', delay: '0s' },
  { top: '28%', right: '22%', size: 4, dur: '5.5s', delay: '1.1s' },
  { top: '65%', right: '14%', size: 8, dur: '8.2s', delay: '0.5s' },
  { top: '22%', left: '12%', size: 5, dur: '6.4s', delay: '1.8s' },
  { top: '52%', left: '20%', size: 7, dur: '7.8s', delay: '0.7s' },
  { top: '76%', left: '8%', size: 5, dur: '6s', delay: '2.2s' },
  { top: '42%', right: '42%', size: 4, dur: '9s', delay: '1.3s' },
  { top: '82%', right: '35%', size: 6, dur: '6.8s', delay: '0.2s' },
];

export function AmbientParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-[1]" aria-hidden="true">
      {HERO_PARTICLES.map((p, i) => (
        <span
          key={i}
          className="particle-drift-anim absolute rounded-full bg-light-primary/35 dark:bg-dark-primary/50 blur-[0.5px]"
          style={
            {
              top: p.top,
              right: p.right,
              left: p.left,
              width: p.size,
              height: p.size,
              '--dur': p.dur,
              '--delay': p.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
