import { useState } from 'react';
import { Check, Clock, Moon, Sun, Sunrise, Sunset } from 'lucide-react';
import { THEME_META } from '../lib/theme';
import type { ThemeMode, ThemePeriod } from '../types';

interface ThemeSelectorProps {
  mode: ThemeMode;
  activePeriod: ThemePeriod;
  onChangeMode: (next: ThemeMode) => void;
  variant?: 'inline' | 'compact';
}

const PERIOD_ICON: Record<ThemePeriod, typeof Sun> = {
  morning: Sunrise,
  afternoon: Sun,
  evening: Sunset,
  night: Moon,
};

export function ThemeSelector({ mode, activePeriod, onChangeMode, variant = 'inline' }: ThemeSelectorProps) {
  const [open, setOpen] = useState(false);

  if (variant === 'compact') {
    const ActiveIcon = PERIOD_ICON[activePeriod];
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 h-9 px-2.5 rounded-full border border-current/15 text-xs font-medium hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] hover:border-[var(--ql-accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Change time-based visual atmosphere"
          aria-expanded={open}
        >
          <ActiveIcon className="w-4 h-4" />
          <span className="hidden xl:inline">{mode === 'auto' ? 'Auto' : THEME_META[activePeriod].label}</span>
        </button>

        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <div
              className="absolute right-0 mt-2 w-64 z-50 rounded-[26px] border border-[var(--ql-border)] bg-[var(--ql-elevated)] text-[var(--ql-ink)] p-2 theme-surface overflow-hidden"
              style={{ boxShadow: 'var(--ql-card-shadow)' }}
            >
              <div className="px-3.5 py-2.5 border-b border-[var(--ql-border-subtle)]">
                <p className="text-xs font-semibold text-[var(--ql-ink)]">Atmosphere by Time</p>
                <p className="text-[11px] text-[var(--ql-muted)] mt-0.5">
                  Active: {THEME_META[activePeriod].edition}
                </p>
              </div>
              <div className="py-1 space-y-0.5">
                <button
                  type="button"
                  onClick={() => { onChangeMode('auto'); setOpen(false); }}
                  className={`w-full flex items-center justify-between px-3.5 py-2 rounded-[16px] text-left text-xs transition-colors cursor-pointer ${
                    mode === 'auto'
                      ? 'bg-[var(--ql-soft-wash)] text-[var(--ql-ink)] font-medium'
                      : 'text-[var(--ql-muted)] hover:text-[var(--ql-ink)] hover:bg-[var(--ql-surface)]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5" />
                    Auto (Local Clock)
                  </span>
                  {mode === 'auto' && <Check className="w-3.5 h-3.5 text-[var(--ql-accent)]" />}
                </button>
                {(['morning', 'afternoon', 'evening', 'night'] as ThemePeriod[]).map((p) => {
                  const Icon = PERIOD_ICON[p];
                  const meta = THEME_META[p];
                  const selected = mode === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => { onChangeMode(p); setOpen(false); }}
                      className={`w-full flex items-center justify-between px-3.5 py-2 rounded-[16px] text-left text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--ql-soft-wash)] text-[var(--ql-ink)] font-medium'
                          : 'text-[var(--ql-muted)] hover:text-[var(--ql-ink)] hover:bg-[var(--ql-surface)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-3.5 h-3.5" />
                        <span>
                          <span className="block leading-tight text-[var(--ql-ink)]">{meta.label}</span>
                          <span className="block text-[10px] text-[var(--ql-muted)]">{meta.edition} · {meta.hoursLabel}</span>
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15"
                          style={{ background: `linear-gradient(135deg, ${meta.swatchPrimary} 50%, ${meta.swatchAccent} 50%)` }}
                          aria-hidden="true"
                        />
                        {selected && <Check className="w-3.5 h-3.5 text-[var(--ql-accent)]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1 rounded-full border border-[var(--ql-border)] bg-[var(--ql-surface)]/80 p-1">
      {(['auto', 'morning', 'afternoon', 'evening', 'night'] as ThemeMode[]).map((option) => {
        const active = mode === option;
        const label = option === 'auto' ? 'Auto' : THEME_META[option].label;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChangeMode(option)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              active
                ? 'bg-[var(--ql-accent)] text-[var(--ql-accent-ink)]'
                : 'text-[var(--ql-muted)] hover:text-[var(--ql-ink)]'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
