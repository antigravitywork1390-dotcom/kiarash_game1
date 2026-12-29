import { motion } from 'framer-motion';
import { BarChart3, Check } from 'lucide-react';
import type { WeeklyPollSettings } from '../lib/engagement';
import { playUiSound } from '../lib/sound';

interface WeeklyPollSectionProps {
  poll: WeeklyPollSettings;
  onVote: (optionId: string) => void;
}

export function WeeklyPollSection({ poll, onVote }: WeeklyPollSectionProps) {
  if (!poll.enabled || poll.options.length === 0) return null;

  const totalVotes = poll.options.reduce((sum, o) => sum + o.votes, 0);
  const voted = Boolean(poll.userVotedOptionId);

  return (
    <section
      id="poll"
      className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-gutter-lg pb-section"
    >
      <div className="p-6 sm:p-8 lg:p-10 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-6 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary inline-flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4" />
              <span>نظرسنجی هفتگی مخاطبان</span>
            </span>
            <h2 className="font-display text-headline-lg text-balance">{poll.question}</h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {poll.subtitle}
            </p>
          </div>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            مجموع آرا: {totalVotes.toLocaleString('fa-IR')} رأی
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {poll.options.map((opt) => {
            const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
            const isChoice = poll.userVotedOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onVote(opt.id);
                  playUiSound('vote');
                }}
                className={`relative overflow-hidden text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                  isChoice
                    ? 'border-light-primary dark:border-dark-primary bg-light-surface dark:bg-dark-surface'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface hover:border-light-primary/60 dark:hover:border-dark-primary/60'
                }`}
              >
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: voted ? `${pct}%` : '0%' }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  aria-hidden="true"
                  className={`absolute inset-y-0 right-0 pointer-events-none ${
                    isChoice
                      ? 'bg-light-primary/18 dark:bg-dark-primary/22'
                      : 'bg-light-surface-container dark:bg-dark-surface-container-high/80'
                  }`}
                />
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-title text-title-md">
                    {isChoice && (
                      <Check className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
                    )}
                    <span>{opt.label}</span>
                  </span>
                  <span className="font-mono text-label-sm tabular-nums text-light-primary dark:text-dark-primary shrink-0">
                    {voted ? `${pct.toLocaleString('fa-IR')}٪` : 'ثبت رأی'}
                  </span>
                </div>
                {voted && (
                  <span className="relative z-10 block mt-1 font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {opt.votes.toLocaleString('fa-IR')} رأی
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
