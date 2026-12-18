import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Copy, Mail, X } from 'lucide-react';
import { apiRequest, setSessionToken } from './lib/api';
import {
  applyThemeToDocument,
  detectLocalTimePeriod,
  persistThemeMode,
  readStoredThemeMode,
  THEME_META,
} from './lib/theme';
import { COPY } from './lib/i18n';
import type { Locale } from './lib/i18n';
import { CustomerHeader } from './components/CustomerHeader';
import { CircularHero } from './components/CircularHero';
import { RadialPhilosophy } from './components/RadialPhilosophy';
import { SignatureDishCard } from './components/DishCards';
import { ExperiencesSection, PromotionsSection, VoicesSection } from './components/ExperiencesAndOffers';
import { SearchOverlay } from './components/SearchOverlay';
import { ScrollProgressCircle } from './components/ScrollProgressCircle';
import { ThemeSelector } from './components/ThemeSelector';
import { DishDetailModal } from './components/DishDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { ReservationModal } from './components/ReservationModal';
import { AccountModal } from './components/AccountModal';
import { MenuSection } from './components/MenuSection';
import { AdminDashboard } from './components/admin/AdminDashboard';
import type {
  BootstrapPayload,
  CartEntry,
  DishItem,
  OrderRecord,
  ReservationRecord,
  ThemeMode,
  ThemePeriod,
  UserProfile,
  HomepageSectionConfig,
} from './types';

function safeHref(url?: string): string {
  const val = (url || '').trim();
  if (!val) return '#menu';
  if (val.startsWith('#') || val.startsWith('/') || val.startsWith('https://') || val.startsWith('http://')) {
    return val;
  }
  return '#';
}

function parseHashRoute(): { view: 'storefront' | 'admin' | 'page'; pageSlug?: string } {
  const hash = window.location.hash;
  if (hash === '#/admin') return { view: 'admin' };
  if (hash.startsWith('#/page/')) {
    const slug = decodeURIComponent(hash.slice('#/page/'.length)).trim();
    if (slug) return { view: 'page', pageSlug: slug };
  }
  return { view: 'storefront' };
}

const HERO_IMAGE = '/src/assets/images/hero_dining_salon_1797610729444.jpg';
const DIMSUM_IMAGE = '/src/assets/images/dish_dimsum_basket_1797610730242.jpg';
const NOODLE_IMAGE = '/src/assets/images/dish_wok_noodles_1797610728102.jpg';
const TOFU_IMAGE = '/src/assets/images/dish_spicy_tofu_1797610731169.jpg';
const DUCK_IMAGE = '/src/assets/images/dish_peking_duck_1797610728310.jpg';

export default function App() {
  const [route, setRoute] = useState<{ view: 'storefront' | 'admin' | 'page'; pageSlug?: string }>(() =>
    parseHashRoute()
  );
  const view = route.view;

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => readStoredThemeMode());
  const [activePeriod, setActivePeriod] = useState<ThemePeriod>(() => {
    const stored = readStoredThemeMode();
    return stored === 'auto' ? detectLocalTimePeriod() : stored;
  });
  const [locale, setLocale] = useState<Locale>('en');
  const [activeSection, setActiveSection] = useState('top');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [loadError, setLoadError] = useState('');
  const [user, setUser] = useState<UserProfile | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedDish, setSelectedDish] = useState<DishItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [toast, setToast] = useState('');

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactBusy, setContactBusy] = useState(false);
  const [contactNotice, setContactNotice] = useState('');

  const [popupOpen, setPopupOpen] = useState(false);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterBusy, setNewsletterBusy] = useState(false);
  const [newsletterNotice, setNewsletterNotice] = useState('');

  const t = COPY[locale];
  const cmsConfig = bootstrap?.websiteConfig;
  const cmsDesign = cmsConfig?.design;

  // Auto local-time theme engine (connected to published CMS design & schedule)
  useEffect(() => {
    const resolve = () => {
      const nextPeriod =
        themeMode === 'auto'
          ? detectLocalTimePeriod(new Date(), cmsDesign?.themeSchedule)
          : themeMode;
      setActivePeriod(nextPeriod);
      applyThemeToDocument(nextPeriod, cmsDesign);
    };
    resolve();
    const interval = window.setInterval(resolve, 60_000);
    window.addEventListener('focus', resolve);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', resolve);
    };
  }, [themeMode, cmsDesign]);

  // Sync document SEO metadata from published CMS config
  useEffect(() => {
    if (cmsConfig?.seo?.defaultTitle) {
      document.title = cmsConfig.seo.defaultTitle;
    }
    if (cmsConfig?.seo?.defaultDescription) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', cmsConfig.seo.defaultDescription);
    }
  }, [cmsConfig?.seo?.defaultTitle, cmsConfig?.seo?.defaultDescription]);

  // CMS Welcome Popup trigger
  useEffect(() => {
    const popup = cmsConfig?.popup;
    if (!popup?.enabled || popupDismissed || view !== 'storefront') return;
    const delayMs = Math.max(0, (popup.delaySeconds ?? 4) * 1000);
    const timer = window.setTimeout(() => setPopupOpen(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [cmsConfig?.popup, popupDismissed, view]);

  const handleChangeThemeMode = (next: ThemeMode) => {
    setThemeMode(next);
    persistThemeMode(next);
    const resolved =
      next === 'auto' ? detectLocalTimePeriod(new Date(), cmsDesign?.themeSchedule) : next;
    setActivePeriod(resolved);
    applyThemeToDocument(resolved, cmsDesign);
  };

  // Scroll-spy for floating header active capsule
  useEffect(() => {
    if (view !== 'storefront') return;
    const ids = ['top', 'signature', 'story', 'offers', 'menu', 'gallery', 'visit'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target?.id) setActiveSection(visible.target.id);
      },
      { rootMargin: '-30% 0px -55% 0px' }
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [view, bootstrap]);

  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 2600);
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await apiRequest<BootstrapPayload>('/api/bootstrap');
      setBootstrap(data);
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to Qinglan server.');
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const handleAuthSuccess = (token: string, nextUser: UserProfile) => {
    setSessionToken(token);
    setUser(nextUser);
    showToast(`Welcome, ${nextUser.name}`);
  };

  const handleLogout = () => {
    setSessionToken(null);
    setUser(null);
    showToast('Signed out');
  };

  const openAdmin = () => {
    window.location.hash = '#/admin';
    setRoute({ view: 'admin' });
    window.scrollTo({ top: 0 });
  };

  const exitAdmin = () => {
    window.location.hash = '';
    setRoute({ view: 'storefront' });
    window.scrollTo({ top: 0 });
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterBusy(true);
    setNewsletterNotice('');
    try {
      await apiRequest('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      setNewsletterEmail('');
      setNewsletterNotice('Subscribed — welcome to our seasonal table letters.');
    } catch (err) {
      setNewsletterNotice(err instanceof Error ? err.message : 'Unable to subscribe.');
    } finally {
      setNewsletterBusy(false);
    }
  };

  const handleAddToCart = (
    dish: DishItem,
    quantity: number,
    selectedOptionIds: string[],
    selectedLabels: { groupName: string; label: string; priceDelta: number }[],
    unitPrice: number,
    notes: string
  ) => {
    const key = `${dish.id}:${[...selectedOptionIds].sort().join(',')}:${notes}`;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const clone = [...prev];
        clone[idx] = { ...clone[idx], quantity: clone[idx].quantity + quantity };
        return clone;
      }
      return [...prev, { key, dish, quantity, selectedOptionIds, selectedLabels, unitPrice, notes }];
    });
    showToast(`Added ${dish.name} to bag`);
  };

  const handleQuickAdd = (dish: DishItem) => {
    handleAddToCart(dish, 1, [], [], dish.price, '');
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const handleToggleFavorite = async (dishId: string) => {
    if (!user) {
      setAccountOpen(true);
      showToast('Sign in to save favorite dishes');
      return;
    }
    const exists = user.favoriteDishIds.includes(dishId);
    const nextIds = exists
      ? user.favoriteDishIds.filter((id) => id !== dishId)
      : [...user.favoriteDishIds, dishId];
    if (user.id === 'env-admin') {
      setUser({ ...user, favoriteDishIds: nextIds });
      return;
    }
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/account/profile', {
        method: 'PATCH',
        body: JSON.stringify({ favoriteDishIds: nextIds }),
      });
      setUser(res.user);
      showToast(exists ? 'Removed from favorites' : 'Saved to favorites');
    } catch {
      showToast('Could not update favorites');
    }
  };

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    showToast(`Copied code ${code}`);
    window.setTimeout(() => setCopiedCode((p) => (p === code ? '' : p)), 2000);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactBusy(true);
    setContactNotice('');
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          subject: contactSubject,
          message: contactMessage,
        }),
      });
      setContactName('');
      setContactEmail('');
      setContactSubject('');
      setContactMessage('');
      setContactNotice('Thank you — our concierge team has received your inquiry.');
    } catch (err) {
      setContactNotice(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setContactBusy(false);
    }
  };

  const cartCount = cart.reduce((sum, entry) => sum + entry.quantity, 0);

  if (!bootstrap) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--ql-bg)] text-[var(--ql-ink)] px-6 text-center">
        <div className="w-24 h-24 rounded-full border border-dashed border-[var(--ql-accent)] flex items-center justify-center mb-5">
          <span className="font-display text-3xl text-[var(--ql-accent)]">清</span>
        </div>
        <span className="font-display text-4xl tracking-[0.14em] font-medium">QINGLAN</span>
        <p className="text-xs text-[var(--ql-muted)] mt-2">
          {loadError || 'Preparing seasonal dining room...'}
        </p>
        {loadError && (
          <button
            type="button"
            onClick={loadBootstrap}
            className="mt-4 px-5 py-2.5 rounded-full text-xs border border-[var(--ql-border)] hover:bg-[var(--ql-surface)] cursor-pointer"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  const { settings, categories, dishes, reviews, zones } = bootstrap;

  const effectiveSettings = {
    ...settings,
    name: cmsConfig?.header?.brandName?.trim() || settings.name,
    tagline: cmsConfig?.header?.tagline?.trim() || settings.tagline,
  };

  if (view === 'admin') {
    return (
      <MotionConfig reducedMotion="user">
        <AdminDashboard
          user={user}
          settings={settings}
          categories={categories}
          dishes={dishes}
          onAuthChange={(nextUser) => setUser(nextUser)}
          onPublicDataRefresh={loadBootstrap}
          onBackToStorefront={exitAdmin}
        />
      </MotionConfig>
    );
  }

  if (view === 'page') {
    const activePage = cmsConfig?.pages?.find(
      (p) => p.slug === route.pageSlug && p.published && p.visible
    );
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[var(--ql-bg)] text-[var(--ql-ink)] theme-surface pb-20 md:pb-0">
          {cmsConfig?.header?.showHeader !== false && (
            <CustomerHeader
              settings={effectiveSettings}
              categories={categories}
              dishes={dishes}
              cartCount={cartCount}
              themeMode={themeMode}
              activePeriod={activePeriod}
              locale={locale}
              activeSection=""
              onChangeThemeMode={handleChangeThemeMode}
              onChangeLocale={setLocale}
              onOpenSearch={() => setSearchOpen(true)}
              onOpenCart={() => setCartOpen(true)}
              onOpenAccount={() => setAccountOpen(true)}
              onOpenReserve={() => setReserveOpen(true)}
              onOpenAdmin={openAdmin}
              onSelectDish={setSelectedDish}
              onSelectCategory={setSelectedCategory}
            />
          )}
          <main className="pt-32 pb-24 max-w-[1100px] mx-auto px-6 sm:px-10">
            <button
              type="button"
              onClick={exitAdmin}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--ql-border)] text-xs font-medium hover:bg-[var(--ql-surface)] transition-colors cursor-pointer mb-8"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
            </button>
            {activePage ? (
              <article className="space-y-10">
                <header className="space-y-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-[var(--ql-muted)]">
                    {activePage.title}
                  </p>
                  <h1 className="font-display text-4xl sm:text-6xl font-medium leading-[1.05]">
                    {activePage.heroHeading || activePage.title}
                  </h1>
                  {activePage.heroSubheading && (
                    <p className="text-base text-[var(--ql-muted)] max-w-2xl leading-relaxed">
                      {activePage.heroSubheading}
                    </p>
                  )}
                </header>
                <div className="space-y-8">
                  {activePage.blocks.map((block) => (
                    <div
                      key={block.id}
                      className="p-7 sm:p-10 rounded-[32px] border border-[var(--ql-border)] bg-[var(--ql-elevated)]/80 space-y-4"
                    >
                      {block.heading && (
                        <h2 className="font-display text-2xl sm:text-3xl font-medium">
                          {block.heading}
                        </h2>
                      )}
                      {block.image && (
                        <div className="overflow-hidden rounded-[24px] max-h-[380px]">
                          <img
                            src={block.image}
                            alt={block.heading}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover ql-photo"
                          />
                        </div>
                      )}
                      <p className="text-sm text-[var(--ql-muted)] leading-relaxed whitespace-pre-line">
                        {block.body}
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            ) : (
              <div className="p-12 rounded-[36px] border border-[var(--ql-border)] bg-[var(--ql-elevated)]/70 text-center space-y-4">
                <h1 className="font-display text-4xl font-medium">Page Not Found</h1>
                <p className="text-sm text-[var(--ql-muted)]">
                  This page is unpublished or does not exist.
                </p>
              </div>
            )}
          </main>
        </div>
      </MotionConfig>
    );
  }

  const signatureDishes = dishes.filter((d) => d.featured && d.image).slice(0, 3);
  const duckDish = dishes.find((d) => d.id === 'dish-duck') || signatureDishes[0];
  const currentMeta = THEME_META[activePeriod];

  const defaultSections: HomepageSectionConfig[] = [
    { id: 'sec-hero', type: 'hero', title: '', subtitle: '', body: '', ctaText: '', ctaHref: '#menu', backgroundStyle: 'default', layoutVariant: 'circular', visible: true },
    { id: 'sec-atmo', type: 'atmosphere', title: '', subtitle: '', body: '', ctaText: '', ctaHref: '', backgroundStyle: 'default', layoutVariant: 'circular', visible: true },
    { id: 'sec-sig', type: 'signature', title: '', subtitle: '', body: '', ctaText: '', ctaHref: '#menu', backgroundStyle: 'default', layoutVariant: 'circular', visible: true },
    { id: 'sec-phil', type: 'radial_philosophy', title: '', subtitle: '', body: '', ctaText: '', ctaHref: '', backgroundStyle: 'default', layoutVariant: 'circular', visible: true },
    { id: 'sec-promo', type: 'promo_banner', title: '', subtitle: '', body: '', ctaText: '', ctaHref: '#menu', backgroundStyle: 'default', layoutVariant: 'circular', visible: true },
    { id: 'sec-menu', type: 'menu_explorer', title: '', subtitle: '', body: '', ctaText: '', ctaHref: '', backgroundStyle: 'default', layoutVariant: 'circular', visible: true },
    { id: 'sec-exp', type: 'experiences', title: '', subtitle: '', body: '', ctaText: '', ctaHref: '', backgroundStyle: 'default', layoutVariant: 'circular', visible: true },
    { id: 'sec-gal', type: 'gallery', title: '', subtitle: '', body: '', ctaText: '', ctaHref: '', backgroundStyle: 'default', layoutVariant: 'circular', visible: true },
    { id: 'sec-rev', type: 'testimonials', title: '', subtitle: '', body: '', ctaText: '', ctaHref: '', backgroundStyle: 'default', layoutVariant: 'circular', visible: true },
    { id: 'sec-contact', type: 'contact', title: '', subtitle: '', body: '', ctaText: '', ctaHref: '', backgroundStyle: 'surface', layoutVariant: 'editorial', visible: true },
  ];

  const orderedSections =
    cmsConfig?.homepageSections && cmsConfig.homepageSections.length > 0
      ? cmsConfig.homepageSections.filter((s) => s.visible)
      : defaultSections;

  const renderSection = (sec: HomepageSectionConfig) => {
    switch (sec.type) {
      case 'hero':
        return (
          <CircularHero
            key={sec.id}
            settings={effectiveSettings}
            dishes={dishes}
            activePeriod={activePeriod}
            locale={locale}
            onOpenReserve={() => setReserveOpen(true)}
            onSelectDish={setSelectedDish}
            onCopyPromo={handleCopyCoupon}
          />
        );
      case 'atmosphere':
        return (
          <section key={sec.id} className="py-5">
            <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14">
              <div className="px-6 py-4 rounded-full border border-[var(--ql-border)] bg-[var(--ql-surface)]/75 theme-surface flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-0.5 text-center lg:text-left">
                  <p className="text-xs font-semibold text-[var(--ql-ink)]">
                    Atmosphere: {cmsDesign?.themes?.[activePeriod]?.edition || currentMeta.edition} ({currentMeta.hoursLabel})
                  </p>
                  <p className="text-[11px] text-[var(--ql-muted)]">{currentMeta.moodLine}</p>
                </div>
                <div className="flex justify-center">
                  <ThemeSelector
                    mode={themeMode}
                    activePeriod={activePeriod}
                    onChangeMode={handleChangeThemeMode}
                    variant="inline"
                  />
                </div>
              </div>
            </div>
          </section>
        );
      case 'signature':
        return (
          <section key={sec.id} id="signature" className="relative py-20 sm:py-26 overflow-hidden">
            <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 space-y-12">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[var(--ql-muted)] mb-2">{sec.subtitle || t.sigKicker}</p>
                  <h2 className="font-display text-4xl sm:text-5xl font-medium leading-[1.06] text-balance">
                    {sec.title || t.sigTitle}
                  </h2>
                </div>
                <a
                  href={safeHref(sec.ctaHref || '#menu')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[var(--ql-border)] text-xs font-medium hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] hover:border-[var(--ql-accent)] transition-colors whitespace-nowrap self-start sm:self-auto"
                >
                  {sec.ctaText || `${t.viewAll} (${dishes.length})`} <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {signatureDishes.map((dish) => (
                  <SignatureDishCard
                    key={dish.id}
                    dish={dish}
                    category={categories.find((c) => c.id === dish.categoryId)}
                    currencySymbol={effectiveSettings.currencySymbol}
                    isFavorite={(user?.favoriteDishIds || []).includes(dish.id)}
                    onToggleFavorite={handleToggleFavorite}
                    onSelectDish={setSelectedDish}
                    onQuickAdd={handleQuickAdd}
                  />
                ))}
              </div>
            </div>
          </section>
        );
      case 'radial_philosophy':
        return (
          <RadialPhilosophy
            key={sec.id}
            locale={locale}
            signatureDish={duckDish}
            onSelectDish={setSelectedDish}
          />
        );
      case 'promo_banner':
        return (
          <PromotionsSection
            key={sec.id}
            locale={locale}
            copiedCode={copiedCode}
            onCopyCode={handleCopyCoupon}
            onExploreMenu={() => document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' })}
          />
        );
      case 'menu_explorer':
        return (
          <MenuSection
            key={sec.id}
            categories={categories}
            dishes={dishes}
            currencySymbol={effectiveSettings.currencySymbol}
            favoriteIds={user?.favoriteDishIds || []}
            selectedCategory={selectedCategory}
            onChangeCategory={setSelectedCategory}
            onToggleFavorite={handleToggleFavorite}
            onSelectDish={setSelectedDish}
            onQuickAdd={handleQuickAdd}
          />
        );
      case 'experiences':
        return (
          <ExperiencesSection
            key={sec.id}
            onReserve={() => setReserveOpen(true)}
            onOrder={() => document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' })}
            onInquire={() => document.getElementById('visit')?.scrollIntoView({ behavior: 'smooth' })}
          />
        );
      case 'gallery':
        return (
          <section key={sec.id} id="gallery" className="py-20 sm:py-28">
            <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 space-y-12">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[var(--ql-muted)] mb-2">{sec.subtitle || t.galleryKicker}</p>
                  <h2 className="font-display text-4xl sm:text-5xl font-medium leading-[1.06]">
                    {sec.title || t.galleryTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReserveOpen(true)}
                  className="px-6 py-3 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] text-xs font-semibold hover:bg-[var(--ql-accent-hover)] transition-colors cursor-pointer self-start sm:self-auto"
                >
                  {sec.ctaText || t.reserveFull}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <figure className="md:col-span-5 group relative overflow-hidden rounded-[40px] aspect-[4/5]">
                  <img src={HERO_IMAGE} alt="Bamboo courtyard view" referrerPolicy="no-referrer" className="w-full h-full object-cover ql-photo group-hover:scale-105" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/75 via-black/30 to-transparent text-white">
                    <p className="font-display text-2xl">Rain-Misted Bamboo Courtyard</p>
                    <p className="text-xs opacity-80">Fluted walnut screens & celadon stoneware</p>
                  </figcaption>
                </figure>

                <div className="md:col-span-3 flex flex-col gap-6">
                  <figure className="group relative overflow-hidden rounded-full aspect-square border-4 border-[var(--ql-elevated)] shadow-lg">
                    <img src={DIMSUM_IMAGE} alt="Steaming jade dumplings" referrerPolicy="no-referrer" className="w-full h-full object-cover ql-photo group-hover:scale-105" />
                    <figcaption className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-4 text-center text-white">
                      <span className="font-display text-xl leading-tight">Morning Dim Sum Service</span>
                    </figcaption>
                  </figure>
                  <figure className="group relative overflow-hidden ql-vessel aspect-[4/3]">
                    <img src={NOODLE_IMAGE} alt="Wok-fried maitake noodles" referrerPolicy="no-referrer" className="w-full h-full object-cover ql-photo group-hover:scale-105" />
                    <figcaption className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/75 to-transparent text-white">
                      <span className="text-xs font-medium">Hand-Pulled Wok Noodles</span>
                    </figcaption>
                  </figure>
                </div>

                <div className="md:col-span-4 flex flex-col gap-6">
                  <figure className="group relative overflow-hidden ql-pebble aspect-square">
                    <img src={TOFU_IMAGE} alt="Crispy sea bass and silken mapo tofu" referrerPolicy="no-referrer" className="w-full h-full object-cover ql-photo group-hover:scale-105" />
                    <figcaption className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-6 text-center text-white">
                      <span className="font-display text-2xl leading-tight">Crispy Sea Bass & Mapo Tofu</span>
                    </figcaption>
                  </figure>
                  <figure className="group relative overflow-hidden rounded-full h-44 w-full">
                    <img src={DUCK_IMAGE} alt="Lacquered Peking duck" referrerPolicy="no-referrer" className="w-full h-full object-cover ql-photo group-hover:scale-105" />
                    <figcaption className="absolute inset-x-0 bottom-0 p-4 text-center bg-gradient-to-t from-black/70 to-transparent text-white">
                      <span className="text-xs font-medium">21-Day Wood-Fired Duck</span>
                    </figcaption>
                  </figure>
                </div>
              </div>
            </div>
          </section>
        );
      case 'testimonials':
        return <VoicesSection key={sec.id} reviews={reviews} locale={locale} />;
      case 'newsletter':
        return (
          <section key={sec.id} className="py-16 sm:py-22">
            <div className="max-w-[960px] mx-auto px-6">
              <div className="p-8 sm:p-12 rounded-[40px] border border-[var(--ql-border)] bg-[var(--ql-surface)]/80 text-center space-y-5">
                <div className="w-12 h-12 rounded-full bg-[var(--ql-accent)]/15 text-[var(--ql-accent)] flex items-center justify-center mx-auto">
                  <Mail className="w-5 h-5" />
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-medium">
                  {sec.title || 'Seasonal Table Letters'}
                </h2>
                <p className="text-sm text-[var(--ql-muted)] max-w-lg mx-auto">
                  {sec.body || 'Receive invitations to private tea tastings, solstice menus, and courtyard releases.'}
                </p>
                <form
                  onSubmit={handleNewsletterSubmit}
                  className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto pt-2"
                >
                  <input
                    required
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full flex-1 px-5 py-3 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                  />
                  <button
                    type="submit"
                    disabled={newsletterBusy}
                    className="px-6 py-3 rounded-full text-xs font-semibold bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] hover:bg-[var(--ql-accent-hover)] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {newsletterBusy ? 'Joining...' : sec.ctaText || 'Subscribe'}
                  </button>
                </form>
                {newsletterNotice && (
                  <p className="text-xs text-[var(--ql-accent)]">{newsletterNotice}</p>
                )}
              </div>
            </div>
          </section>
        );
      case 'reservations':
        return (
          <section key={sec.id} className="py-16 sm:py-22">
            <div className="max-w-[960px] mx-auto px-6 text-center space-y-5">
              <div className="p-8 sm:p-12 rounded-[40px] border border-[var(--ql-border)] bg-[var(--ql-elevated)]/80 space-y-4">
                <h2 className="font-display text-3xl sm:text-5xl font-medium">
                  {sec.title || 'Reserve a Table'}
                </h2>
                <p className="text-sm text-[var(--ql-muted)] max-w-xl mx-auto">
                  {sec.body || 'Book seats in the Bamboo Courtyard, Main Salon, Hearth Counter, or Private Tea Room.'}
                </p>
                <button
                  type="button"
                  onClick={() => setReserveOpen(true)}
                  className="px-7 py-3 rounded-full text-xs font-semibold bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] hover:bg-[var(--ql-accent-hover)] transition-colors cursor-pointer"
                >
                  {sec.ctaText || t.reserveFull}
                </button>
              </div>
            </div>
          </section>
        );
      case 'contact':
        return (
          <section key={sec.id} id="visit" className="py-20 sm:py-28 bg-[var(--ql-surface)]/45 theme-surface">
            <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-5 space-y-8">
                <div>
                  <p className="text-xs text-[var(--ql-muted)] mb-2">{sec.subtitle || t.visitKicker}</p>
                  <h2 className="font-display text-4xl sm:text-5xl font-medium leading-[1.06]">
                    {sec.title || 'Mercer Courtyard'}
                  </h2>
                  <p className="text-sm text-[var(--ql-muted)] mt-3 leading-relaxed">
                    {effectiveSettings.address}, {effectiveSettings.city}
                  </p>
                  <p className="text-sm text-[var(--ql-muted)] mt-1">
                    {effectiveSettings.phone} · {effectiveSettings.email}
                  </p>
                </div>

                <div className="rounded-[28px] border border-[var(--ql-border)] bg-[var(--ql-elevated)]/70 p-5 divide-y divide-[var(--ql-border-subtle)]">
                  {effectiveSettings.hours.map((h) => (
                    <div key={h.dayLabel} className="py-3 flex items-start justify-between gap-4 text-xs">
                      <span className="font-medium text-[var(--ql-ink)]">{h.dayLabel}</span>
                      <div className="text-right text-[var(--ql-muted)] tabular-nums">
                        <p>{h.lunch}</p>
                        <p>{h.dinner}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="p-7 sm:p-9 rounded-[36px] border border-[var(--ql-border)] bg-[var(--ql-elevated)]/85">
                  <h3 className="font-display text-3xl font-medium">{t.privateTitle}</h3>
                  <p className="text-xs text-[var(--ql-muted)] mt-2 mb-6 leading-relaxed max-w-xl">
                    Inquire about Private Tea Room buyouts for up to 10 guests, bespoke tea flights, dietary menus, or media requests.
                  </p>

                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        required
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Your name"
                        className="w-full px-5 py-3 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                      />
                      <input
                        required
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="Email address"
                        className="w-full px-5 py-3 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                      />
                    </div>
                    <input
                      required
                      type="text"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder="Subject (e.g. Private Tea Room Dinner)"
                      className="w-full px-5 py-3 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                    />
                    <textarea
                      required
                      rows={4}
                      minLength={10}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Share preferred date, party size, or questions..."
                      className="w-full px-5 py-3.5 rounded-[24px] text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                    />
                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="submit"
                        disabled={contactBusy}
                        className="px-7 py-3 rounded-full text-xs font-semibold bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] hover:bg-[var(--ql-accent-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {contactBusy ? 'Sending...' : t.sendInquiry}
                      </button>
                      {contactNotice && <p className="text-xs text-[var(--ql-accent)]">{contactNotice}</p>}
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--ql-bg)] text-[var(--ql-ink)] theme-surface pb-20 md:pb-0">
        {/* Floating Glassmorphism Capsule Header + Mega Menu + Mobile Bottom Dock */}
        {cmsConfig?.header?.showHeader !== false && (
          <CustomerHeader
            settings={effectiveSettings}
            categories={categories}
            dishes={dishes}
            cartCount={cartCount}
            themeMode={themeMode}
            activePeriod={activePeriod}
            locale={locale}
            activeSection={activeSection}
            onChangeThemeMode={handleChangeThemeMode}
            onChangeLocale={setLocale}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenCart={() => setCartOpen(true)}
            onOpenAccount={() => setAccountOpen(true)}
            onOpenReserve={() => setReserveOpen(true)}
            onOpenAdmin={openAdmin}
            onSelectDish={setSelectedDish}
            onSelectCategory={setSelectedCategory}
          />
        )}

        <main>{orderedSections.map(renderSection)}</main>

        {/* Rounded Editorial Footer connected to CMS */}
        <footer className="py-10 px-6 sm:px-10 lg:px-14">
          <div className="max-w-[1440px] mx-auto px-7 py-8 rounded-[36px] border border-[var(--ql-border)] bg-[var(--ql-surface)]/75 theme-surface space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8">
              <div className="space-y-2 max-w-sm">
                <p className="font-display text-2xl tracking-[0.14em] font-semibold">
                  {effectiveSettings.name}{' '}
                  <span className="font-normal opacity-60 ml-1">{effectiveSettings.chineseMark}</span>
                </p>
                {cmsConfig?.footer?.description && (
                  <p className="text-xs text-[var(--ql-muted)] leading-relaxed">
                    {cmsConfig.footer.description}
                  </p>
                )}
              </div>

              {cmsConfig?.footer?.newsletterEnabled && (
                <form onSubmit={handleNewsletterSubmit} className="w-full max-w-sm space-y-2">
                  <p className="text-xs font-semibold text-[var(--ql-ink)]">Seasonal Newsletter</p>
                  <div className="flex items-center gap-2">
                    <input
                      required
                      type="email"
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Email for seasonal releases"
                      className="flex-1 min-w-0 px-4 py-2 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                    />
                    <button
                      type="submit"
                      disabled={newsletterBusy}
                      className="px-4 py-2 rounded-full text-xs font-semibold bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] hover:bg-[var(--ql-accent-hover)] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {newsletterBusy ? '...' : 'Join'}
                    </button>
                  </div>
                  {newsletterNotice && (
                    <p className="text-[11px] text-[var(--ql-accent)]">{newsletterNotice}</p>
                  )}
                </form>
              )}
            </div>

            {cmsConfig?.footer?.columns && cmsConfig.footer.columns.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 pt-4 border-t border-[var(--ql-border-subtle)]">
                {cmsConfig.footer.columns.map((col) => (
                  <div key={col.id} className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ql-ink)]">
                      {col.heading}
                    </p>
                    <ul className="space-y-1.5 text-xs text-[var(--ql-muted)]">
                      {col.links.map((lnk, i) => (
                        <li key={`${col.id}-${i}`}>
                          <a href={safeHref(lnk.href)} className="hover:text-[var(--ql-ink)] transition-colors">
                            {lnk.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-[var(--ql-border-subtle)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <p className="text-xs text-[var(--ql-muted)]">
                {cmsConfig?.footer?.copyright ||
                  `© ${new Date().getFullYear()} ${effectiveSettings.name}. All rights reserved.`}
              </p>
              <div className="flex flex-wrap items-center gap-5 text-xs text-[var(--ql-muted)]">
                <a href="#menu" className="hover:text-[var(--ql-ink)]">{t.navMenu}</a>
                <a href="#story" className="hover:text-[var(--ql-ink)]">{t.navStory}</a>
                <a href="#offers" className="hover:text-[var(--ql-ink)]">{t.navOffers}</a>
                <button type="button" onClick={() => setReserveOpen(true)} className="hover:text-[var(--ql-ink)] cursor-pointer">
                  {t.reserveBtn}
                </button>
                <button type="button" onClick={() => setAccountOpen(true)} className="hover:text-[var(--ql-ink)] cursor-pointer">
                  {t.account}
                </button>
                <button type="button" onClick={openAdmin} className="px-4 py-1.5 rounded-full border border-[var(--ql-border)] text-[var(--ql-ink)] hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] hover:border-[var(--ql-accent)] font-medium transition-colors cursor-pointer">
                  {t.adminStudio}
                </button>
              </div>
            </div>
          </div>
        </footer>

        <ScrollProgressCircle />

        <SearchOverlay
          open={searchOpen}
          dishes={dishes}
          categories={categories}
          currencySymbol={settings.currencySymbol}
          locale={locale}
          onClose={() => setSearchOpen(false)}
          onSelectDish={setSelectedDish}
          onQuickAdd={handleQuickAdd}
          onSelectCategory={setSelectedCategory}
        />

        <DishDetailModal
          dish={selectedDish}
          currencySymbol={settings.currencySymbol}
          isFavorite={selectedDish ? (user?.favoriteDishIds || []).includes(selectedDish.id) : false}
          onToggleFavorite={handleToggleFavorite}
          onClose={() => setSelectedDish(null)}
          onAddToCart={handleAddToCart}
        />

        <CartDrawer
          open={cartOpen}
          items={cart}
          settings={settings}
          user={user}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemove={(key) => setCart((prev) => prev.filter((i) => i.key !== key))}
          onClear={() => setCart([])}
          onOrderCreated={(ord: OrderRecord) => showToast(`Order ${ord.orderNumber} confirmed`)}
        />

        <ReservationModal
          open={reserveOpen}
          zones={zones}
          user={user}
          onClose={() => setReserveOpen(false)}
          onReserved={(r: ReservationRecord) => showToast(`Table ${r.tableLabel} confirmed (${r.confirmationCode})`)}
        />

        <AccountModal
          open={accountOpen}
          user={user}
          dishes={dishes}
          currencySymbol={settings.currencySymbol}
          onClose={() => setAccountOpen(false)}
          onAuthSuccess={handleAuthSuccess}
          onLogout={handleLogout}
          onUserUpdated={setUser}
          onOpenAdmin={openAdmin}
          onSelectDish={setSelectedDish}
        />

        {/* CMS Welcome Popup */}
        <AnimatePresence>
          {popupOpen && cmsConfig?.popup && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-6"
              onClick={() => {
                setPopupOpen(false);
                setPopupDismissed(true);
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 12 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-md p-8 sm:p-10 rounded-[40px] border border-[var(--ql-border)] bg-[var(--ql-elevated)] text-center space-y-5 shadow-2xl"
              >
                <button
                  type="button"
                  aria-label="Close popup"
                  onClick={() => {
                    setPopupOpen(false);
                    setPopupDismissed(true);
                  }}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full border border-[var(--ql-border)] flex items-center justify-center hover:bg-[var(--ql-surface)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="w-16 h-16 rounded-full border border-dashed border-[var(--ql-accent)] flex items-center justify-center mx-auto">
                  <span className="font-display text-2xl text-[var(--ql-accent)]">
                    {effectiveSettings.chineseMark}
                  </span>
                </div>
                <h3 className="font-display text-3xl font-medium">{cmsConfig.popup.title}</h3>
                <p className="text-sm text-[var(--ql-muted)] leading-relaxed">
                  {cmsConfig.popup.message}
                </p>
                {cmsConfig.popup.couponCode && (
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(cmsConfig.popup.couponCode)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-dashed border-[var(--ql-accent)] text-xs font-semibold tracking-wider text-[var(--ql-accent)] hover:bg-[var(--ql-accent)]/10 transition-colors cursor-pointer"
                  >
                    {copiedCode === cmsConfig.popup.couponCode ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied {cmsConfig.popup.couponCode}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> {cmsConfig.popup.couponCode}
                      </>
                    )}
                  </button>
                )}
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setPopupOpen(false);
                      setPopupDismissed(true);
                      document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-7 py-3 rounded-full text-xs font-semibold bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] hover:bg-[var(--ql-accent-hover)] transition-colors cursor-pointer"
                  >
                    {cmsConfig.popup.ctaText || 'Explore Menu'}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full text-xs font-medium bg-[var(--ql-ink)] text-[var(--ql-bg)] shadow-xl whitespace-nowrap"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

