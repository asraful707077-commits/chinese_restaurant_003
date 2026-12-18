import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Award, Flame, Leaf, Sparkles } from 'lucide-react';
import { COPY } from '../lib/i18n';
import type { Locale } from '../lib/i18n';
import type { DishItem } from '../types';

const CHEF_IMG = '/src/assets/images/chef_plating_portrait_1797610731289.jpg';

const PILLARS = [
  {
    id: 'dry',
    number: '01',
    title: '21-Day Cedar Aging',
    caption: 'Jujube & applewood hearth',
    detail: 'Heritage Long Island ducks rest three full weeks inside our humidity-controlled cedar vault before roasting over aromatic orchard wood for glass-crisp skin.',
    icon: Flame,
    posClass: 'lg:top-6 lg:left-0',
  },
  {
    id: 'wok',
    number: '02',
    title: 'Live Wok-Hei Craft',
    caption: 'Seasoned carbon steel',
    detail: 'Hand-pulled noodles, mountain maitake, and winter greens meet blistering flame so every grain carries unmistakable smoky clarity without heaviness.',
    icon: Sparkles,
    posClass: 'lg:top-6 lg:right-0',
  },
  {
    id: 'tea',
    number: '03',
    title: 'Single-Origin Tea',
    caption: 'West Lake harvests',
    detail: 'Pre-Qingming Longjing and roasted Wuyi rock teas sourced directly from small family terraces, steeped to precise temperature in handmade glass vessels.',
    icon: Leaf,
    posClass: 'lg:bottom-6 lg:left-0',
  },
  {
    id: 'broth',
    number: '04',
    title: 'Double-Boiled Broth',
    caption: '12-hour clarification',
    detail: 'Soup dumplings and consommés begin with roasted heritage bones, wild matsutake, and bamboo charcoal water simmered overnight inside ceramic pots.',
    icon: Award,
    posClass: 'lg:bottom-6 lg:right-0',
  },
];

interface RadialPhilosophyProps {
  locale: Locale;
  signatureDish?: DishItem;
  onSelectDish: (dish: DishItem) => void;
}

export function RadialPhilosophy({ locale, signatureDish, onSelectDish }: RadialPhilosophyProps) {
  const t = COPY[locale];
  const [activeId, setActiveId] = useState('dry');
  const active = PILLARS.find((p) => p.id === activeId) || PILLARS[0];

  return (
    <section
      id="story"
      className="relative py-20 sm:py-28 bg-[var(--ql-surface)]/55 theme-surface overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 space-y-14">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <p className="text-xs text-[var(--ql-muted)]">{t.storyKicker}</p>
          <h2 className="font-display text-4xl sm:text-5xl font-medium leading-[1.06] text-balance">
            {t.storyTitle}
          </h2>
          <p className="text-sm text-[var(--ql-muted)] leading-relaxed">
            Explore the four circular pillars behind Executive Chef Mei-Lin Zhou’s kitchen.
          </p>
        </div>

        {/* Radial Concentric Layout */}
        <div className="relative min-h-[420px] lg:min-h-[540px] flex flex-col items-center justify-center gap-8">
          {/* Concentric Decorative Rings */}
          <div className="hidden lg:block absolute w-[540px] h-[540px] rounded-full border border-[var(--ql-border)] pointer-events-none" aria-hidden="true" />
          <div className="hidden lg:block absolute w-[430px] h-[430px] rounded-full border border-dashed border-[var(--ql-accent)]/35 pointer-events-none" aria-hidden="true" />
          <div className="hidden lg:block absolute w-[335px] h-[335px] rounded-full bg-[var(--ql-soft-wash)] pointer-events-none" aria-hidden="true" />

          {/* Central Circular Chef Portrait */}
          <div className="relative z-10 w-[260px] h-[260px] sm:w-[300px] sm:h-[300px] rounded-full overflow-hidden border-[8px] border-[var(--ql-elevated)] shadow-2xl">
            <img
              src={CHEF_IMG}
              alt="Executive Chef Mei-Lin Zhou"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top ql-photo"
            />
          </div>

          {/* Four Radial Specialty Satellites */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:block gap-4 w-full max-w-5xl lg:max-w-none lg:static">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              const selected = activeId === pillar.id;
              return (
                <motion.button
                  key={pillar.id}
                  type="button"
                  onClick={() => setActiveId(pillar.id)}
                  whileHover={{ scale: 1.03 }}
                  className={`lg:absolute ${pillar.posClass} z-20 lg:w-72 p-4 sm:p-5 rounded-[32px] border text-left transition-all cursor-pointer flex items-start gap-3.5 ${
                    selected
                      ? 'bg-[var(--ql-elevated)] border-[var(--ql-accent)] shadow-lg'
                      : 'bg-[var(--ql-elevated)]/72 border-[var(--ql-border)] hover:border-[var(--ql-accent)]/50'
                  }`}
                >
                  <span
                    className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center transition-colors ${
                      selected
                        ? 'bg-[var(--ql-accent)] text-[var(--ql-accent-ink)]'
                        : 'bg-[var(--ql-soft-wash)] text-[var(--ql-accent)]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono-num text-[10px] text-[var(--ql-muted)]">{pillar.number} · {pillar.caption}</p>
                    <h3 className="font-display text-xl font-medium leading-tight mt-0.5">{pillar.title}</h3>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Active Pillar Narrative + Dedicated Chef Profile Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-4">
          <div className="lg:col-span-5 p-7 rounded-[36px] border border-[var(--ql-border)] bg-[var(--ql-elevated)] flex flex-col justify-between gap-4">
            <div>
              <p className="font-mono-num text-xs text-[var(--ql-accent)]">{active.number} · Selected Craft Principle</p>
              <h3 className="font-display text-3xl font-medium mt-1">{active.title}</h3>
              <p className="text-sm text-[var(--ql-muted)] leading-relaxed mt-3">{active.detail}</p>
            </div>
            <p className="text-[11px] text-[var(--ql-muted)]">Click any surrounding circle above to inspect each culinary pillar.</p>
          </div>

          <div className="lg:col-span-7 p-7 ql-vessel border border-[var(--ql-border)] bg-[var(--ql-elevated)] flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="w-28 h-28 rounded-full overflow-hidden shrink-0 border-4 border-[var(--ql-surface)]">
              <img
                src={CHEF_IMG}
                alt="Mei-Lin Zhou portrait"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top ql-photo"
              />
            </div>
            <div className="flex-1 space-y-2">
              <p className="text-[11px] text-[var(--ql-accent)] font-medium">Executive Chef & Co-Founder · 14 Years Experience</p>
              <h3 className="font-display text-3xl font-medium leading-tight">Mei-Lin Zhou</h3>
              <p className="text-xs text-[var(--ql-muted)] leading-relaxed">
                Trained across classic Hangzhou banquet houses and Hong Kong three-star kitchens. Specializing in Jiangnan fermentation, tea-smoked roasting, and wood-fired duck.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-[11px] text-[var(--ql-muted)]">
                  Signature: <strong className="text-[var(--ql-ink)] font-medium">21-Day Lacquered Peking Duck</strong>
                </span>
                {signatureDish && (
                  <button
                    type="button"
                    onClick={() => onSelectDish(signatureDish)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--ql-ink)] text-[var(--ql-bg)] text-xs font-medium hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] transition-colors cursor-pointer"
                  >
                    View Signature <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
