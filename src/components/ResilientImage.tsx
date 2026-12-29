import { useEffect, useRef, useState } from 'react';
import { Gamepad2 } from 'lucide-react';

export type ImageMotionVariant =
  | 'none'
  | 'pan-right'
  | 'pan-left'
  | 'breathe'
  | 'drift'
  | 'ken-burns';

const MOTION_CLASS_MAP: Record<ImageMotionVariant, string> = {
  none: '',
  'pan-right': 'img-pan-right',
  'pan-left': 'img-pan-left',
  breathe: 'img-breathe-zoom',
  drift: 'img-tilt-drift',
  'ken-burns': 'ken-burns-anim',
};

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  transparentFallback?: boolean;
  motionVariant?: ImageMotionVariant;
  animationDelay?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  transparentFallback = false,
  motionVariant = 'none',
  animationDelay,
  loading = 'eager',
  fetchPriority,
}: ResilientImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    // If the browser already finished decoding a cached image or failed, sync state right away
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth === 0 && src) {
      setFailed(true);
    }
  }, [src]);

  if (failed || !src) {
    if (transparentFallback) {
      return (
        <div
          className={`flex flex-col items-center justify-center rounded-xl bg-light-surface-container/70 dark:bg-dark-surface-container/60 border border-light-outline-variant dark:border-dark-outline-variant p-6 text-light-primary dark:text-dark-primary ${className}`}
          aria-label={alt}
        >
          <Gamepad2 className="w-16 h-16 opacity-80" />
          <span className="mt-2 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
            {fallbackLabel || alt}
          </span>
        </div>
      );
    }

    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-light-surface-container to-light-surface-container-highest dark:from-dark-surface-container dark:to-dark-surface-container-highest text-light-on-surface-variant dark:text-dark-on-surface-variant p-4 ${className}`}
        aria-label={alt}
      >
        <Gamepad2 className="w-10 h-10 text-light-primary dark:text-dark-primary opacity-70 mb-2" />
        <span className="font-label text-label-sm text-center line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  const motionClass = MOTION_CLASS_MAP[motionVariant];

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={animationDelay ? { animationDelay } : undefined}
      className={`block opacity-100 ${className} ${motionClass}`}
    />
  );
}
