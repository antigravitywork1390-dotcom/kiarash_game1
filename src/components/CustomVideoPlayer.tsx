import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw,
  PictureInPicture2,
  Film,
} from 'lucide-react';
import { parseVideoSource, useResolvedMedia } from '../lib/mediaStorage';
import { ResilientImage } from './ResilientImage';

interface CustomVideoPlayerProps {
  videoUrl?: string;
  posterUrl?: string;
  title?: string;
  tag?: string;
  caption?: string;
  fallbackDurationSeconds?: number;
  fallbackDurationLabel?: string;
  externalSeekSignal?: { timePct: number; nonce: number } | null;
  autoStart?: boolean;
}

function fmtTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function CustomVideoPlayer({
  videoUrl,
  posterUrl,
  title = 'پخش‌کننده اختصاصی دنیای بازی',
  tag,
  caption,
  fallbackDurationSeconds = 180,
  fallbackDurationLabel = '03:00',
  externalSeekSignal,
  autoStart = false,
}: CustomVideoPlayerProps) {
  const resolvedSrc = useResolvedMedia(videoUrl);
  const parsed = useMemo(() => parseVideoSource(videoUrl), [videoUrl]);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [startedEmbed, setStartedEmbed] = useState(autoStart);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(fallbackDurationSeconds);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Preview-mode timer (used when no video URL is attached to a trailer yet)
  const [previewPlaying, setPreviewPlaying] = useState(autoStart);
  const [previewProgress, setPreviewProgress] = useState(12);

  useEffect(() => {
    setStartedEmbed(autoStart);
    setPreviewPlaying(autoStart);
    setPreviewProgress(12);
    setCurrentTime(0);
    setIsPlaying(false);
  }, [videoUrl, autoStart]);

  useEffect(() => {
    if (!externalSeekSignal) return;
    if (parsed.kind === 'direct' && videoRef.current && videoRef.current.duration) {
      videoRef.current.currentTime =
        (videoRef.current.duration * externalSeekSignal.timePct) / 100;
      void videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else if (parsed.kind === 'none') {
      setPreviewProgress(externalSeekSignal.timePct);
      setPreviewPlaying(true);
    }
  }, [externalSeekSignal, parsed.kind]);

  useEffect(() => {
    if (parsed.kind !== 'none' || !previewPlaying) return;
    const id = window.setInterval(() => {
      setPreviewProgress((prev) => (prev >= 100 ? 0 : prev + 0.5));
    }, 250);
    return () => window.clearInterval(id);
  }, [parsed.kind, previewPlaying]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const skip = (delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + delta));
  };

  const handleSeek = (pct: number) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    v.currentTime = (v.duration * pct) / 100;
    setCurrentTime(v.currentTime);
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    setIsMuted(nextVol === 0);
    if (videoRef.current) {
      videoRef.current.volume = nextVol;
      videoRef.current.muted = nextVol === 0;
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  const changeSpeed = (s: number) => {
    setSpeed(s);
    setShowSpeedMenu(false);
    if (videoRef.current) videoRef.current.playbackRate = s;
  };

  const togglePiP = async () => {
    const v = videoRef.current;
    if (!v || !('pictureInPictureEnabled' in document)) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await v.requestPictureInPicture();
      }
    } catch {
      // ignore PiP errors
    }
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // ignore fullscreen errors
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  // Embedded YouTube / Aparat with custom cinematic poster gate
  if (parsed.kind === 'youtube' || parsed.kind === 'aparat') {
    return (
      <div className="flex flex-col gap-2">
        <div
          ref={containerRef}
          className="relative rounded-xl overflow-hidden bg-[#070910] border border-light-outline-variant dark:border-dark-outline-variant shadow-xl aspect-video w-full"
        >
          {startedEmbed ? (
            <iframe
              src={parsed.embedUrl}
              title={title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              onClick={() => setStartedEmbed(true)}
              className="relative w-full h-full group cursor-pointer block"
              aria-label={`پخش ${title}`}
            >
              {posterUrl ? (
                <ResilientImage
                  src={posterUrl}
                  alt={title}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#0b0e17] via-[#161c2d] to-[#1d4ed8]/40" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#070910]/85 via-[#070910]/30 to-transparent" />
              <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#070910]/80 backdrop-blur-md border border-white/15 flex items-center gap-2 font-mono text-[11px] text-dark-primary">
                <Film className="w-3.5 h-3.5" />
                <span>{parsed.kind === 'youtube' ? 'YOUTUBE HD' : 'APARAT HD'}</span>
              </div>
              <motion.span
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.94 }}
                className="absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shadow-[0_0_40px_rgba(96,165,250,0.45)] ring-4 ring-white/20"
              >
                <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current mr-[-3px]" />
              </motion.span>
              <div className="absolute bottom-3 right-4 left-4 flex items-center justify-between text-right text-white">
                <span className="font-title text-sm sm:text-title-md line-clamp-1">{title}</span>
                {tag && (
                  <span className="shrink-0 font-mono text-[11px] text-dark-primary hidden sm:inline">
                    {tag}
                  </span>
                )}
              </div>
            </button>
          )}
        </div>
        {caption && (
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {caption}
          </p>
        )}
      </div>
    );
  }

  // Native custom-skinned HTML5 player (uploaded MP4/WebM from Media Library OR external video URL)
  if (parsed.kind === 'direct') {
    return (
      <div className="flex flex-col gap-2">
        <div
          ref={containerRef}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === ' ') {
              e.preventDefault();
              togglePlay();
            } else if (e.key.toLowerCase() === 'm') {
              toggleMute();
            } else if (e.key.toLowerCase() === 'f') {
              void toggleFullscreen();
            } else if (e.key === 'ArrowRight') {
              skip(5);
            } else if (e.key === 'ArrowLeft') {
              skip(-5);
            }
          }}
          className="relative rounded-xl overflow-hidden bg-[#070910] border border-light-outline-variant dark:border-dark-outline-variant shadow-xl group select-none outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
        >
          <div className="relative aspect-video w-full bg-black">
            {resolvedSrc ? (
              <video
                ref={videoRef}
                src={resolvedSrc}
                poster={posterUrl}
                playsInline
                preload="metadata"
                onClick={togglePlay}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
                  v.volume = volume;
                  v.muted = isMuted;
                  if (autoStart) void v.play().catch(() => {});
                }}
                onTimeUpdate={(e) => {
                  const v = e.currentTarget;
                  setCurrentTime(v.currentTime);
                  if (v.buffered.length > 0 && v.duration > 0) {
                    const end = v.buffered.end(v.buffered.length - 1);
                    setBufferedPct(Math.min(100, (end / v.duration) * 100));
                  }
                }}
                className="w-full h-full object-contain cursor-pointer"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/70 font-label text-label-sm">
                در حال آماده‌سازی ویدیو...
              </div>
            )}

            {/* Top brand + live equalizer pill */}
            <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-between gap-2 z-10">
              <div className="px-3 py-1.5 rounded-full bg-[#070910]/75 backdrop-blur-md border border-white/15 flex items-center gap-2 font-mono text-[11px] text-dark-primary">
                <span>{tag || 'GAMING WORLD PLAYER'}</span>
                {isPlaying && !isMuted && (
                  <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
                    {[0.5, 0.72, 0.45, 0.8].map((dur, idx) => (
                      <span
                        key={idx}
                        className="eq-bar w-[2px] h-full rounded-full bg-dark-primary"
                        style={
                          {
                            '--eq-dur': `${dur}s`,
                            '--eq-delay': `${idx * 0.1}s`,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </span>
                )}
              </div>
            </div>

            {/* Center Play/Pause overlay button */}
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'توقف ویدیو' : 'پخش ویدیو'}
              className={`absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-dark-primary/95 text-dark-on-primary flex items-center justify-center shadow-[0_0_40px_rgba(96,165,250,0.45)] ring-4 ring-white/20 cursor-pointer transition-all duration-200 ${
                isPlaying ? 'opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100' : 'opacity-100 scale-100'
              }`}
            >
              {isPlaying ? (
                <Pause className="w-7 h-7 sm:w-8 sm:h-8" />
              ) : (
                <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current mr-[-3px]" />
              )}
            </button>
          </div>

          {/* Custom Gaming World Bottom Control Bar */}
          <div
            dir="ltr"
            className="px-3 sm:px-4 pt-2.5 pb-3 bg-gradient-to-t from-[#070910] via-[#0b0e17] to-[#0b0e17]/95 flex flex-col gap-2"
          >
            {/* Seek bar with buffer track */}
            <div className="relative h-4 flex items-center">
              <div className="absolute inset-x-0 h-1.5 rounded-full bg-white/15 overflow-hidden pointer-events-none">
                <div
                  className="h-full bg-white/25 transition-all"
                  style={{ width: `${bufferedPct}%` }}
                />
              </div>
              <div
                className="absolute left-0 h-1.5 rounded-full bg-gradient-to-r from-dark-primary via-sky-300 to-dark-tertiary pointer-events-none"
                style={{ width: `${progressPct}%` }}
              />
              <input
                type="range"
                min={0}
                max={100}
                step={0.1}
                value={progressPct}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="خط زمان ویدیو"
                className="relative z-10 w-full h-4 opacity-0 hover:opacity-100 cursor-pointer accent-dark-primary"
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'توقف' : 'پخش'}
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                </button>
                <button
                  type="button"
                  onClick={() => skip(-10)}
                  aria-label="۱۰ ثانیه عقب"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 hidden sm:flex items-center justify-center cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => skip(10)}
                  aria-label="۱۰ ثانیه جلو"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 hidden sm:flex items-center justify-center cursor-pointer transition-colors"
                >
                  <RotateCw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'وصل صدا' : 'قطع صدا'}
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-dark-secondary" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="میزان صدا"
                  className="w-16 sm:w-20 accent-dark-primary cursor-pointer hidden xs:block sm:block"
                />

                <span className="font-mono text-[11px] sm:text-xs text-slate-300 tabular-nums pl-1">
                  {fmtTime(currentTime)} / {fmtTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-1 sm:gap-2 relative">
                <button
                  type="button"
                  onClick={() => setShowSpeedMenu((s) => !s)}
                  className="h-8 px-2 rounded-lg hover:bg-white/10 font-mono text-[11px] cursor-pointer transition-colors"
                  title="سرعت پخش"
                >
                  {speed}x
                </button>
                {showSpeedMenu && (
                  <div className="absolute bottom-10 right-0 z-30 p-1 rounded-xl bg-[#111624] border border-white/15 shadow-2xl flex flex-col gap-0.5 min-w-[68px]">
                    {SPEEDS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => changeSpeed(s)}
                        className={`px-2.5 py-1 rounded-lg font-mono text-xs text-center cursor-pointer transition-colors ${
                          speed === s
                            ? 'bg-dark-primary text-dark-on-primary font-bold'
                            : 'text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void togglePiP()}
                  aria-label="تصویر در تصویر"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 hidden sm:flex items-center justify-center cursor-pointer transition-colors"
                >
                  <PictureInPicture2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  aria-label="تمام‌صفحه"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
                >
                  {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
        {caption && (
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {caption}
          </p>
        )}
      </div>
    );
  }

  // Interactive cinematic preview mode (when trailer has poster but no video URL yet)
  return (
    <div className="relative rounded-xl overflow-hidden bg-[#070910] border border-dark-outline-variant shadow-xl">
      <div className="relative aspect-video w-full overflow-hidden">
        {posterUrl && (
          <ResilientImage
            src={posterUrl}
            alt={title}
            className={`w-full h-full object-cover object-center ${
              previewPlaying ? 'ken-burns-anim' : 'opacity-80'
            }`}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070910] via-[#070910]/20 to-transparent" />
        <button
          type="button"
          onClick={() => setPreviewPlaying((p) => !p)}
          aria-label={previewPlaying ? 'توقف' : 'پخش'}
          className="absolute inset-0 flex items-center justify-center cursor-pointer group"
        >
          <motion.span
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.92 }}
            className={`w-16 h-16 rounded-full bg-dark-primary/95 text-dark-on-primary flex items-center justify-center shadow-xl transition-opacity duration-200 ${
              previewPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
            }`}
          >
            {previewPlaying ? (
              <Pause className="w-7 h-7" />
            ) : (
              <Play className="w-7 h-7 mr-[-2px]" />
            )}
          </motion.span>
        </button>

        <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#070910]/85 border border-white/15 flex items-center gap-2 font-mono text-[11px] text-dark-primary">
          <span>{tag || 'PREVIEW MODE'}</span>
          {previewPlaying && !isMuted && (
            <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
              {[0.55, 0.72, 0.48, 0.8].map((dur, idx) => (
                <span
                  key={idx}
                  className="eq-bar w-[2px] h-full rounded-full bg-dark-primary"
                  style={
                    {
                      '--eq-dur': `${dur}s`,
                      '--eq-delay': `${idx * 0.12}s`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </span>
          )}
        </div>
      </div>

      <div dir="ltr" className="px-4 py-3 bg-[#070910] flex flex-col gap-2">
        <input
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={previewProgress}
          onChange={(e) => setPreviewProgress(Number(e.target.value))}
          aria-label="خط زمان تریلر"
          className="w-full accent-dark-primary cursor-pointer"
        />
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPreviewPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 font-label text-label-sm hover:text-dark-primary cursor-pointer"
            >
              {previewPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{previewPlaying ? 'در حال پخش' : 'متوقف'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? 'وصل صدا' : 'قطع صدا'}
              className="hover:text-dark-primary cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
          <span className="font-mono text-xs text-slate-300 tabular-nums">
            {fmtTime((fallbackDurationSeconds * previewProgress) / 100)} / {fallbackDurationLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
