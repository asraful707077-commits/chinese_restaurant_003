import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Sparkles, Star } from 'lucide-react';
import { COPY } from '../lib/i18n';
import type { Locale } from '../lib/i18n';
import { formatMoney } from '../lib/api';
import type { DishItem, RestaurantSettings, ThemePeriod } from '../types';

const HERO_SALON = '/src/assets/images/hero_dining_salon_1797610729444.jpg';
const DUCK_IMG = '/src/assets/images/dish_peking_duck_1797610728310.jpg';
const DIMSUM_IMG = '/src/assets/images/dish_dimsum_basket_1797610730242.jpg';
const NOODLE_IMG = '/src/assets/images/dish_wok_noodles_1797610728102.jpg';
const TOFU_IMG = '/src/assets/images/dish_spicy_tofu_1797610731169.jpg';

const EASE = [0.16, 1, 0.3, 1] as const;

interface CircularHeroProps {
  settings: RestaurantSettings;
  dishes: DishItem[];
  activePeriod: ThemePeriod;
  locale: Locale;
  onOpenReserve: () => void;
  onSelectDish: (dish: DishItem) => void;
  onCopyPromo: (code: string) => void;
}

export function CircularHero({
  settings,
  dishes,
  activePeriod,
  locale,
  onOpenReserve,
  onSelectDish,
  onCopyPromo,
}: CircularHeroProps) {
  const t = COPY[locale];
  const duckDish = dishes.find((d) => d.id === 'dish-duck') || dishes[0];
  const xlbDish = dishes.find((d) => d.id === 'dish-jade-xlb') || dishes[1];
  const noodleDish = dishes.find((d) => d.id === 'dish-wok-noodles') || dishes[2];
  const tofuDish = dishes.find((d) => d.id === 'dish-mapo-bass') || dishes[3];
  const isLight = activePeriod === 'morning' || activePeriod === 'afternoon';

  return (
    <section
      id="top"
      className="relative min-h-[96vh] overflow-hidden flex items-center pt-28 pb-16 sm:pt-32 sm:pb-20"
      style={{ backgroundColor: 'var(--ql-bg)' }}
    >
      {/* Faint Full-Bleed Architectural Salon Backdrop with Soft Time-Aware Veil */}
      <img
        src={HERO_SALON}
        alt="Qinglan courtyard dining room"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover ql-photo opacity-22 dark:opacity-28 pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isLight
            ? 'radial-gradient(circle at 72% 48%, rgba(245,244,238,0.2) 0%, var(--ql-bg) 68%)'
            : 'radial-gradient(circle at 72% 48%, rgba(12,20,23,0.3) 0%, var(--ql-bg) 72%)',
        }}
      />

      {/* Complete Concentric Ambient Circles */}
      <div
        className="hidden lg:block absolute right-14 top-1/2 -translate-y-1/2 w-[620px] h-[620px] rounded-full border border-[var(--ql-border)] opacity-50 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="hidden lg:block absolute right-24 top-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full border border-dashed border-[var(--ql-accent)]/28 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="hidden sm:block absolute left-10 bottom-14 w-[220px] h-[220px] rounded-full bg-[var(--ql-soft-wash)] pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto w-full px-6 sm:px-10 lg:px-14 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-6 items-center">
        {/* Left Editorial Column */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="inline-flex items-center gap-3 text-xs tracking-[0.14em] uppercase text-[var(--ql-muted)]">
            <span className="w-7 h-7 rounded-full border border-[var(--ql-accent)]/45 flex items-center justify-center font-display text-sm text-[var(--ql-accent)] font-semibold">
              {settings.chineseMark.slice(0, 1)}
            </span>
            <span>{settings.tagline} · West SoHo</span>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl xl:text-[84px] font-medium leading-[0.95] tracking-tight text-balance text-[var(--ql-ink)]">
            {settings.heroHeadline}
          </h1>

          <p className="text-sm sm:text-base text-[var(--ql-muted)] leading-relaxed max-w-lg">
            {settings.heroSubheadline}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="#menu"
              className="inline-flex items-center gap-2.5 h-13 px-7 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] text-xs font-semibold tracking-wide hover:bg-[var(--ql-accent-hover)] hover:scale-[1.02] transition-all whitespace-nowrap"
            >
              <span>{t.exploreMenu}</span>
              <span className="w-6 h-6 rounded-full bg-black/15 flex items-center justify-center">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </a>
            <button
              type="button"
              onClick={onOpenReserve}
              className="h-13 px-6 rounded-full border border-[var(--ql-border)] text-xs font-medium text-[var(--ql-ink)] hover:border-[var(--ql-accent)] hover:bg-[var(--ql-surface)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.bookEvening}
            </button>
          </div>

          {/* Quiet Circular Trust Strip */}
          <div className="flex flex-wrap items-center gap-6 pt-5 border-t border-[var(--ql-border-subtle)] text-xs text-[var(--ql-muted)]">
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-full border border-[var(--ql-border)] bg-[var(--ql-elevated)] flex items-center justify-center font-mono-num text-xs font-medium text-[var(--ql-ink)]">
                4.9
              </span>
              <div>
                <p className="font-medium text-[var(--ql-ink)] flex items-center gap-1">
                  <Star className="w-3 h-3 fill-current text-[var(--ql-secondary)]" /> Guest Rating
                </p>
                <p className="text-[11px]">640+ verified dinners</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-full border border-[var(--ql-border)] bg-[var(--ql-elevated)] flex items-center justify-center font-mono-num text-xs font-medium text-[var(--ql-ink)]">
                21d
              </span>
              <div>
                <p className="font-medium text-[var(--ql-ink)]">Cedar-Aged Duck</p>
                <p className="text-[11px]">Jujube-wood hearth</p>
              </div>
            </div>
            <a
              href="#signature"
              aria-label="Scroll to signatures"
              className="ml-auto hidden sm:flex w-11 h-11 rounded-full border border-[var(--ql-border)] items-center justify-center text-[var(--ql-ink)] hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] hover:border-[var(--ql-accent)] transition-colors"
            >
              <ArrowDown className="w-4 h-4" />
            </a>
          </div>
        </motion.div>

        {/* Right Monumental Circular Composition */}
        <div className="lg:col-span-6 relative flex items-center justify-center min-h-[400px] sm:min-h-[540px]">
          {/* Rotating Circular Typography Ring */}
          <motion.svg
            viewBox="0 0 480 480"
            className="absolute w-[370px] h-[370px] sm:w-[500px] sm:h-[500px] xl:w-[560px] xl:h-[560px] pointer-events-none"
            animate={{ rotate: 360 }}
            transition={{ duration: 68, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
          >
            <defs>
              <path
                id="qlHeroTextCircle"
                d="M 240, 240 m -212, 0 a 212,212 0 1,1 424,0 a 212,212 0 1,1 -424,0"
              />
            </defs>
            <circle cx="240" cy="240" r="196" fill="none" stroke="var(--ql-border)" strokeWidth="1" />
            <circle cx="240" cy="240" r="228" fill="none" stroke="var(--ql-accent)" strokeWidth="0.6" strokeDasharray="3 8" opacity="0.45" />
            <text
              fill="var(--ql-muted)"
              fontSize="11.5"
              letterSpacing="5.2"
              className="uppercase font-sans"
              opacity="0.82"
            >
              <textPath href="#qlHeroTextCircle" startOffset="0%">
                QINGLAN · JIANGNAN HEARTH · 48 MERCER COURTYARD · SEASONAL TASTING ·
              </textPath>
            </text>
          </motion.svg>

          {/* Center Monumental Circular Dish Photo */}
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: EASE }}
            onClick={() => duckDish && onSelectDish(duckDish)}
            className="group relative z-10 w-[260px] h-[260px] sm:w-[360px] sm:h-[360px] xl:w-[400px] xl:h-[400px] rounded-full overflow-hidden border-[8px] border-[var(--ql-elevated)] cursor-pointer"
            style={{ boxShadow: '0 32px 80px -24px rgba(0, 0, 0, 0.35)' }}
            aria-label="View 21-Day Lacquered Peking Duck"
          >
            <img
              src={DUCK_IMG}
              alt="21-Day Lacquered Peking Duck centerpiece"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover ql-photo group-hover:scale-105"
            />
          </motion.button>

          {/* Overlapping Circular Promotional Seal (Top Right) */}
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.25, ease: EASE }}
            whileHover={{ scale: 1.07 }}
            onClick={() => onCopyPromo('LANTERN15')}
            className="absolute top-3 right-3 sm:top-6 sm:right-6 z-20 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] flex flex-col items-center justify-center text-center shadow-xl border-4 border-[var(--ql-bg)] cursor-pointer"
            aria-label="Copy promo code LANTERN15"
          >
            <Sparkles className="w-3.5 h-3.5 mb-0.5 opacity-85" />
            <span className="font-mono-num text-lg sm:text-xl font-semibold leading-none">-15%</span>
            <span className="text-[9px] tracking-[0.12em] uppercase mt-1 opacity-90">LANTERN15</span>
          </motion.button>

          {/* Floating Circular Thumbnail 1: Jade Soup Dumplings (Top Left) */}
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.2, ease: EASE }}
            whileHover={{ scale: 1.08, y: -4 }}
            onClick={() => xlbDish && onSelectDish(xlbDish)}
            className="hidden sm:flex absolute left-0 top-12 z-20 flex-col items-center gap-1.5 cursor-pointer"
            aria-label="View Jade Truffle Soup Dumplings"
          >
            <span className="w-24 h-24 rounded-full overflow-hidden border-4 border-[var(--ql-elevated)] shadow-lg">
              <img src={DIMSUM_IMG} alt="Jade Truffle Soup Dumplings" referrerPolicy="no-referrer" className="w-full h-full object-cover ql-photo" />
            </span>
            <span className="px-3 py-1 rounded-full bg-[var(--ql-elevated)] border border-[var(--ql-border)] text-[10px] font-medium shadow-sm whitespace-nowrap">
              Truffle XLB · {formatMoney(xlbDish?.price || 26, settings.currencySymbol).replace('.00', '')}
            </span>
          </motion.button>

          {/* Floating Circular Thumbnail 2: Wok Noodles (Bottom Left) */}
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.3, ease: EASE }}
            whileHover={{ scale: 1.08, y: -4 }}
            onClick={() => noodleDish && onSelectDish(noodleDish)}
            className="absolute left-2 sm:left-4 bottom-2 sm:bottom-8 z-20 flex flex-col items-center gap-1.5 cursor-pointer"
            aria-label="View Charred Scallion & Maitake Noodles"
          >
            <span className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-4 border-[var(--ql-elevated)] shadow-lg">
              <img src={NOODLE_IMG} alt="Charred Scallion & Maitake Noodles" referrerPolicy="no-referrer" className="w-full h-full object-cover ql-photo" />
            </span>
            <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-[var(--ql-elevated)] border border-[var(--ql-border)] text-[10px] font-medium shadow-sm whitespace-nowrap">
              Wok Noodles
            </span>
          </motion.button>

          {/* Floating Circular Thumbnail 3: Mapo Sea Bass (Bottom Right) */}
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.38, ease: EASE }}
            whileHover={{ scale: 1.08, y: -4 }}
            onClick={() => tofuDish && onSelectDish(tofuDish)}
            className="absolute right-1 sm:right-2 bottom-2 sm:bottom-10 z-20 flex flex-col items-center gap-1.5 cursor-pointer"
            aria-label="View Crispy Sea Bass & Silken Mapo Tofu"
          >
            <span className="w-20 h-20 sm:w-26 sm:h-26 rounded-full overflow-hidden border-4 border-[var(--ql-elevated)] shadow-lg">
              <img src={TOFU_IMG} alt="Crispy Sea Bass & Silken Mapo Tofu" referrerPolicy="no-referrer" className="w-full h-full object-cover ql-photo" />
            </span>
            <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-[var(--ql-elevated)] border border-[var(--ql-border)] text-[10px] font-medium shadow-sm whitespace-nowrap">
              Mapo Sea Bass
            </span>
          </motion.button>
        </div>
      </div>
    </section>
  );
}
