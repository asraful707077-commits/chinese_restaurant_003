import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Copy,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  Users,
  Utensils,
} from 'lucide-react';
import { COPY } from '../lib/i18n';
import type { Locale } from '../lib/i18n';
import type { ReviewItem } from '../types';

const HERO_IMG = '/src/assets/images/hero_dining_salon_1797610729444.jpg';
const DUCK_IMG = '/src/assets/images/dish_peking_duck_1797610728310.jpg';
const DIMSUM_IMG = '/src/assets/images/dish_dimsum_basket_1797610730242.jpg';
const NOODLE_IMG = '/src/assets/images/dish_wok_noodles_1797610728102.jpg';
const TOFU_IMG = '/src/assets/images/dish_spicy_tofu_1797610731169.jpg';

const PROMOTIONS = [
  {
    code: 'LANTERN15',
    badge: '15%',
    sub: 'OFF',
    title: 'Evening Hearth Invitation',
    description: 'Enjoy 15% off twilight tasting plates, roasted duck, and coastal seafood delivered warm to your table.',
    validity: 'Valid through June 30, 2027',
    categories: 'All dinner menus · Orders over $60',
    terms: 'Applies automatically once entered in checkout bag. Not combinable with private buyout packages.',
    shape: 'ql-vessel',
  },
  {
    code: 'FIRSTTABLE',
    badge: '$18',
    sub: 'CREDIT',
    title: 'First Online Order Privilege',
    description: 'Begin your Qinglan dining ritual with an $18 welcome credit across handcrafted dim sum and hearth signatures.',
    validity: 'Valid through March 31, 2027',
    categories: 'Online ordering · Orders over $85',
    terms: 'One redemption per guest email on orders $85 or above before tax and gratuity.',
    shape: 'ql-petal',
  },
  {
    code: 'TEAHOUSE10',
    badge: '10%',
    sub: 'OFF',
    title: 'Midday Dumpling & Tea Hour',
    description: 'Take 10% off hand-pleated soup dumplings, wok-fried noodles, and pre-Qingming Longjing pickups.',
    validity: 'Valid through September 30, 2027',
    categories: 'Dumplings, Noodles & Tea · Min $30',
    terms: 'Valid Tuesday through Sunday on pickup and courier lunch orders over $30.',
    shape: 'ql-vessel-alt',
  },
];

interface PromotionsProps {
  locale: Locale;
  copiedCode: string;
  onCopyCode: (code: string) => void;
  onExploreMenu: () => void;
}

export function PromotionsSection({ locale, copiedCode, onCopyCode, onExploreMenu }: PromotionsProps) {
  const t = COPY[locale];
  const [openTerms, setOpenTerms] = useState<string | null>(null);

  return (
    <section id="offers" className="relative py-16 sm:py-24 overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs text-[var(--ql-muted)] mb-2">{t.offersKicker}</p>
            <h2 className="font-display text-4xl sm:text-5xl font-medium leading-[1.06]">{t.offersTitle}</h2>
          </div>
          <p className="text-xs text-[var(--ql-muted)] max-w-xs">
            Copy any privilege code below and apply it inside your order bag during checkout.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {PROMOTIONS.map((promo) => {
            const copied = copiedCode === promo.code;
            const expanded = openTerms === promo.code;
            return (
              <article
                key={promo.code}
                className={`relative p-6 sm:p-7 border border-[var(--ql-border)] bg-[var(--ql-elevated)]/85 flex flex-col justify-between gap-5 overflow-hidden ${promo.shape}`}
                style={{ boxShadow: 'var(--ql-card-shadow)' }}
              >
                {/* Oversized Circular Discount Graphic */}
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="font-mono-num text-[11px] text-[var(--ql-accent)] font-medium">{promo.code}</p>
                    <h3 className="font-display text-3xl font-medium leading-tight">{promo.title}</h3>
                  </div>
                  <div className="w-20 h-20 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] shrink-0 flex flex-col items-center justify-center border-4 border-[var(--ql-bg)] shadow-md">
                    <span className="font-mono-num text-xl font-semibold leading-none">{promo.badge}</span>
                    <span className="text-[9px] tracking-[0.14em] uppercase mt-1 opacity-85">{promo.sub}</span>
                  </div>
                </div>

                <p className="text-xs text-[var(--ql-muted)] leading-relaxed">{promo.description}</p>

                <div className="space-y-1 text-[11px] text-[var(--ql-muted)] border-t border-[var(--ql-border-subtle)] pt-3.5">
                  <p><strong className="text-[var(--ql-ink)] font-medium">Applies to:</strong> {promo.categories}</p>
                  <p><strong className="text-[var(--ql-ink)] font-medium">Validity:</strong> {promo.validity}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setOpenTerms(expanded ? null : promo.code)}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--ql-muted)] hover:text-[var(--ql-ink)] self-start cursor-pointer"
                >
                  <span>Terms & conditions</span>
                  <ChevronDown className={`w-3 h-3 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {expanded && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="text-[11px] text-[var(--ql-muted)] leading-relaxed bg-[var(--ql-surface)]/70 p-3 rounded-[18px] overflow-hidden"
                    >
                      {promo.terms}
                    </motion.p>
                  )}
                </AnimatePresence>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onCopyCode(promo.code)}
                    className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[var(--ql-ink)] text-[var(--ql-bg)] text-xs font-medium hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? t.copied : t.copyCode}
                  </button>
                  <button
                    type="button"
                    onClick={onExploreMenu}
                    className="inline-flex items-center gap-1 h-10 px-4 rounded-full border border-[var(--ql-border)] text-xs font-medium hover:bg-[var(--ql-surface)] transition-colors cursor-pointer"
                  >
                    Order Now <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface ExperiencesSectionProps {
  onReserve: () => void;
  onOrder: () => void;
  onInquire: () => void;
}

const EXPERIENCES = [
  {
    id: 'courtyard',
    title: 'Courtyard & Main Salon',
    meta: '2–6 Guests · Lunch & Dinner',
    body: 'Quiet dining under sculptural amber pendants beside our rain-misted bamboo garden.',
    image: HERO_IMG,
    icon: Utensils,
    cta: 'Reserve Table',
    action: 'reserve' as const,
  },
  {
    id: 'private',
    title: 'Private Tea Room',
    meta: 'Up to 10 Guests · Bespoke Menu',
    body: 'Intimate celebration sanctuary featuring whole roasted duck carving and rare tea flights.',
    image: DUCK_IMG,
    icon: Users,
    cta: 'Inquire Privately',
    action: 'inquire' as const,
  },
  {
    id: 'hearth',
    title: "Chef's Hearth Counter",
    meta: 'Front-Row Seating · Tasting Course',
    body: 'Watch wok-hei flame and delicate plating steps from Executive Chef Mei-Lin Zhou’s pass.',
    image: TOFU_IMG,
    icon: Sparkles,
    cta: 'Book Counter',
    action: 'reserve' as const,
  },
  {
    id: 'takeaway',
    title: 'Express Pickup & Takeaway',
    meta: 'Ready in 20–25 Min',
    body: 'Hand-pleated dim sum and wok noodles packaged inside breathable insulated vessels.',
    image: DIMSUM_IMG,
    icon: ShoppingBag,
    cta: 'Order Pickup',
    action: 'order' as const,
  },
  {
    id: 'delivery',
    title: 'Mercer Courier Delivery',
    meta: 'Complimentary over $85',
    body: 'Dedicated neighborhood couriers delivering dinner across SoHo, Tribeca, and the Village.',
    image: NOODLE_IMG,
    icon: Truck,
    cta: 'Start Order',
    action: 'order' as const,
  },
  {
    id: 'catering',
    title: 'Family Banquets & Catering',
    meta: 'Events · 12–40 Guests',
    body: 'Curated multi-course celebratory feasts crafted for gallery openings, weddings, and offices.',
    image: HERO_IMG,
    icon: CalendarDays,
    cta: 'Plan an Event',
    action: 'inquire' as const,
  },
];

export function ExperiencesSection({ onReserve, onOrder, onInquire }: ExperiencesSectionProps) {
  const trigger = (action: 'reserve' | 'order' | 'inquire') => {
    if (action === 'reserve') onReserve();
    else if (action === 'order') onOrder();
    else onInquire();
  };

  return (
    <section className="py-20 sm:py-24 bg-[var(--ql-surface)]/45 theme-surface">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs text-[var(--ql-muted)] mb-2">Ways to Dine</p>
            <h2 className="font-display text-4xl sm:text-5xl font-medium leading-[1.06]">
              Crafted for Every Gathering
            </h2>
          </div>
          <p className="text-xs text-[var(--ql-muted)] max-w-xs">
            From candlelit tables for two to private tea-room banquets and doorstep dining.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {EXPERIENCES.map((exp, idx) => {
            const Icon = exp.icon;
            return (
              <article
                key={exp.id}
                className={`group flex flex-col gap-5 p-6 border border-[var(--ql-border)] bg-[var(--ql-elevated)]/80 hover:border-[var(--ql-accent)]/60 transition-all ${
                  idx % 3 === 0 ? 'ql-vessel' : idx % 3 === 1 ? 'rounded-[36px]' : 'ql-vessel-alt'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="relative w-20 h-20 rounded-full overflow-hidden shrink-0 border-2 border-[var(--ql-border)]">
                    <img src={exp.image} alt={exp.title} referrerPolicy="no-referrer" className="w-full h-full object-cover ql-photo group-hover:scale-105" />
                  </div>
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ql-accent)] font-medium">
                      <Icon className="w-3.5 h-3.5" /> {exp.meta}
                    </span>
                    <h3 className="font-display text-2xl font-medium leading-tight mt-0.5">{exp.title}</h3>
                  </div>
                </div>
                <p className="text-xs text-[var(--ql-muted)] leading-relaxed">{exp.body}</p>
                <button
                  type="button"
                  onClick={() => trigger(exp.action)}
                  className="mt-auto self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--ql-border)] text-xs font-medium hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] hover:border-[var(--ql-accent)] transition-colors cursor-pointer"
                >
                  {exp.cta} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface VoicesSectionProps {
  reviews: ReviewItem[];
  locale: Locale;
}

export function VoicesSection({ reviews, locale }: VoicesSectionProps) {
  const t = COPY[locale];
  const AVATAR_TONES = ['#275849', '#B34B2B', '#6A4E5D'];

  return (
    <section id="voices" className="py-20 sm:py-26">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 space-y-12">
        <div>
          <p className="text-xs text-[var(--ql-muted)] mb-2">{t.voicesKicker}</p>
          <h2 className="font-display text-4xl sm:text-5xl font-medium leading-[1.06]">{t.voicesTitle}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {reviews.map((rev, idx) => {
            const initials = rev.author
              .split(' ')
              .map((w) => w[0])
              .slice(0, 2)
              .join('');
            return (
              <blockquote
                key={rev.id}
                className={`p-7 border border-[var(--ql-border)] bg-[var(--ql-surface)]/55 flex flex-col justify-between gap-6 ${
                  idx === 1 ? 'ql-petal' : idx === 2 ? 'ql-vessel-alt' : 'ql-vessel'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-0.5 text-[var(--ql-secondary)]" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </span>
                  <span className="font-mono-num text-[11px] text-[var(--ql-muted)]">{rev.date}</span>
                </div>

                <p className="font-display text-2xl leading-[1.35] text-[var(--ql-ink)]">
                  “{rev.quote}”
                </p>

                <footer className="flex items-center gap-3.5 pt-4 border-t border-[var(--ql-border-subtle)]">
                  <span
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white font-display text-base font-semibold shrink-0 border-2 border-[var(--ql-elevated)] shadow-sm"
                    style={{ backgroundColor: AVATAR_TONES[idx % AVATAR_TONES.length] }}
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                  <div className="text-xs min-w-0">
                    <p className="font-semibold text-[var(--ql-ink)] truncate">
                      {rev.author} <span className="font-normal text-[var(--ql-accent)]">· Verified</span>
                    </p>
                    <p className="text-[var(--ql-muted)] truncate">{rev.role} · {rev.source}</p>
                    <p className="text-[11px] text-[var(--ql-muted)] truncate">Ordered: {rev.dishMentioned}</p>
                  </div>
                </footer>
              </blockquote>
            );
          })}
        </div>
      </div>
    </section>
  );
}
