export type ThemePeriod = 'morning' | 'afternoon' | 'evening' | 'night';
export type ThemeMode = 'auto' | ThemePeriod;

export type UserRole = 'customer' | 'admin';

export type AdminRole =
  | 'super_admin'
  | 'restaurant_manager'
  | 'order_manager'
  | 'kitchen_staff'
  | 'marketing_manager'
  | 'content_editor'
  | 'financial_manager';

export type PermissionKey =
  | 'overview'
  | 'analytics'
  | 'operations'
  | 'kitchen'
  | 'menu'
  | 'inventory'
  | 'customers'
  | 'marketing'
  | 'cms'
  | 'design'
  | 'finance'
  | 'system'
  | 'users';

export interface SavedAddress {
  id: string;
  label: string;
  street: string;
  unit?: string;
  city: string;
  postalCode: string;
  isDefault?: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  adminRole?: AdminRole;
  permissions?: PermissionKey[];
  addresses: SavedAddress[];
  favoriteDishIds: string[];
  loyaltyPoints?: number;
  segment?: 'vip' | 'regular' | 'new' | 'at_risk';
  notes?: string;
  active: boolean;
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  chineseName: string;
  description: string;
  sortOrder: number;
  featuredImage?: string;
}

export interface CustomizationOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface CustomizationGroup {
  id: string;
  name: string;
  required: boolean;
  multiSelect: boolean;
  options: CustomizationOption[];
}

export interface DishItem {
  id: string;
  categoryId: string;
  name: string;
  chineseName: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  image?: string;
  ingredients: string[];
  ingredientLinks?: { ingredientId: string; quantityPerUnit: number }[];
  dietary: string[];
  spiceLevel: 0 | 1 | 2 | 3;
  available: boolean;
  popular: boolean;
  chefSpecial: boolean;
  seasonal: boolean;
  featured: boolean;
  calories?: number;
  prepMinutes: number;
  customizations: CustomizationGroup[];
  visualTone: 'jade' | 'copper' | 'obsidian' | 'sandstone' | 'plum';
  createdAt: string;
}

export interface CartEntry {
  key: string;
  dish: DishItem;
  quantity: number;
  selectedOptionIds: string[];
  selectedLabels: { groupName: string; label: string; priceDelta: number }[];
  unitPrice: number;
  notes?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  fulfillment: 'delivery' | 'pickup';
  address?: {
    street: string;
    unit?: string;
    city: string;
    postalCode: string;
  };
  items: {
    dishId: string;
    name: string;
    unitPrice: number;
    quantity: number;
    selectedOptions: { groupName: string; label: string; priceDelta: number }[];
    notes?: string;
    lineTotal: number;
  }[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  deliveryFee: number;
  tax: number;
  total: number;
  paymentMethod: 'card' | 'apple_pay' | 'cod';
  paymentStatus: 'paid' | 'pending_cod' | 'refunded';
  paymentRef: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'out_for_delivery' | 'completed' | 'cancelled';
  priority?: 'normal' | 'high' | 'rush';
  assignedDriver?: string;
  prepStartedAt?: string;
  readyAt?: string;
  specialInstructions?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DiningTable {
  id: string;
  label: string;
  zone: 'Bamboo Courtyard' | 'Main Salon' | 'Hearth Counter' | 'Private Tea Room';
  capacity: number;
  occupancyStatus?: 'available' | 'reserved' | 'occupied' | 'cleaning';
  active: boolean;
}

export interface ReservationRecord {
  id: string;
  confirmationCode: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  date: string;
  time: string;
  guests: number;
  tableId: string;
  tableLabel: string;
  zone: DiningTable['zone'];
  occasion?: string;
  specialRequests?: string;
  status: 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show';
  createdAt: string;
}

export interface CouponRecord {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  expiresAt: string;
}

export interface ReviewItem {
  id: string;
  author: string;
  role: string;
  source: string;
  quote: string;
  dishMentioned: string;
  rating: number;
  date: string;
  featured?: boolean;
  approved?: boolean;
}

export interface InquiryRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'replied' | 'archived';
  createdAt: string;
}

export interface IngredientRecord {
  id: string;
  name: string;
  sku: string;
  unit: string;
  stockQty: number;
  reorderLevel: number;
  unitCost: number;
  supplierId?: string;
  autoPauseDishes: boolean;
  lastRestockedAt: string;
}

export interface SupplierRecord {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  category: string;
  leadTimeDays: number;
  active: boolean;
}

export interface PurchaseRecord {
  id: string;
  supplierId: string;
  ingredientId: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  note: string;
  purchasedAt: string;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  category: 'ingredients' | 'payroll' | 'rent' | 'utilities' | 'marketing' | 'equipment' | 'other';
  amount: number;
  date: string;
  vendor: string;
  notes?: string;
}

export interface RefundRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  amount: number;
  reason: string;
  status: 'processed' | 'pending' | 'declined';
  processedBy: string;
  createdAt: string;
}

export interface CampaignRecord {
  id: string;
  title: string;
  channel: 'banner' | 'email' | 'social' | 'loyalty';
  couponCode?: string;
  message: string;
  status: 'draft' | 'active' | 'scheduled' | 'ended';
  startDate: string;
  endDate: string;
  clicks: number;
  impressions: number;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name?: string;
  subscribedAt: string;
  active: boolean;
}

export interface NotificationRecord {
  id: string;
  type: 'order' | 'reservation' | 'inventory' | 'review' | 'refund' | 'system';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entity: string;
  detail: string;
  createdAt: string;
}

export interface MediaAssetRecord {
  id: string;
  title: string;
  url: string;
  folder: 'dishes' | 'salon' | 'chef' | 'banners';
  uploadedAt: string;
}

export interface ThemePaletteConfig {
  label: string;
  edition: string;
  isDark: boolean;
  bg: string;
  surface: string;
  elevated: string;
  ink: string;
  muted: string;
  border: string;
  accent: string;
  accentHover: string;
  accentInk: string;
  secondary: string;
  photoBrightness: number;
  photoSaturate: number;
}

export interface HomepageSectionConfig {
  id: string;
  type:
    | 'hero'
    | 'atmosphere'
    | 'signature'
    | 'radial_philosophy'
    | 'promo_banner'
    | 'menu_explorer'
    | 'experiences'
    | 'gallery'
    | 'testimonials'
    | 'reservations'
    | 'newsletter'
    | 'contact';
  title: string;
  subtitle: string;
  body: string;
  ctaText: string;
  ctaHref: string;
  image?: string;
  backgroundStyle: 'default' | 'surface' | 'accent_wash';
  layoutVariant: 'circular' | 'editorial' | 'grid';
  visible: boolean;
  scheduledAt?: string;
}

export interface CmsPageBlock {
  id: string;
  heading: string;
  body: string;
  image?: string;
}

export interface CmsPageConfig {
  id: string;
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  heroHeading: string;
  heroSubheading: string;
  layout: 'standard' | 'wide' | 'editorial';
  visible: boolean;
  published: boolean;
  isSystem: boolean;
  blocks: CmsPageBlock[];
  updatedAt: string;
}

export interface HeaderNavItem {
  id: string;
  label: string;
  href: string;
  type: 'section' | 'page' | 'external';
  visible: boolean;
}

export interface FooterColumn {
  id: string;
  heading: string;
  links: { label: string; href: string }[];
}

export interface DashboardWidgetConfig {
  id: string;
  type:
    | 'revenue_overview'
    | 'today_orders'
    | 'pending_orders'
    | 'active_reservations'
    | 'sales_chart'
    | 'popular_dishes'
    | 'recent_transactions'
    | 'customer_activity'
    | 'order_status'
    | 'low_stock'
    | 'recent_reviews'
    | 'business_performance';
  title: string;
  visible: boolean;
  span: 1 | 2;
}

export interface WebsiteConfigContent {
  header: {
    showHeader: boolean;
    sticky: boolean;
    brandName: string;
    tagline: string;
    ctaText: string;
    ctaHref: string;
    navItems: HeaderNavItem[];
  };
  footer: {
    description: string;
    copyright: string;
    newsletterEnabled: boolean;
    columns: FooterColumn[];
    socials: { label: string; url: string }[];
    paymentBadges: string[];
  };
  homepageSections: HomepageSectionConfig[];
  pages: CmsPageConfig[];
  popup: {
    enabled: boolean;
    title: string;
    message: string;
    couponCode: string;
    ctaText: string;
    delaySeconds: number;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    ogImage: string;
    robotsIndex: boolean;
    keywords: string;
  };
  design: {
    typography: {
      displayFont: 'Cormorant Garamond' | 'Playfair Display' | 'Newsreader';
      bodyFont: 'Plus Jakarta Sans' | 'DM Sans' | 'Manrope';
      baseScale: number;
    };
    components: {
      cardVariant: 'circular' | 'soft_rounded' | 'organic';
      buttonShape: 'pill' | 'rounded';
      radiusScale: 'soft' | 'generous' | 'compact';
      circularImageScale: 'standard' | 'large';
      showDecorativeRings: boolean;
      cardShadow: 'subtle' | 'elevated' | 'flat';
      hoverAnimation: 'lift' | 'scale' | 'none';
      spacingScale: 'comfortable' | 'spacious' | 'compact';
    };
    themeSchedule: {
      autoEnabled: boolean;
      morningStart: number;
      afternoonStart: number;
      eveningStart: number;
      nightStart: number;
      manualOverride: 'none' | ThemePeriod;
    };
    themes: Record<ThemePeriod, ThemePaletteConfig>;
  };
}

export interface CmsVersionSnapshot {
  id: string;
  label: string;
  author: string;
  createdAt: string;
  content: WebsiteConfigContent;
}

export interface WebsiteConfigStore {
  published: WebsiteConfigContent;
  draft: WebsiteConfigContent;
  versions: CmsVersionSnapshot[];
  lastPublishedAt: string;
  lastPublishedBy: string;
  scheduledPublishAt?: string;
}

export interface RestaurantSettings {
  name: string;
  chineseMark: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  currency: string;
  currencySymbol: string;
  taxRate: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  acceptingOrders: boolean;
  acceptingReservations: boolean;
  promoBanner: {
    enabled: boolean;
    text: string;
    couponCode: string;
  };
  hours: {
    dayLabel: string;
    lunch: string;
    dinner: string;
  }[];
  heroHeadline: string;
  heroSubheadline: string;
  notifications?: {
    newOrders: boolean;
    lowStock: boolean;
    reservations: boolean;
    reviews: boolean;
    refunds: boolean;
  };
  paymentMethods?: {
    card: boolean;
    applePay: boolean;
    cod: boolean;
  };
}

export interface BootstrapPayload {
  settings: RestaurantSettings;
  categories: CategoryItem[];
  dishes: DishItem[];
  reviews: ReviewItem[];
  tablesCount: number;
  zones: string[];
  websiteConfig?: WebsiteConfigContent;
}

export interface AnalyticsPayload {
  kpis: {
    revenue: number;
    rangeRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    activeCustomers: number;
    reservations: number;
    totalReservations: number;
    avgOrderValue: number;
    newInquiries: number;
  };
  revenueSeries: { date: string; revenue: number; orders: number }[];
  topDishes: { dishId: string; name: string; quantity: number; revenue: number }[];
  categoryPerformance: { name: string; revenue: number; orders: number }[];
  recentOrders: OrderRecord[];
  upcomingReservations: ReservationRecord[];
}

export interface BiAnalyticsPayload {
  range: string;
  financials: {
    grossRevenue: number;
    netSales: number;
    netRevenueAfterRefunds: number;
    totalDiscounts: number;
    totalTax: number;
    deliveryRevenue: number;
    totalRefunds: number;
    totalCogs: number;
    operatingExpenses: number;
    grossProfit: number;
    estimatedProfit: number;
  };
  orders: {
    total: number;
    completed: number;
    cancelled: number;
    pending: number;
    avgOrderValue: number;
    cancellationRate: number;
    fulfillmentSplit: { name: string; value: number }[];
    byStatus: { name: string; value: number }[];
    byPayment: { name: string; value: number }[];
    byWeekday: { day: string; orders: number; revenue: number }[];
    peakHours: { hour: string; orders: number }[];
  };
  products: {
    ranked: { dishId: string; name: string; quantity: number; revenue: number; cost: number; profit: number }[];
    leastSelling: { dishId: string; name: string; quantity: number; revenue: number }[];
    byCategory: { name: string; revenue: number; quantity: number }[];
    popularCombinations: { pair: string; count: number }[];
  };
  customers: {
    total: number;
    returning: number;
    new: number;
    retentionRate: number;
    avgSpending: number;
    topCustomers: { name: string; email: string; orders: number; spent: number }[];
  };
  operations: {
    avgPrepMinutes: number;
    avgDeliveryMinutes: number;
    activeTables: number;
    occupiedTables: number;
    tableUtilization: number;
    activeReservations: number;
    reservationOccupancy: number;
    lowStockCount: number;
  };
  timeSeries: { label: string; revenue: number; expenses: number; orders: number; profit: number }[];
  expensesByCategory: { name: string; value: number }[];
}
