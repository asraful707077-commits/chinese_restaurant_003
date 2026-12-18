import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Globe,
  Home,
  Menu,
  Search,
  ShoppingBag,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ThemeSelector } from './ThemeSelector';
import { DishVisual } from './DishVisual';
import { formatMoney } from '../lib/api';
import { COPY } from '../lib/i18n';
import type { Locale } from '../lib/i18n';
import type { CategoryItem, DishItem, RestaurantSettings, ThemeMode, ThemePeriod } from '../types';

interface CustomerHeaderProps {
  settings: RestaurantSettings;
  categories: CategoryItem[];
  dishes: DishItem[];
  cartCount: number;
  themeMode: ThemeMode;
  activePeriod: ThemePeriod;
  locale: Locale;
  activeSection: string;
  onChangeThemeMode: (next: ThemeMode) => void;
  onChangeLocale: (next: Locale) => void;
  onOpenSearch: () => void;
  onOpenCart: () => void;
  onOpenAccount: () => void;
  onOpenReserve: () => void;
  onOpenAdmin: () => void;
  onSelectDish: (dish: DishItem) => void;
  onSelectCategory: (categoryId: string) => void;
}

export function BrandCrest({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 40 40"
      className={className}
      fill="none"
      whileHover={{ rotate: 24, scale: 1.05 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="17" stroke="currentColor" strokeWidth="1.2" opacity="0.9" />
      <circle cx="20" cy="20" r="11" stroke="currentColor" strokeWidth="1" strokeDasharray="2.5 3.5" opacity="0.65" />
      <circle cx="20" cy="20" r="4.5" fill="var(--ql-accent)" />
      <circle cx="20" cy="9" r="1.6" fill="currentColor" opacity="0.75" />
    </motion.svg>
  );
}

export function CustomerHeader({
  settings,
  categories,
  dishes,
  cartCount,
  themeMode,
  activePeriod,
  locale,
  activeSection,
  onChangeThemeMode,
  onChangeLocale,
  onOpenSearch,
  onOpenCart,
  onOpenAccount,
  onOpenReserve,
  onOpenAdmin,
  onSelectDish,
  onSelectCategory,
}: CustomerHeaderProps) {
  const t = COPY[locale];
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const lastY = useRef(0);
  const megaTimer = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 56);
      if (y > 420 && y - lastY.current > 12 && !megaOpen && !mobileOpen) {
        setHidden(true);
      } else if (lastY.current - y > 8 || y < 120) {
        setHidden(false);
      }
      lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [megaOpen, mobileOpen]);

  const featuredForMega = dishes.filter((d) => d.image).slice(0, 3);
  const heroLight = activePeriod === 'morning';

  const navItems = [
    { id: 'top', href: '#top', label: t.navHome },
    { id: 'signature', href: '#signature', label: t.navSignatures },
    { id: 'story', href: '#story', label: t.navStory },
    { id: 'offers', href: '#offers', label: t.navOffers },
    { id: 'gallery', href: '#gallery', label: t.navGallery },
    { id: 'visit', href: '#visit', label: t.navVisit },
  ];

  const openMega = () => {
    if (megaTimer.current) window.clearTimeout(megaTimer.current);
    setMegaOpen(true);
  };
  const closeMegaDelayed = () => {
    if (megaTimer.current) window.clearTimeout(megaTimer.current);
    megaTimer.current = window.setTimeout(() => setMegaOpen(false), 160);
  };

  const pillSurfaceStyle = scrolled
    ? {
        backgroundColor: 'var(--ql-nav-scrolled)',
        borderColor: 'var(--ql-border)',
        color: 'var(--ql-ink)',
      }
    : {
        backgroundColor: heroLight ? 'rgba(245, 244, 238, 0.72)' : 'rgba(12, 20, 23, 0.42)',
        borderColor: heroLight ? 'rgba(26, 38, 33, 0.14)' : 'rgba(255, 255, 255, 0.2)',
        color: heroLight ? '#1A2621' : '#F6F0E8',
      };

  return (
    <>
      {/* Desktop & Tablet Sculpted Floating Capsule Header */}
      <motion.header
        animate={{ y: hidden ? -110 : 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-4 left-0 right-0 z-40 px-4 sm:px-6 lg:px-10 pointer-events-none"
      >
        <div
          className="max-w-[1400px] mx-auto h-16 sm:h-[68px] px-3 sm:px-5 rounded-full border ql-glass-capsule pointer-events-auto flex items-center justify-between gap-3 transition-colors duration-500"
          style={pillSurfaceStyle}
        >
          {/* Wing 1: Animated Moon-Gate Crest + Brand + Subtle Tagline */}
          <a
            href="#top"
            className="flex items-center gap-2.5 pl-1 pr-2 shrink-0 group"
            aria-label={settings.name}
          >
            <BrandCrest className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
            <div className="leading-none">
              <span className="font-display text-lg sm:text-xl font-semibold tracking-[0.14em] block whitespace-nowrap">
                {settings.name}
              </span>
              <span className="hidden xl:block text-[9px] tracking-[0.18em] uppercase opacity-70 mt-0.5 whitespace-nowrap">
                {settings.chineseMark} · Hearth & Tea
              </span>
            </div>
          </a>

          {/* Wing 2: Floating Center Navigation with Mega-Menu Trigger & Animated Indicator */}
          <nav
            className="hidden lg:flex items-center gap-1 px-1.5 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06]"
            aria-label="Primary navigation"
          >
            {navItems.slice(0, 2).map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  className="relative px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0"
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-capsule"
                      className="absolute inset-0 rounded-full bg-[var(--ql-accent)]"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className={`relative z-10 ${isActive ? 'text-[var(--ql-accent-ink)]' : 'opacity-85 hover:opacity-100'}`}>
                    {item.label}
                  </span>
                </a>
              );
            })}

            {/* Mega Menu Dropdown Trigger */}
            <div
              className="relative"
              onMouseEnter={openMega}
              onMouseLeave={closeMegaDelayed}
            >
              <button
                type="button"
                onClick={() => setMegaOpen((v) => !v)}
                aria-expanded={megaOpen}
                className="relative inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-medium rounded-full whitespace-nowrap shrink-0 cursor-pointer"
              >
                {activeSection === 'menu' && (
                  <motion.span
                    layoutId="nav-active-capsule"
                    className="absolute inset-0 rounded-full bg-[var(--ql-accent)]"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <span className={`relative z-10 inline-flex items-center gap-1 ${activeSection === 'menu' ? 'text-[var(--ql-accent-ink)]' : 'opacity-85 hover:opacity-100'}`}>
                  {t.navMenu}
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${megaOpen ? 'rotate-180' : ''}`} />
                </span>
              </button>
            </div>

            {navItems.slice(2).map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  className="relative px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0"
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-capsule"
                      className="absolute inset-0 rounded-full bg-[var(--ql-accent)]"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className={`relative z-10 ${isActive ? 'text-[var(--ql-accent-ink)]' : 'opacity-85 hover:opacity-100'}`}>
                    {item.label}
                  </span>
                </a>
              );
            })}
          </nav>

          {/* Wing 3: Sculpted Circular & Capsule Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Open menu search"
              className="w-9 h-9 rounded-full flex items-center justify-center border border-current/15 hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] hover:border-[var(--ql-accent)] transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onChangeLocale(locale === 'en' ? 'zh' : 'en')}
              aria-label="Switch language"
              className="hidden sm:inline-flex items-center gap-1 h-9 px-2.5 rounded-full border border-current/15 text-[11px] font-medium hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] hover:border-[var(--ql-accent)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{locale === 'en' ? '中文' : 'EN'}</span>
            </button>

            <div className="hidden sm:block">
              <ThemeSelector
                mode={themeMode}
                activePeriod={activePeriod}
                onChangeMode={onChangeThemeMode}
                variant="compact"
              />
            </div>

            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Open guest account"
              className="hidden md:flex w-9 h-9 rounded-full items-center justify-center border border-current/15 hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] hover:border-[var(--ql-accent)] transition-colors cursor-pointer shrink-0"
            >
              <User className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Open shopping bag"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-current/20 text-xs font-medium hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] hover:border-[var(--ql-accent)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="font-mono-num">{cartCount}</span>
            </button>

            <button
              type="button"
              onClick={onOpenReserve}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 sm:px-5 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] text-xs font-semibold hover:bg-[var(--ql-accent-hover)] transition-all hover:scale-[1.02] cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{t.reserveBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center border border-current/20 cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sculpted Interactive Mega Menu */}
        <AnimatePresence>
          {megaOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onMouseEnter={openMega}
              onMouseLeave={closeMegaDelayed}
              className="hidden lg:block max-w-[1160px] mx-auto mt-3 rounded-[36px] border border-[var(--ql-border)] bg-[var(--ql-elevated)]/96 backdrop-blur-xl text-[var(--ql-ink)] p-8 pointer-events-auto"
              style={{ boxShadow: 'var(--ql-card-shadow)' }}
            >
              <div className="grid grid-cols-12 gap-8">
                <div className="col-span-7 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[var(--ql-muted)]">{t.browseCategories}</p>
                    <a
                      href="#menu"
                      onClick={() => { onSelectCategory('all'); setMegaOpen(false); }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ql-accent)] hover:underline"
                    >
                      {t.viewAll} <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          onSelectCategory(cat.id);
                          setMegaOpen(false);
                          document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="group text-left px-3.5 py-2.5 rounded-[18px] hover:bg-[var(--ql-soft-wash)] transition-colors cursor-pointer"
                      >
                        <span className="block text-xs font-medium text-[var(--ql-ink)] group-hover:text-[var(--ql-accent)] transition-colors truncate">
                          {cat.name}
                        </span>
                        <span className="block text-[10px] text-[var(--ql-muted)] mt-0.5">{cat.chineseName}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="col-span-5 pl-6 border-l border-[var(--ql-border-subtle)] space-y-4">
                  <p className="text-xs font-semibold text-[var(--ql-muted)]">{t.featuredPlates}</p>
                  <div className="space-y-3">
                    {featuredForMega.map((dish) => (
                      <button
                        key={dish.id}
                        type="button"
                        onClick={() => { setMegaOpen(false); onSelectDish(dish); }}
                        className="w-full flex items-center gap-4 p-2 rounded-[24px] hover:bg-[var(--ql-surface)] transition-colors text-left cursor-pointer group"
                      >
                        <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-[var(--ql-border-subtle)]">
                          <DishVisual dish={dish} aspectClass="w-full h-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-lg font-medium leading-tight group-hover:text-[var(--ql-accent)] truncate">
                            {dish.name}
                          </p>
                          <p className="text-[11px] text-[var(--ql-muted)] mt-0.5 truncate">
                            {dish.chineseName} · <span className="font-mono-num">{formatMoney(dish.price, settings.currencySymbol)}</span>
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Mobile Floating Bottom Navigation Capsule */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 h-14 px-2 rounded-full border border-[var(--ql-border)] bg-[var(--ql-elevated)]/92 text-[var(--ql-ink)] ql-glass-capsule flex items-center justify-around"
      >
        <a href="#top" className="flex flex-col items-center gap-0.5 text-[10px] font-medium px-3 py-1 rounded-full hover:text-[var(--ql-accent)]">
          <Home className="w-4 h-4" />
          <span>{t.navHome}</span>
        </a>
        <a href="#menu" className="flex flex-col items-center gap-0.5 text-[10px] font-medium px-3 py-1 rounded-full hover:text-[var(--ql-accent)]">
          <UtensilsCrossed className="w-4 h-4" />
          <span>{t.navMenu}</span>
        </a>
        <button
          type="button"
          onClick={onOpenReserve}
          className="flex items-center justify-center w-11 h-11 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] shadow-md cursor-pointer"
          aria-label={t.reserveFull}
        >
          <CalendarDays className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onOpenCart}
          className="relative flex flex-col items-center gap-0.5 text-[10px] font-medium px-3 py-1 rounded-full cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span className="font-mono-num">{t.bag} ({cartCount})</span>
        </button>
        <button
          type="button"
          onClick={onOpenAccount}
          className="flex flex-col items-center gap-0.5 text-[10px] font-medium px-3 py-1 rounded-full cursor-pointer"
        >
          <User className="w-4 h-4" />
          <span>{t.account}</span>
        </button>
      </nav>

      {/* Full-Screen Curved Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, clipPath: 'circle(0% at 92% 4%)' }}
            animate={{ opacity: 1, clipPath: 'circle(150% at 92% 4%)' }}
            exit={{ opacity: 0, clipPath: 'circle(0% at 92% 4%)' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 bg-[var(--ql-bg)] text-[var(--ql-ink)] flex flex-col justify-between p-6 overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandCrest className="w-8 h-8" />
                <span className="font-display text-2xl tracking-[0.14em] font-semibold">{settings.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="w-10 h-10 rounded-full border border-[var(--ql-border)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex flex-col gap-3 my-8">
              {[
                { href: '#top', label: t.navHome },
                { href: '#signature', label: t.navSignatures },
                { href: '#story', label: t.navStory },
                { href: '#menu', label: t.navMenu },
                { href: '#offers', label: t.navOffers },
                { href: '#gallery', label: t.navGallery },
                { href: '#visit', label: t.navVisit },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="font-display text-4xl font-medium py-1 hover:text-[var(--ql-accent)] transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="space-y-4 border-t border-[var(--ql-border-subtle)] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <ThemeSelector
                  mode={themeMode}
                  activePeriod={activePeriod}
                  onChangeMode={onChangeThemeMode}
                  variant="inline"
                />
                <button
                  type="button"
                  onClick={() => onChangeLocale(locale === 'en' ? 'zh' : 'en')}
                  className="px-4 py-2 rounded-full border border-[var(--ql-border)] text-xs font-medium cursor-pointer"
                >
                  {locale === 'en' ? 'Switch to 中文' : 'Switch to EN'}
                </button>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setMobileOpen(false); onOpenReserve(); }}
                  className="flex-1 h-12 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] text-xs font-semibold cursor-pointer"
                >
                  {t.reserveFull}
                </button>
                <button
                  type="button"
                  onClick={() => { setMobileOpen(false); onOpenAdmin(); }}
                  className="h-12 px-5 rounded-full border border-[var(--ql-border)] text-xs font-medium cursor-pointer"
                >
                  {t.adminStudio}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
