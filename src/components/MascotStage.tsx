import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import { Move3d, Sparkles } from 'lucide-react';
import { IMAGES, type AuraTone } from '../data/initialData';
import { ResilientImage } from './ResilientImage';

export type MascotMotionMode = 'float' | 'energy' | 'orbit' | 'bounce';

interface MascotStageProps {
  floatingIdle: boolean;
  mouseParallax: boolean;
  themeLighting: boolean;
  auraTone: AuraTone;
  motionMode?: MascotMotionMode;
  size?: 'hero' | 'lab' | 'preview';
  showHintBadge?: boolean;
  className?: string;
}

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function MascotStage({
  floatingIdle,
  mouseParallax,
  themeLighting,
  auraTone,
  motionMode = 'float',
  size = 'hero',
  showHintBadge = false,
  className = '',
}: MascotStageProps) {
  const [burstKey, setBurstKey] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const springCfg = { stiffness: 140, damping: 18, mass: 0.6 };
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [16, -16]), springCfg);
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-20, 20]), springCfg);
  const shiftX = useSpring(useTransform(pointerX, [-0.5, 0.5], [-14, 14]), springCfg);
  const shiftY = useSpring(useTransform(pointerY, [-0.5, 0.5], [-10, 10]), springCfg);

  useEffect(() => {
    if (!mouseParallax || !window.matchMedia('(pointer: fine)').matches) {
      pointerX.set(0);
      pointerY.set(0);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      pointerX.set(e.clientX / window.innerWidth - 0.5);
      pointerY.set(e.clientY / window.innerHeight - 0.5);
    };

    const handleMouseLeave = () => {
      pointerX.set(0);
      pointerY.set(0);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [mouseParallax, pointerX, pointerY]);

  const handleInteract = () => {
    setBurstKey((k) => k + 1);
    setIsSpinning(true);
    window.setTimeout(() => setIsSpinning(false), 760);
  };

  const auraClass = !themeLighting
    ? 'bg-slate-400/20 dark:bg-slate-500/20'
    : auraTone === 'tertiary'
      ? 'bg-light-tertiary/30 dark:bg-dark-tertiary/40'
      : 'bg-light-primary/25 dark:bg-dark-primary/35';

  const ringBorderClass = !themeLighting
    ? 'border-slate-400/30'
    : auraTone === 'tertiary'
      ? 'border-light-tertiary/40 dark:border-dark-tertiary/45'
      : 'border-light-primary/35 dark:border-dark-primary/45';

  const orbDotClass = !themeLighting
    ? 'bg-slate-400'
    : auraTone === 'tertiary'
      ? 'bg-light-tertiary dark:bg-dark-tertiary shadow-[0_0_12px_currentColor]'
      : 'bg-light-primary dark:bg-dark-primary shadow-[0_0_12px_currentColor]';

  const imgSizeClass =
    size === 'preview'
      ? 'w-40 sm:w-52 max-w-[70vw] h-auto'
      : size === 'lab'
        ? 'w-56 sm:w-72 md:w-80 max-w-[74vw] h-auto'
        : 'w-56 sm:w-72 md:w-80 lg:w-96 max-w-[76vw] h-auto';

  const auraSizeClass =
    size === 'preview'
      ? 'w-44 h-44 sm:w-52 sm:h-52 max-w-[78vw] max-h-[78vw]'
      : size === 'lab'
        ? 'w-56 h-56 sm:w-72 sm:h-72 md:w-80 md:h-80 max-w-[82vw] max-h-[82vw]'
        : 'w-56 h-56 sm:w-72 sm:h-72 md:w-80 md:h-80 max-w-[82vw] max-h-[82vw]';

  const ringSizeClass =
    size === 'preview'
      ? 'w-48 h-48 sm:w-60 sm:h-60 max-w-[80vw] max-h-[80vw]'
      : size === 'lab'
        ? 'w-[248px] h-[248px] sm:w-[310px] sm:h-[310px] md:w-[340px] md:h-[340px] max-w-[86vw] max-h-[86vw]'
        : 'w-[250px] h-[250px] sm:w-[330px] sm:h-[330px] md:w-[380px] md:h-[380px] max-w-[86vw] max-h-[86vw]';

  // Character motion keyframes based on selected mode
  const idleAnimation = !floatingIdle
    ? undefined
    : motionMode === 'energy'
      ? {
          y: [0, -14, -4, -18, 0],
          scale: [1, 1.05, 0.99, 1.06, 1],
          rotate: [0, -2.5, 2.5, -1.5, 0],
          transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' as const },
        }
      : motionMode === 'orbit'
        ? {
            x: [0, 14, 0, -14, 0],
            y: [0, -12, -22, -10, 0],
            rotateY: [0, 16, 0, -16, 0],
            rotateZ: [0, 2, 0, -2, 0],
            transition: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' as const },
          }
        : motionMode === 'bounce'
          ? {
              y: [0, -30, 0, -12, 0],
              scaleY: [1, 1.06, 0.92, 1.03, 1],
              scaleX: [1, 0.96, 1.08, 0.98, 1],
              transition: { duration: 1.9, repeat: Infinity, ease: 'easeInOut' as const },
            }
          : {
              y: [0, -12, -18, -8, 0],
              rotate: [0, 1.6, -1, 1.2, 0],
              scale: [1, 1.015, 1.028, 1.01, 1],
              transition: { duration: 4.6, repeat: Infinity, ease: 'easeInOut' as const },
            };

  return (
    <div className={`flex flex-col items-center justify-center relative mascot-stage w-full overflow-hidden sm:overflow-visible ${className}`}>
      <div className="relative w-full max-w-md flex flex-col items-center justify-center py-6 pb-12 sm:pb-6">
        {/* Pulsing Theme Aura */}
        <div
          className={`absolute rounded-full blur-3xl pointer-events-none transition-colors duration-500 aura-pulse-anim ${auraSizeClass} ${auraClass}`}
        />

        {/* 3D Orbital Rings */}
        <div
          className={`absolute pointer-events-none flex items-center justify-center ${ringSizeClass}`}
          style={{ perspective: 900 }}
          aria-hidden="true"
        >
          <div
            className={`absolute inset-0 rounded-full border-2 border-dashed orbit-ring-1 transition-colors duration-500 ${ringBorderClass}`}
          >
            <span
              className={`absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full ${orbDotClass}`}
            />
          </div>
          <div
            className={`absolute inset-5 rounded-full border orbit-ring-2 transition-colors duration-500 ${ringBorderClass}`}
          >
            <span
              className={`absolute -bottom-1 right-1/4 w-2.5 h-2.5 rounded-full ${orbDotClass}`}
            />
          </div>
        </div>

        {/* Click Shockwave & Spark Burst */}
        <AnimatePresence>
          {burstKey > 0 && (
            <motion.div
              key={burstKey}
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
            >
              <motion.span
                initial={{ scale: 0.25, opacity: 0.85 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className={`absolute w-48 h-48 rounded-full border-2 ${ringBorderClass}`}
              />
              {BURST_ANGLES.map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <motion.span
                    key={deg}
                    initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                    animate={{
                      x: Math.cos(rad) * 125,
                      y: Math.sin(rad) * 125,
                      scale: 0,
                      opacity: 0,
                    }}
                    transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    className={`absolute w-2.5 h-2.5 rounded-full ${orbDotClass}`}
                  />
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Spring Parallax Layer */}
        <motion.div
          style={{
            rotateX: mouseParallax ? rotateX : 0,
            rotateY: mouseParallax ? rotateY : 0,
            x: mouseParallax ? shiftX : 0,
            y: mouseParallax ? shiftY : 0,
            transformStyle: 'preserve-3d',
          }}
          className="relative z-10 cursor-pointer select-none"
          onClick={handleInteract}
          whileHover={{ scale: 1.045 }}
          whileTap={{ scale: 0.94 }}
          role="button"
          tabIndex={0}
          aria-label="تعامل با کاراکتر سه‌بعدی دنیای بازی"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleInteract();
            }
          }}
        >
          {/* Click spin wrapper */}
          <motion.div
            animate={
              isSpinning
                ? {
                    rotateY: [0, 360],
                    scale: [1, 1.14, 0.95, 1.04, 1],
                    transition: { duration: 0.72, ease: [0.16, 1, 0.3, 1] },
                  }
                : { rotateY: 0, scale: 1 }
            }
          >
            {/* Continuous alive idle motion wrapper */}
            <motion.div animate={idleAnimation} className="relative">
              <ResilientImage
                src={IMAGES.mascot}
                alt="کاراکتر سه‌بعدی اختصاصی دنیای بازی"
                loading={size === 'hero' ? 'eager' : 'lazy'}
                fetchPriority={size === 'hero' ? 'high' : undefined}
                className={`${imgSizeClass} max-h-[360px] sm:max-h-[420px] object-contain transition-[filter] duration-500 ${
                  themeLighting
                    ? auraTone === 'tertiary'
                      ? 'drop-shadow-[0_20px_30px_rgba(158,55,0,0.24)] dark:drop-shadow-[0_24px_38px_rgba(196,181,253,0.4)]'
                      : 'drop-shadow-[0_20px_30px_rgba(181,7,22,0.2)] dark:drop-shadow-[0_24px_38px_rgba(96,165,250,0.38)]'
                    : 'drop-shadow-xl dark:drop-shadow-2xl'
                }`}
                transparentFallback
                fallbackLabel="کاراکتر دنیای بازی"
              />
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Breathing Ground Contact Shadow */}
        <div
          aria-hidden="true"
          className={`mt-2 h-4 sm:h-5 w-32 sm:w-44 rounded-full bg-light-on-surface/22 dark:bg-black/65 blur-md pointer-events-none ${
            floatingIdle ? 'mascot-shadow-anim' : 'opacity-40'
          }`}
        />

        {showHintBadge && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.5 }}
            onClick={handleInteract}
            className="absolute bottom-1 sm:bottom-2 left-1/2 -translate-x-1/2 sm:left-2 sm:translate-x-0 z-20 px-3 sm:px-gutter-md py-1.5 sm:py-2 rounded-md bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-1.5 sm:gap-gutter-sm shadow-sm cursor-pointer hover:border-light-primary dark:hover:border-dark-primary transition-colors max-w-[92%]"
          >
            {mouseParallax ? (
              <Move3d className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
            )}
            <span className="font-label text-[11px] sm:text-label-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              {mouseParallax ? 'حرکت ماوس یا کلیک روی کاراکتر' : 'روی کاراکتر کلیک کنید'}
            </span>
          </motion.div>
        )}
      </div>
    </div>
  );
}
