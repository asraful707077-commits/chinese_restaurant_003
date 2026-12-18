import type {
  AdminRole,
  CampaignRecord,
  DashboardWidgetConfig,
  DatabaseSchema,
  ExpenseRecord,
  IngredientRecord,
  MediaAssetRecord,
  NotificationRecord,
  PermissionKey,
  PurchaseRecord,
  SupplierRecord,
  WebsiteConfigContent,
  WebsiteConfigStore,
} from './types.ts';

export const ALL_PERMISSIONS: PermissionKey[] = [
  'overview',
  'analytics',
  'operations',
  'kitchen',
  'menu',
  'inventory',
  'customers',
  'marketing',
  'cms',
  'design',
  'finance',
  'system',
  'users',
];

export const ROLE_PERMISSIONS: Record<AdminRole, PermissionKey[]> = {
  super_admin: [...ALL_PERMISSIONS],
  restaurant_manager: [
    'overview',
    'analytics',
    'operations',
    'kitchen',
    'menu',
    'inventory',
    'customers',
    'marketing',
    'cms',
    'design',
  ],
  order_manager: ['overview', 'operations', 'kitchen', 'customers'],
  kitchen_staff: ['overview', 'kitchen', 'inventory'],
  marketing_manager: ['overview', 'analytics', 'customers', 'marketing', 'cms'],
  content_editor: ['overview', 'cms', 'design', 'menu'],
  financial_manager: ['overview', 'analytics', 'finance'],
};

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super Admin',
  restaurant_manager: 'Restaurant Manager',
  order_manager: 'Order Manager',
  kitchen_staff: 'Kitchen Staff',
  marketing_manager: 'Marketing Manager',
  content_editor: 'Content Editor',
  financial_manager: 'Financial Manager',
};

const ASSETS = {
  heroSalon: '/src/assets/images/hero_dining_salon_1797610729444.jpg',
  pekingDuck: '/src/assets/images/dish_peking_duck_1797610728310.jpg',
  dimSum: '/src/assets/images/dish_dimsum_basket_1797610730242.jpg',
  wokNoodles: '/src/assets/images/dish_wok_noodles_1797610728102.jpg',
  spicyTofu: '/src/assets/images/dish_spicy_tofu_1797610731169.jpg',
  chefPortrait: '/src/assets/images/chef_plating_portrait_1797610731289.jpg',
};

export function createDefaultDashboardLayout(): DashboardWidgetConfig[] {
  return [
    { id: 'w-rev', type: 'revenue_overview', title: 'Revenue Overview', visible: true, span: 1 },
    { id: 'w-orders', type: 'today_orders', title: "Today's Orders", visible: true, span: 1 },
    { id: 'w-pending', type: 'pending_orders', title: 'Pending Queue', visible: true, span: 1 },
    { id: 'w-resv', type: 'active_reservations', title: 'Active Reservations', visible: true, span: 1 },
    { id: 'w-sales', type: 'sales_chart', title: 'Revenue & Expense Trend', visible: true, span: 2 },
    { id: 'w-status', type: 'order_status', title: 'Order Status Distribution', visible: true, span: 1 },
    { id: 'w-pop', type: 'popular_dishes', title: 'Best-Selling Dishes', visible: true, span: 1 },
    { id: 'w-tx', type: 'recent_transactions', title: 'Recent Transactions', visible: true, span: 2 },
    { id: 'w-stock', type: 'low_stock', title: 'Low-Stock Alerts', visible: true, span: 1 },
    { id: 'w-cust', type: 'customer_activity', title: 'Customer Activity', visible: true, span: 1 },
    { id: 'w-reviews', type: 'recent_reviews', title: 'Recent Reviews', visible: true, span: 1 },
    { id: 'w-perf', type: 'business_performance', title: 'Business Performance', visible: true, span: 1 },
  ];
}

export function createDefaultWebsiteConfig(brandName = 'QINGLAN', tagline = 'Contemporary Jiangnan & Hearth Dining'): WebsiteConfigContent {
  const now = new Date().toISOString();
  return {
    header: {
      showHeader: true,
      sticky: true,
      brandName,
      tagline,
      ctaText: 'Reserve Table',
      ctaHref: '#reserve',
      navItems: [
        { id: 'nav-home', label: 'Home', href: '#top', type: 'section', visible: true },
        { id: 'nav-story', label: 'Our Story', href: '#story', type: 'section', visible: true },
        { id: 'nav-menu', label: 'Menu', href: '#menu', type: 'section', visible: true },
        { id: 'nav-signature', label: 'Signatures', href: '#signature', type: 'section', visible: true },
        { id: 'nav-offers', label: 'Special Offers', href: '#offers', type: 'section', visible: true },
        { id: 'nav-gallery', label: 'Gallery', href: '#gallery', type: 'section', visible: true },
        { id: 'nav-visit', label: 'Contact', href: '#visit', type: 'section', visible: true },
      ],
    },
    footer: {
      description: 'Contemporary Jiangnan dining, cedar-aged Peking duck, and single-origin teas served inside Mercer Courtyard.',
      copyright: `© ${new Date().getFullYear()} ${brandName}. All rights reserved.`,
      newsletterEnabled: true,
      columns: [
        {
          id: 'fc-dine',
          heading: 'Dining',
          links: [
            { label: 'Seasonal Menu', href: '#menu' },
            { label: 'Signature Plates', href: '#signature' },
            { label: 'Special Offers', href: '#offers' },
            { label: 'Gallery', href: '#gallery' },
          ],
        },
        {
          id: 'fc-visit',
          heading: 'Visit',
          links: [
            { label: 'Our Philosophy', href: '#story' },
            { label: 'Reservations', href: '#reserve' },
            { label: 'Private Dining', href: '#visit' },
            { label: 'Admin Studio', href: '#/admin' },
          ],
        },
      ],
      socials: [
        { label: 'Instagram', url: 'https://instagram.com' },
        { label: 'Resy', url: 'https://resy.com' },
      ],
      paymentBadges: ['Visa', 'Mastercard', 'Apple Pay', 'Amex'],
    },
    homepageSections: [
      {
        id: 'sec-hero',
        type: 'hero',
        title: 'Still Water, Living Fire.',
        subtitle: 'Contemporary Jiangnan & Hearth Dining · West SoHo',
        body: 'Hand-pleated soup dumplings, 21-day cedar-aged Peking duck, and rare mountain teas presented inside a rain-misted bamboo courtyard.',
        ctaText: 'Explore the Menu',
        ctaHref: '#menu',
        image: ASSETS.pekingDuck,
        backgroundStyle: 'default',
        layoutVariant: 'circular',
        visible: true,
      },
      {
        id: 'sec-atmo',
        type: 'atmosphere',
        title: 'Dining Room Atmosphere',
        subtitle: 'Synced to your local time',
        body: 'Shift effortlessly between Celadon Mist morning light, Terracotta afternoon warmth, Amber Lantern dusk, and Midnight Jade evenings.',
        ctaText: '',
        ctaHref: '',
        backgroundStyle: 'surface',
        layoutVariant: 'circular',
        visible: true,
      },
      {
        id: 'sec-sig',
        type: 'signature',
        title: 'Signatures From The Hearth',
        subtitle: '01. House Icons',
        body: 'Our most celebrated courses, hand-pleated and fire-roasted fresh to order.',
        ctaText: 'Browse Full Menu',
        ctaHref: '#menu',
        backgroundStyle: 'default',
        layoutVariant: 'circular',
        visible: true,
      },
      {
        id: 'sec-phil',
        type: 'radial_philosophy',
        title: 'Four Pillars of the Hearth',
        subtitle: '02. Craft & Origin',
        body: 'Explore the four circular pillars behind Executive Chef Mei-Lin Zhou’s kitchen.',
        ctaText: 'View Signature',
        ctaHref: '#menu',
        image: ASSETS.chefPortrait,
        backgroundStyle: 'surface',
        layoutVariant: 'circular',
        visible: true,
      },
      {
        id: 'sec-offers',
        type: 'promo_banner',
        title: 'Seasonal Privileges & Offers',
        subtitle: 'Direct Guest Invitations',
        body: 'Copy any privilege code below and apply it inside your order bag during checkout.',
        ctaText: 'Order Now',
        ctaHref: '#menu',
        backgroundStyle: 'default',
        layoutVariant: 'grid',
        visible: true,
      },
      {
        id: 'sec-menu',
        type: 'menu_explorer',
        title: 'Circular Category & Menu Explorer',
        subtitle: '03. Seasonal Repertoire',
        body: 'Select a circular category below to explore handcrafted starters, soups, dumplings, hearth roasts, and single-origin teas.',
        ctaText: '',
        ctaHref: '',
        backgroundStyle: 'default',
        layoutVariant: 'circular',
        visible: true,
      },
      {
        id: 'sec-exp',
        type: 'experiences',
        title: 'Crafted for Every Gathering',
        subtitle: 'Ways to Dine',
        body: 'From candlelit tables for two to private tea-room banquets and doorstep dining.',
        ctaText: 'Reserve Table',
        ctaHref: '#reserve',
        backgroundStyle: 'surface',
        layoutVariant: 'grid',
        visible: true,
      },
      {
        id: 'sec-gallery',
        type: 'gallery',
        title: 'Light Across Stone & Smoke',
        subtitle: 'Inside Mercer Courtyard',
        body: 'Architectural stillness paired with open carbon-steel flame.',
        ctaText: 'Reserve Your Table',
        ctaHref: '#reserve',
        image: ASSETS.heroSalon,
        backgroundStyle: 'default',
        layoutVariant: 'editorial',
        visible: true,
      },
      {
        id: 'sec-voices',
        type: 'testimonials',
        title: 'Voices From the Dining Room',
        subtitle: '04. Guest Impressions',
        body: 'Reflections from guests, critics, and regular patrons.',
        ctaText: '',
        ctaHref: '',
        backgroundStyle: 'default',
        layoutVariant: 'grid',
        visible: true,
      },
      {
        id: 'sec-visit',
        type: 'contact',
        title: 'Mercer Courtyard',
        subtitle: '05. Visit & Private Dining',
        body: 'Inquire about Private Tea Room buyouts for up to 10 guests, bespoke tea flights, dietary menus, or media requests.',
        ctaText: 'Send Inquiry',
        ctaHref: '#visit',
        backgroundStyle: 'surface',
        layoutVariant: 'editorial',
        visible: true,
      },
    ],
    pages: [
      {
        id: 'pg-home',
        slug: 'home',
        title: 'Home',
        metaTitle: `${brandName} — ${tagline}`,
        metaDescription: 'Contemporary Jiangnan dining featuring cedar-aged Peking duck, truffle soup dumplings, and single-origin mountain teas.',
        heroHeading: 'Still Water, Living Fire.',
        heroSubheading: 'A contemporary Chinese dining room rooted in wood-fire restraint and seasonal Jiangnan ingredients.',
        layout: 'wide',
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now,
      },
      {
        id: 'pg-about',
        slug: 'about',
        title: 'About',
        metaTitle: `Our Story — ${brandName}`,
        metaDescription: 'Learn about Chef Mei-Lin Zhou and our four culinary principles.',
        heroHeading: 'Rooted in Jiangnan Craft',
        heroSubheading: 'Over fourteen years shaping quiet hospitality, cedar-aging craft, and heirloom fermentation.',
        layout: 'editorial',
        visible: true,
        published: true,
        isSystem: true,
        blocks: [
          {
            id: 'b-about-1',
            heading: 'Our Courtyard Philosophy',
            body: 'We source seasonal produce from Hudson Valley growers and rare single-origin teas directly from Hangzhou family terraces.',
            image: ASSETS.heroSalon,
          },
        ],
        updatedAt: now,
      },
      {
        id: 'pg-menu',
        slug: 'menu',
        title: 'Menu',
        metaTitle: `Seasonal Menu — ${brandName}`,
        metaDescription: 'Explore 12 curated Chinese dining categories crafted daily.',
        heroHeading: 'Seasonal Repertoire',
        heroSubheading: 'Hand-pleated dim sum, high-flame wok noodles, wood-fired duck, and rare teas.',
        layout: 'wide',
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now,
      },
      {
        id: 'pg-food-details',
        slug: 'food-details',
        title: 'Food Details',
        metaTitle: `Dish Craft & Ingredients — ${brandName}`,
        metaDescription: 'Ingredient provenance, spice profiles, and chef notes.',
        heroHeading: 'Craft, Origin & Pairing',
        heroSubheading: 'Every dish lists preparation times, dietary notes, and customizable accompaniments.',
        layout: 'standard',
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now,
      },
      {
        id: 'pg-gallery',
        slug: 'gallery',
        title: 'Gallery',
        metaTitle: `Gallery — ${brandName}`,
        metaDescription: 'Moments from Mercer Courtyard, the bamboo salon, and our hearth pass.',
        heroHeading: 'Light Across Stone & Smoke',
        heroSubheading: 'Captured during morning tea service and candlelit dinner.',
        layout: 'wide',
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now,
      },
      {
        id: 'pg-contact',
        slug: 'contact',
        title: 'Contact',
        metaTitle: `Visit & Contact — ${brandName}`,
        metaDescription: 'Directions, hours, and private tea room inquiries.',
        heroHeading: 'Visit Mercer Courtyard',
        heroSubheading: '48 Mercer Courtyard, West SoHo, New York.',
        layout: 'standard',
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now,
      },
      {
        id: 'pg-reservations',
        slug: 'reservations',
        title: 'Reservations',
        metaTitle: `Reservations — ${brandName}`,
        metaDescription: 'Reserve the Main Salon, Bamboo Courtyard, Hearth Counter, or Private Tea Room.',
        heroHeading: 'Reserve Your Evening',
        heroSubheading: 'Live seating availability across four intimate dining zones.',
        layout: 'standard',
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now,
      },
      {
        id: 'pg-offers',
        slug: 'offers',
        title: 'Special Offers',
        metaTitle: `Special Offers — ${brandName}`,
        metaDescription: 'Direct guest privileges, welcome credits, and seasonal tea-hour invitations.',
        heroHeading: 'Seasonal Invitations',
        heroSubheading: 'Exclusive privileges for online pickup, delivery, and courtyard dining.',
        layout: 'standard',
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now,
      },
      {
        id: 'pg-faq',
        slug: 'faq',
        title: 'FAQ',
        metaTitle: `Frequently Asked Questions — ${brandName}`,
        metaDescription: 'Dietary accommodations, Peking duck pre-orders, private dining, and delivery coverage.',
        heroHeading: 'Guest Guide & FAQ',
        heroSubheading: 'Everything to know before visiting or ordering from Qinglan.',
        layout: 'editorial',
        visible: true,
        published: true,
        isSystem: true,
        blocks: [
          {
            id: 'b-faq-1',
            heading: 'Do I need to pre-order the 21-Day Peking Duck?',
            body: 'We roast limited batches each evening. Guests are welcome to note whole duck requests when booking a table.',
          },
          {
            id: 'b-faq-2',
            heading: 'Do you accommodate vegetarian, vegan, and gluten-free guests?',
            body: 'Yes. Dedicated Buddhist temple vegetarian plates, tamari preparations, and allergen customizations are available across the menu.',
          },
        ],
        updatedAt: now,
      },
    ],
    popup: {
      enabled: false,
      title: 'Welcome to Qinglan',
      message: 'Receive 15% off your first evening delivery or pickup order with code LANTERN15.',
      couponCode: 'LANTERN15',
      ctaText: 'Apply Privilege',
      delaySeconds: 5,
    },
    seo: {
      defaultTitle: `${brandName} — ${tagline}`,
      defaultDescription: 'Contemporary Chinese fine dining rooted in wood-fire restraint, cedar-aged Peking duck, hand-pleated dim sum, and single-origin teas.',
      ogImage: ASSETS.heroSalon,
      robotsIndex: true,
      keywords: 'Jiangnan dining, Peking duck, soup dumplings, SoHo Chinese restaurant, private tea room',
    },
    design: {
      typography: {
        displayFont: 'Cormorant Garamond',
        bodyFont: 'Plus Jakarta Sans',
        baseScale: 1,
      },
      components: {
        cardVariant: 'circular',
        buttonShape: 'pill',
        radiusScale: 'generous',
        circularImageScale: 'standard',
        showDecorativeRings: true,
        cardShadow: 'subtle',
        hoverAnimation: 'scale',
        spacingScale: 'comfortable',
      },
      themeSchedule: {
        autoEnabled: true,
        morningStart: 5,
        afternoonStart: 12,
        eveningStart: 17,
        nightStart: 20,
        manualOverride: 'none',
      },
      themes: {
        morning: {
          label: 'Morning',
          edition: 'Celadon Mist',
          isDark: false,
          bg: '#F5F4EE',
          surface: '#EAE8DF',
          elevated: '#FFFFFF',
          ink: '#1A2621',
          muted: '#56665E',
          border: '#D4D2C5',
          accent: '#275849',
          accentHover: '#1E4438',
          accentInk: '#F5F4EE',
          secondary: '#BA7752',
          photoBrightness: 1.03,
          photoSaturate: 0.96,
        },
        afternoon: {
          label: 'Afternoon',
          edition: 'Terracotta Courtyard',
          isDark: false,
          bg: '#F7EFE5',
          surface: '#ECE0D1',
          elevated: '#FFFBF5',
          ink: '#2B1D17',
          muted: '#6E5447',
          border: '#DECBB7',
          accent: '#B34B2B',
          accentHover: '#943B20',
          accentInk: '#FFFBF5',
          secondary: '#485F40',
          photoBrightness: 1.02,
          photoSaturate: 1.1,
        },
        evening: {
          label: 'Evening',
          edition: 'Amber Lantern',
          isDark: true,
          bg: '#21161B',
          surface: '#2C1E24',
          elevated: '#36252C',
          ink: '#F4EAE2',
          muted: '#BCA4A0',
          border: '#46313A',
          accent: '#D68A59',
          accentHover: '#E09B6D',
          accentInk: '#1D1216',
          secondary: '#B16468',
          photoBrightness: 0.95,
          photoSaturate: 1.08,
        },
        night: {
          label: 'Night',
          edition: 'Midnight Jade',
          isDark: true,
          bg: '#0C1417',
          surface: '#131F24',
          elevated: '#1A2A30',
          ink: '#ECF1EE',
          muted: '#8FA4A0',
          border: '#233840',
          accent: '#52A48E',
          accentHover: '#67B7A1',
          accentInk: '#081214',
          secondary: '#CCA66B',
          photoBrightness: 0.9,
          photoSaturate: 1.03,
        },
      },
    },
  };
}

export function createDefaultWebsiteConfigStore(brandName = 'QINGLAN', tagline = 'Contemporary Jiangnan & Hearth Dining'): WebsiteConfigStore {
  const initial = createDefaultWebsiteConfig(brandName, tagline);
  const now = new Date().toISOString();
  return {
    published: structuredClone(initial),
    draft: structuredClone(initial),
    versions: [
      {
        id: 'ver-initial',
        label: 'Initial Published Edition',
        author: 'System',
        createdAt: now,
        content: structuredClone(initial),
      },
    ],
    lastPublishedAt: now,
    lastPublishedBy: 'System',
  };
}

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export function createSeedSuppliers(): SupplierRecord[] {
  return [
    { id: 'sup-hudson', name: 'Hudson Heritage Poultry', contactName: 'Grace Lin', email: 'orders@hudsonpoultry.example', phone: '(845) 555-0142', category: 'Poultry & Duck', leadTimeDays: 2, active: true },
    { id: 'sup-westlake', name: 'West Lake Tea Co.', contactName: 'David Chen', email: 'trade@westlaketea.example', phone: '(212) 555-0194', category: 'Single-Origin Tea', leadTimeDays: 5, active: true },
    { id: 'sup-fulton', name: 'Fulton Coastal Catch', contactName: 'Marco Bellini', email: 'dock@fultoncatch.example', phone: '(212) 555-0118', category: 'Seafood', leadTimeDays: 1, active: true },
    { id: 'sup-catskill', name: 'Catskill Fungi & Greens', contactName: 'Hana Sato', email: 'harvest@catskillfungi.example', phone: '(607) 555-0177', category: 'Mushrooms & Produce', leadTimeDays: 1, active: true },
  ];
}

export function createSeedIngredients(): IngredientRecord[] {
  return [
    { id: 'ing-duck', name: 'Heritage Long Island Duck', sku: 'POU-001', unit: 'bird', stockQty: 18, reorderLevel: 8, unitCost: 24.5, supplierId: 'sup-hudson', autoPauseDishes: true, lastRestockedAt: isoDaysAgo(2) },
    { id: 'ing-truffle', name: 'Black Winter Truffle', sku: 'FUN-014', unit: 'oz', stockQty: 6, reorderLevel: 5, unitCost: 42.0, supplierId: 'sup-catskill', autoPauseDishes: true, lastRestockedAt: isoDaysAgo(3) },
    { id: 'ing-pork', name: 'Heritage Pork Shoulder', sku: 'MEA-007', unit: 'lb', stockQty: 34, reorderLevel: 12, unitCost: 6.8, supplierId: 'sup-hudson', autoPauseDishes: true, lastRestockedAt: isoDaysAgo(1) },
    { id: 'ing-seabass', name: 'Line-Caught Sea Bass', sku: 'SEA-003', unit: 'fillet', stockQty: 11, reorderLevel: 10, unitCost: 14.2, supplierId: 'sup-fulton', autoPauseDishes: true, lastRestockedAt: isoDaysAgo(1) },
    { id: 'ing-maitake', name: 'Wood-Roasted Maitake', sku: 'FUN-009', unit: 'lb', stockQty: 9, reorderLevel: 6, unitCost: 11.5, supplierId: 'sup-catskill', autoPauseDishes: false, lastRestockedAt: isoDaysAgo(2) },
    { id: 'ing-longjing', name: 'Pre-Qingming Longjing Leaf', sku: 'TEA-001', unit: 'tin', stockQty: 4, reorderLevel: 5, unitCost: 28.0, supplierId: 'sup-westlake', autoPauseDishes: false, lastRestockedAt: isoDaysAgo(8) },
    { id: 'ing-tofu', name: 'Organic Silken Tofu', sku: 'PRO-021', unit: 'block', stockQty: 28, reorderLevel: 10, unitCost: 2.2, supplierId: 'sup-catskill', autoPauseDishes: false, lastRestockedAt: isoDaysAgo(1) },
  ];
}

export function createSeedPurchases(): PurchaseRecord[] {
  return [
    { id: 'pur-1', supplierId: 'sup-hudson', ingredientId: 'ing-duck', quantity: 24, unitCost: 24.5, totalCost: 588, note: 'Weekly cedar-aging batch', purchasedAt: isoDaysAgo(2) },
    { id: 'pur-2', supplierId: 'sup-fulton', ingredientId: 'ing-seabass', quantity: 20, unitCost: 14.2, totalCost: 284, note: 'Morning pier allocation', purchasedAt: isoDaysAgo(1) },
    { id: 'pur-3', supplierId: 'sup-westlake', ingredientId: 'ing-longjing', quantity: 6, unitCost: 28, totalCost: 168, note: 'Spring tea reserve', purchasedAt: isoDaysAgo(8) },
  ];
}

export function createSeedExpenses(): ExpenseRecord[] {
  const dayStr = (n: number) => isoDaysAgo(n).slice(0, 10);
  return [
    { id: 'exp-1', title: 'Mercer Courtyard Lease', category: 'rent', amount: 4200, date: dayStr(12), vendor: 'Mercer Properties LLC', notes: 'Allocated biweekly portion' },
    { id: 'exp-2', title: 'Kitchen & Dining Staff Payroll', category: 'payroll', amount: 3150, date: dayStr(6), vendor: 'Internal Payroll', notes: 'Front and hearth teams' },
    { id: 'exp-3', title: 'Jujube & Applewood Hearth Fuel', category: 'ingredients', amount: 380, date: dayStr(4), vendor: 'Hudson Heritage Poultry', notes: 'Kiln-dried orchard wood' },
    { id: 'exp-4', title: 'Gas, Electric & Filtration', category: 'utilities', amount: 460, date: dayStr(3), vendor: 'ConEd NYC', notes: 'Monthly utilities estimate' },
    { id: 'exp-5', title: 'Winter Tasting Campaign Print', category: 'marketing', amount: 290, date: dayStr(2), vendor: 'SoHo Fine Print', notes: 'Menu cards & invitations' },
  ];
}

export function createSeedCampaigns(): CampaignRecord[] {
  const dayStr = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };
  return [
    { id: 'cmp-lantern', title: 'Evening Hearth Invitation', channel: 'banner', couponCode: 'LANTERN15', message: '15% off evening dining and courtyard takeout over $60.', status: 'active', startDate: dayStr(-10), endDate: dayStr(180), clicks: 0, impressions: 0 },
    { id: 'cmp-teahouse', title: 'Midday Dumpling & Tea Hour', channel: 'email', couponCode: 'TEAHOUSE10', message: '10% off lunch dumplings, noodles, and single-origin teas.', status: 'active', startDate: dayStr(-5), endDate: dayStr(120), clicks: 0, impressions: 0 },
    { id: 'cmp-lunar', title: 'New Season Banquet Launch', channel: 'loyalty', couponCode: 'FIRSTTABLE', message: 'Double loyalty points on Private Tea Room reservations.', status: 'scheduled', startDate: dayStr(7), endDate: dayStr(45), clicks: 0, impressions: 0 },
  ];
}

export function createSeedMedia(): MediaAssetRecord[] {
  const now = new Date().toISOString();
  return [
    { id: 'med-salon', title: 'Mercer Courtyard Salon', url: ASSETS.heroSalon, folder: 'salon', uploadedAt: now },
    { id: 'med-duck', title: '21-Day Peking Duck', url: ASSETS.pekingDuck, folder: 'dishes', uploadedAt: now },
    { id: 'med-dimsum', title: 'Jade Truffle Soup Dumplings', url: ASSETS.dimSum, folder: 'dishes', uploadedAt: now },
    { id: 'med-noodles', title: 'Charred Scallion Noodles', url: ASSETS.wokNoodles, folder: 'dishes', uploadedAt: now },
    { id: 'med-tofu', title: 'Crispy Sea Bass & Mapo Tofu', url: ASSETS.spicyTofu, folder: 'dishes', uploadedAt: now },
    { id: 'med-chef', title: 'Chef Mei-Lin Zhou Portrait', url: ASSETS.chefPortrait, folder: 'chef', uploadedAt: now },
  ];
}

export function createSeedNotifications(): NotificationRecord[] {
  return [
    { id: 'ntf-1', type: 'inventory', title: 'Low Stock: Pre-Qingming Longjing', message: '4 tins remaining (reorder level: 5 tins).', read: false, createdAt: isoDaysAgo(0) },
    { id: 'ntf-2', type: 'reservation', title: 'New Courtyard Booking', message: 'Upcoming reservation awaiting seating allocation.', read: false, createdAt: isoDaysAgo(0) },
    { id: 'ntf-3', type: 'system', title: 'CMS Ready for Publishing', message: 'Draft and version history are active for all 9 storefront pages.', read: true, createdAt: isoDaysAgo(1) },
  ];
}

export function ensureDatabaseUpgraded(db: DatabaseSchema): boolean {
  let changed = false;
  if (!Array.isArray(db.suppliers) || db.suppliers.length === 0) {
    db.suppliers = createSeedSuppliers();
    changed = true;
  }
  if (!Array.isArray(db.ingredients) || db.ingredients.length === 0) {
    db.ingredients = createSeedIngredients();
    changed = true;
  }
  if (!Array.isArray(db.purchases)) {
    db.purchases = createSeedPurchases();
    changed = true;
  }
  if (!Array.isArray(db.expenses)) {
    db.expenses = createSeedExpenses();
    changed = true;
  }
  if (!Array.isArray(db.refunds)) {
    db.refunds = [];
    changed = true;
  }
  if (!Array.isArray(db.campaigns)) {
    db.campaigns = createSeedCampaigns();
    changed = true;
  }
  if (!Array.isArray(db.subscribers)) {
    db.subscribers = [];
    changed = true;
  }
  if (!Array.isArray(db.notifications)) {
    db.notifications = createSeedNotifications();
    changed = true;
  }
  if (!Array.isArray(db.auditLogs)) {
    db.auditLogs = [];
    changed = true;
  }
  if (!Array.isArray(db.media) || db.media.length === 0) {
    db.media = createSeedMedia();
    changed = true;
  }
  if (!db.websiteConfig || !db.websiteConfig.published || !db.websiteConfig.draft) {
    db.websiteConfig = createDefaultWebsiteConfigStore(db.settings?.name || 'QINGLAN', db.settings?.tagline || 'Contemporary Jiangnan & Hearth Dining');
    changed = true;
  }
  if (!Array.isArray(db.dashboardLayout) || db.dashboardLayout.length === 0) {
    db.dashboardLayout = createDefaultDashboardLayout();
    changed = true;
  }

  // Ensure dishes have realistic food cost (COGS) & ingredient linkages for profit/auto-availability
  for (const dish of db.dishes) {
    if (typeof dish.costPrice !== 'number' || dish.costPrice <= 0) {
      dish.costPrice = Math.round(dish.price * 0.31 * 100) / 100;
      changed = true;
    }
    if (!dish.ingredientLinks) {
      if (dish.id === 'dish-duck') {
        dish.ingredientLinks = [{ ingredientId: 'ing-duck', quantityPerUnit: 0.5 }];
        changed = true;
      } else if (dish.id === 'dish-jade-xlb') {
        dish.ingredientLinks = [
          { ingredientId: 'ing-pork', quantityPerUnit: 0.3 },
          { ingredientId: 'ing-truffle', quantityPerUnit: 0.15 },
        ];
        changed = true;
      } else if (dish.id === 'dish-mapo-bass') {
        dish.ingredientLinks = [
          { ingredientId: 'ing-seabass', quantityPerUnit: 1 },
          { ingredientId: 'ing-tofu', quantityPerUnit: 0.5 },
        ];
        changed = true;
      } else if (dish.id === 'dish-wok-noodles') {
        dish.ingredientLinks = [{ ingredientId: 'ing-maitake', quantityPerUnit: 0.25 }];
        changed = true;
      }
    }
  }

  // Ensure tables have occupancyStatus
  for (const tbl of db.tables) {
    if (!tbl.occupancyStatus) {
      tbl.occupancyStatus = 'available';
      changed = true;
    }
  }

  // Ensure admin users have adminRole
  for (const user of db.users) {
    if (user.role === 'admin' && !user.adminRole) {
      user.adminRole = 'super_admin';
      changed = true;
    }
    if (typeof user.loyaltyPoints !== 'number' && user.role === 'customer') {
      const spent = db.orders
        .filter((o) => o.customerEmail.toLowerCase() === user.email.toLowerCase() && o.status !== 'cancelled')
        .reduce((s, o) => s + o.total, 0);
      user.loyaltyPoints = Math.round(spent * 2);
      changed = true;
    }
  }

  // Ensure reviews default approved
  for (const rev of db.reviews) {
    if (rev.approved === undefined) {
      rev.approved = true;
      changed = true;
    }
  }

  // Ensure settings have notification & payment toggle objects
  if (!db.settings.notifications) {
    db.settings.notifications = {
      newOrders: true,
      lowStock: true,
      reservations: true,
      reviews: true,
      refunds: true,
    };
    changed = true;
  }
  if (!db.settings.paymentMethods) {
    db.settings.paymentMethods = { card: true, applePay: true, cod: true };
    changed = true;
  }

  return changed;
}
