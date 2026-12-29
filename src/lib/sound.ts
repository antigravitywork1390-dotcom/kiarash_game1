export type UiSoundKind = 'click' | 'toggle' | 'bookmark' | 'vote' | 'chime' | 'success';

const SOUND_STORAGE_KEY = 'gw_sound_enabled_v1';

let audioCtx: AudioContext | null = null;

export function isSoundEnabled(): boolean {
  try {
    const saved = localStorage.getItem(SOUND_STORAGE_KEY);
    if (saved === '0') return false;
    if (saved === '1') return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
  delaySec = 0,
): void {
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/**
 * Plays subtle, synthesized UI micro-sounds with zero external asset fetches.
 */
export function playUiSound(kind: UiSoundKind = 'click'): void {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx) return;
  try {
    if (kind === 'click') {
      playTone(ctx, 520, 340, 0.055, 0.035, 'triangle');
    } else if (kind === 'toggle') {
      playTone(ctx, 420, 640, 0.08, 0.04, 'sine');
    } else if (kind === 'bookmark') {
      playTone(ctx, 587, 880, 0.11, 0.045, 'triangle');
      playTone(ctx, 880, 1046, 0.13, 0.035, 'sine', 0.06);
    } else if (kind === 'vote') {
      playTone(ctx, 494, 659, 0.09, 0.045, 'triangle');
      playTone(ctx, 740, 988, 0.14, 0.04, 'sine', 0.055);
    } else if (kind === 'success') {
      playTone(ctx, 523.25, 659.25, 0.11, 0.045, 'triangle', 0);
      playTone(ctx, 659.25, 783.99, 0.12, 0.04, 'triangle', 0.07);
      playTone(ctx, 783.99, 1046.5, 0.2, 0.045, 'sine', 0.14);
    } else if (kind === 'chime') {
      playTone(ctx, 698, 1046, 0.18, 0.04, 'sine');
      playTone(ctx, 932, 1396, 0.22, 0.028, 'sine', 0.08);
    }
  } catch {
    // ignore audio errors
  }
}
