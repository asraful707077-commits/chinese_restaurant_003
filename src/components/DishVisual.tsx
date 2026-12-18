import { useState } from 'react';
import type { DishItem } from '../types';

const TONE_STYLES: Record<DishItem['visualTone'], { bg: string; accent: string; ink: string; ring: string }> = {
  jade: {
    bg: 'linear-gradient(145deg, #1E3831 0%, #142621 55%, #0E1B17 100%)',
    accent: '#82BBA8',
    ink: '#EAF1ED',
    ring: 'rgba(130, 187, 168, 0.24)',
  },
  copper: {
    bg: 'linear-gradient(145deg, #4B2B1E 0%, #341D14 55%, #22130D 100%)',
    accent: '#DDA077',
    ink: '#F6ECE4',
    ring: 'rgba(221, 160, 119, 0.25)',
  },
  obsidian: {
    bg: 'linear-gradient(145deg, #242629 0%, #17191C 55%, #0F1012 100%)',
    accent: '#C9B28B',
    ink: '#F0EDE6',
    ring: 'rgba(201, 178, 139, 0.22)',
  },
  sandstone: {
    bg: 'linear-gradient(145deg, #4E4337 0%, #382F26 55%, #241E18 100%)',
    accent: '#DFC7A5',
    ink: '#F6EFE6',
    ring: 'rgba(223, 199, 165, 0.25)',
  },
  plum: {
    bg: 'linear-gradient(145deg, #3C2430 0%, #2A1922 55%, #1A0F15 100%)',
    accent: '#D2A1A8',
    ink: '#F5EBF0',
    ring: 'rgba(210, 161, 168, 0.24)',
  },
};

interface DishVisualProps {
  dish: DishItem;
  className?: string;
  aspectClass?: string;
}

export function DishVisual({ dish, className = '', aspectClass = 'aspect-[4/3]' }: DishVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const tone = TONE_STYLES[dish.visualTone] || TONE_STYLES.jade;

  if (dish.image && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[var(--ql-surface)] ${aspectClass} ${className}`}>
        <img
          src={dish.image}
          alt={dish.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover ql-photo group-hover:scale-[1.04]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center p-6 text-center select-none ${aspectClass} ${className}`}
      style={{ background: tone.bg, color: tone.ink }}
      role="img"
      aria-label={dish.name}
    >
      <svg
        viewBox="0 0 220 165"
        className="absolute inset-0 h-full w-full opacity-80 pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle cx="110" cy="82.5" r="56" fill="none" stroke={tone.ring} strokeWidth="0.9" />
        <circle cx="110" cy="82.5" r="46" fill="none" stroke={tone.ring} strokeWidth="0.6" strokeDasharray="3 5" />
        <line x1="22" y1="82.5" x2="46" y2="82.5" stroke={tone.ring} strokeWidth="0.7" />
        <line x1="174" y1="82.5" x2="198" y2="82.5" stroke={tone.ring} strokeWidth="0.7" />
      </svg>
      <div className="relative z-10 flex flex-col items-center gap-2">
        <span
          className="font-display text-3xl sm:text-4xl font-medium tracking-[0.18em] leading-none"
          style={{ color: tone.accent }}
        >
          {dish.chineseName || '清岚'}
        </span>
        <span className="h-px w-8 opacity-40" style={{ backgroundColor: tone.accent }} />
        <span className="text-[11px] tracking-[0.16em] uppercase opacity-75 max-w-[180px] leading-relaxed">
          {dish.dietary[0] || (dish.chefSpecial ? "Chef's Selection" : 'House Plate')}
        </span>
      </div>
    </div>
  );
}
