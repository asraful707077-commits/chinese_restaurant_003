import type { PermissionKey } from '../../types';

export type AdminViewId =
  // 1. Overview
  | 'overview-dashboard'
  | 'overview-analytics'
  | 'overview-reports'
  | 'overview-logs'
  // 2. Restaurant Operations
  | 'ops-live-orders'
  | 'ops-all-orders'
  | 'ops-history'
  | 'ops-kitchen'
  | 'ops-delivery'
  | 'ops-tables'
  | 'ops-reservations'
  // 3. Menu & Products
  | 'menu-items'
  | 'menu-add'
  | 'menu-categories'
  | 'menu-ingredients'
  | 'menu-variations'
  | 'menu-addons'
  | 'menu-inventory'
  | 'menu-availability'
  // 4. Customers
  | 'cust-directory'
  | 'cust-profiles'
  | 'cust-segments'
  | 'cust-feedback'
  | 'cust-reviews'
  // 5. Marketing
  | 'mkt-promotions'
  | 'mkt-coupons'
  | 'mkt-campaigns'
  | 'mkt-loyalty'
  | 'mkt-featured'
  | 'mkt-newsletter'
  // 6. Website CMS
  | 'cms-homepage'
  | 'cms-header'
  | 'cms-hero'
  | 'cms-pages'
  | 'cms-sections'
  | 'cms-showcase'
  | 'cms-gallery'
  | 'cms-testimonials'
  | 'cms-footer'
  | 'cms-popup'
  | 'cms-seo'
  | 'cms-media'
  // 7. Design & Appearance
  | 'design-palette'
  | 'design-typography'
  | 'design-themes'
  | 'design-morning'
  | 'design-afternoon'
  | 'design-evening'
  | 'design-night'
  | 'design-shapes'
  | 'design-buttons'
  | 'design-cards'
  | 'design-animations'
  | 'design-layout'
  // 8. Financial Management
  | 'fin-revenue'
  | 'fin-expenses'
  | 'fin-payments'
  | 'fin-refunds'
  | 'fin-tax'
  | 'fin-discounts'
  | 'fin-reports'
  // 9. System Settings
  | 'sys-general'
  | 'sys-info'
  | 'sys-hours'
  | 'sys-delivery'
  | 'sys-payments'
  | 'sys-notifications'
  | 'sys-roles'
  | 'sys-permissions'
  | 'sys-security'
  | 'sys-backup';

export interface NavGroupDef {
  id: string;
  label: string;
  permission: PermissionKey;
  items: { id: AdminViewId; label: string }[];
}

export const ADMIN_NAV_GROUPS: NavGroupDef[] = [
  {
    id: 'overview',
    label: 'Overview',
    permission: 'overview',
    items: [
      { id: 'overview-dashboard', label: 'Dashboard' },
      { id: 'overview-analytics', label: 'Analytics' },
      { id: 'overview-reports', label: 'Reports' },
      { id: 'overview-logs', label: 'Activity Logs' },
    ],
  },
  {
    id: 'operations',
    label: 'Restaurant Operations',
    permission: 'operations',
    items: [
      { id: 'ops-live-orders', label: 'Live Orders' },
      { id: 'ops-all-orders', label: 'All Orders' },
      { id: 'ops-history', label: 'Order History' },
      { id: 'ops-kitchen', label: 'Kitchen Management' },
      { id: 'ops-delivery', label: 'Delivery Management' },
      { id: 'ops-tables', label: 'Table Management' },
      { id: 'ops-reservations', label: 'Reservations' },
    ],
  },
  {
    id: 'menu',
    label: 'Menu & Products',
    permission: 'menu',
    items: [
      { id: 'menu-items', label: 'All Food Items' },
      { id: 'menu-add', label: 'Add New Dish' },
      { id: 'menu-categories', label: 'Categories' },
      { id: 'menu-ingredients', label: 'Ingredients' },
      { id: 'menu-variations', label: 'Food Variations' },
      { id: 'menu-addons', label: 'Add-ons & Extras' },
      { id: 'menu-inventory', label: 'Inventory' },
      { id: 'menu-availability', label: 'Availability Management' },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    permission: 'customers',
    items: [
      { id: 'cust-directory', label: 'Customer Directory' },
      { id: 'cust-profiles', label: 'Customer Profiles' },
      { id: 'cust-segments', label: 'Customer Segmentation' },
      { id: 'cust-feedback', label: 'Customer Feedback' },
      { id: 'cust-reviews', label: 'Reviews & Ratings' },
    ],
  },
  {
    id: 'marketing',
    label: 'Marketing',
    permission: 'marketing',
    items: [
      { id: 'mkt-promotions', label: 'Promotions' },
      { id: 'mkt-coupons', label: 'Coupon Management' },
      { id: 'mkt-campaigns', label: 'Campaign Management' },
      { id: 'mkt-loyalty', label: 'Loyalty Program' },
      { id: 'mkt-featured', label: 'Featured Dishes' },
      { id: 'mkt-newsletter', label: 'Newsletter Management' },
    ],
  },
  {
    id: 'cms',
    label: 'Website CMS',
    permission: 'cms',
    items: [
      { id: 'cms-homepage', label: 'Homepage Builder' },
      { id: 'cms-header', label: 'Header & Navigation' },
      { id: 'cms-hero', label: 'Hero Section Manager' },
      { id: 'cms-pages', label: 'Page Manager' },
      { id: 'cms-sections', label: 'Section Manager' },
      { id: 'cms-showcase', label: 'Food Showcase Manager' },
      { id: 'cms-gallery', label: 'Gallery Manager' },
      { id: 'cms-testimonials', label: 'Testimonials Manager' },
      { id: 'cms-footer', label: 'Footer Manager' },
      { id: 'cms-popup', label: 'Popup Manager' },
      { id: 'cms-seo', label: 'SEO Manager' },
      { id: 'cms-media', label: 'Media Library' },
    ],
  },
  {
    id: 'design',
    label: 'Design & Appearance',
    permission: 'design',
    items: [
      { id: 'design-palette', label: 'Global Color Palette' },
      { id: 'design-typography', label: 'Typography Settings' },
      { id: 'design-themes', label: 'Theme Manager' },
      { id: 'design-morning', label: 'Morning Theme' },
      { id: 'design-afternoon', label: 'Afternoon Theme' },
      { id: 'design-evening', label: 'Evening Theme' },
      { id: 'design-night', label: 'Night Theme' },
      { id: 'design-shapes', label: 'Shape & Radius Settings' },
      { id: 'design-buttons', label: 'Button Styles' },
      { id: 'design-cards', label: 'Card Design Settings' },
      { id: 'design-animations', label: 'Animation Settings' },
      { id: 'design-layout', label: 'Layout Configuration' },
    ],
  },
  {
    id: 'finance',
    label: 'Financial Management',
    permission: 'finance',
    items: [
      { id: 'fin-revenue', label: 'Revenue' },
      { id: 'fin-expenses', label: 'Expenses' },
      { id: 'fin-payments', label: 'Payments' },
      { id: 'fin-refunds', label: 'Refunds' },
      { id: 'fin-tax', label: 'Tax Management' },
      { id: 'fin-discounts', label: 'Discounts' },
      { id: 'fin-reports', label: 'Financial Reports' },
    ],
  },
  {
    id: 'system',
    label: 'System Settings',
    permission: 'system',
    items: [
      { id: 'sys-general', label: 'General Settings' },
      { id: 'sys-info', label: 'Restaurant Information' },
      { id: 'sys-hours', label: 'Opening Hours' },
      { id: 'sys-delivery', label: 'Delivery Settings' },
      { id: 'sys-payments', label: 'Payment Settings' },
      { id: 'sys-notifications', label: 'Notification Settings' },
      { id: 'sys-roles', label: 'User & Role Management' },
      { id: 'sys-permissions', label: 'Admin Permissions' },
      { id: 'sys-security', label: 'Security' },
      { id: 'sys-backup', label: 'Database & Backup' },
    ],
  },
];

export const CHART_COLORS = ['#0F766E', '#4F46E5', '#D97706', '#DC2626', '#059669', '#64748B'];

export function downloadAuthorizedFile(url: string, filename: string, token: string | null): void {
  fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
    .then((r) => {
      if (!r.ok) throw new Error('Export failed');
      return r.blob();
    })
    .then((blob) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    })
    .catch(() => {});
}

export const CARD_CLS =
  'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900';

export const INPUT_CLS =
  'w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400';

export const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap';

export const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap';
