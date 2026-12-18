import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import { apiRequest, setSessionToken } from '../../lib/api';
import type {
  AdminRole,
  AuditLogRecord,
  BiAnalyticsPayload,
  CampaignRecord,
  CategoryItem,
  CouponRecord,
  DashboardWidgetConfig,
  DiningTable,
  DishItem,
  ExpenseRecord,
  IngredientRecord,
  InquiryRecord,
  MediaAssetRecord,
  NewsletterSubscriber,
  NotificationRecord,
  OrderRecord,
  PermissionKey,
  PurchaseRecord,
  RefundRecord,
  ReservationRecord,
  RestaurantSettings,
  ReviewItem,
  SupplierRecord,
  UserProfile,
  WebsiteConfigStore,
} from '../../types';
import { ADMIN_NAV_GROUPS, CARD_CLS, INPUT_CLS, BTN_PRIMARY } from './adminShared';
import type { AdminViewId } from './adminShared';
import { AdminOverviewAndAnalytics } from './AdminOverviewAndAnalytics';
import { AdminOperations } from './AdminOperations';
import { AdminInventoryAndProducts } from './AdminInventoryAndProducts';
import { AdminCustomersAndMarketing } from './AdminCustomersAndMarketing';
import type { CustomerSummaryRow } from './AdminCustomersAndMarketing';
import { AdminCmsBuilder } from './AdminCmsBuilder';
import { AdminDesignCenter } from './AdminDesignCenter';
import { AdminFinanceAndSystem } from './AdminFinanceAndSystem';

interface AdminDashboardProps {
  user: UserProfile | null;
  settings: RestaurantSettings;
  categories: CategoryItem[];
  dishes: DishItem[];
  onAuthChange: (user: UserProfile | null) => void;
  onPublicDataRefresh: () => Promise<void>;
  onBackToStorefront: () => void;
}

export function AdminDashboard({
  user,
  settings,
  categories,
  dishes,
  onAuthChange,
  onPublicDataRefresh,
  onBackToStorefront,
}: AdminDashboardProps) {
  const [darkMode, setDarkMode] = useState(false);
  const [activeView, setActiveView] = useState<AdminViewId>('overview-dashboard');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    overview: true,
    operations: true,
    cms: true,
    design: true,
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toast, setToast] = useState('');

  // Setup / Login state
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [setupName, setSetupName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Live Enterprise Data
  const [range, setRange] = useState('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [bi, setBi] = useState<BiAnalyticsPayload | null>(null);
  const [widgets, setWidgets] = useState<DashboardWidgetConfig[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [ingredients, setIngredients] = useState<IngredientRecord[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerSummaryRow[]>([]);
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [cms, setCms] = useState<WebsiteConfigStore | null>(null);
  const [media, setMedia] = useState<MediaAssetRecord[]>([]);
  const [staff, setStaff] = useState<UserProfile[]>([]);
  const [roles, setRoles] = useState<{ key: AdminRole; label: string; permissions: PermissionKey[] }[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionKey[]>([]);
  const [loading, setLoading] = useState(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  }, []);

  useEffect(() => {
    apiRequest<{ needsSetup: boolean; defaultAdminEmail: string }>('/api/admin/bootstrap-status')
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        if (res.defaultAdminEmail) setLoginEmail(res.defaultAdminEmail);
      })
      .catch(() => {})
      .finally(() => setCheckingSetup(false));
  }, []);

  const can = useCallback(
    (perm: PermissionKey) => {
      if (!user || user.role !== 'admin') return false;
      if (!user.permissions || user.permissions.length === 0) return true;
      return user.permissions.includes(perm);
    },
    [user]
  );

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    try {
      const qs = `range=${range}${customStart ? `&start=${customStart}` : ''}${customEnd ? `&end=${customEnd}` : ''}`;
      const tasks: Promise<void>[] = [];

      tasks.push(
        apiRequest<{ widgets: DashboardWidgetConfig[] }>('/api/admin/dashboard-layout')
          .then((r) => setWidgets(r.widgets))
          .catch(() => {})
      );
      tasks.push(
        apiRequest<{ notifications: NotificationRecord[] }>('/api/admin/notifications')
          .then((r) => setNotifications(r.notifications))
          .catch(() => {})
      );
      tasks.push(
        apiRequest<{ logs: AuditLogRecord[] }>('/api/admin/audit-logs')
          .then((r) => setAuditLogs(r.logs))
          .catch(() => {})
      );

      if (can('analytics')) {
        tasks.push(
          apiRequest<BiAnalyticsPayload>(`/api/admin/bi?${qs}`)
            .then(setBi)
            .catch(() => {})
        );
      }
      if (can('operations') || can('kitchen') || can('finance')) {
        tasks.push(
          apiRequest<{ orders: OrderRecord[] }>('/api/admin/orders')
            .then((r) => setOrders(r.orders))
            .catch(() => {})
        );
      }
      if (can('operations')) {
        tasks.push(
          apiRequest<{ reservations: ReservationRecord[]; tables: DiningTable[] }>('/api/admin/reservations')
            .then((r) => {
              setReservations(r.reservations);
              setTables(r.tables);
            })
            .catch(() => {})
        );
      }
      if (can('inventory') || can('overview')) {
        tasks.push(
          apiRequest<{ ingredients: IngredientRecord[]; suppliers: SupplierRecord[]; purchases: PurchaseRecord[] }>('/api/admin/inventory')
            .then((r) => {
              setIngredients(r.ingredients);
              setSuppliers(r.suppliers);
              setPurchases(r.purchases);
            })
            .catch(() => {})
        );
      }
      if (can('customers')) {
        tasks.push(
          apiRequest<{ customers: CustomerSummaryRow[] }>('/api/admin/customers')
            .then((r) => setCustomers(r.customers))
            .catch(() => {})
        );
        tasks.push(
          apiRequest<{ inquiries: InquiryRecord[] }>('/api/admin/inquiries')
            .then((r) => setInquiries(r.inquiries))
            .catch(() => {})
        );
      }
      if (can('marketing')) {
        tasks.push(
          apiRequest<{
            campaigns: CampaignRecord[];
            subscribers: NewsletterSubscriber[];
            coupons: CouponRecord[];
            reviews: ReviewItem[];
            customers: UserProfile[];
          }>('/api/admin/marketing-hub')
            .then((r) => {
              setCampaigns(r.campaigns);
              setSubscribers(r.subscribers);
              setCoupons(r.coupons);
              setReviews(r.reviews);
              setRegisteredUsers(r.customers);
            })
            .catch(() => {})
        );
      }
      if (can('cms')) {
        tasks.push(
          apiRequest<{ websiteConfig: WebsiteConfigStore }>('/api/admin/cms')
            .then((r) => setCms(r.websiteConfig))
            .catch(() => {})
        );
        tasks.push(
          apiRequest<{ media: MediaAssetRecord[] }>('/api/admin/media')
            .then((r) => setMedia(r.media))
            .catch(() => {})
        );
      }
      if (can('finance')) {
        tasks.push(
          apiRequest<{ expenses: ExpenseRecord[]; refunds: RefundRecord[] }>('/api/admin/finance')
            .then((r) => {
              setExpenses(r.expenses);
              setRefunds(r.refunds);
            })
            .catch(() => {})
        );
      }
      if (can('users')) {
        tasks.push(
          apiRequest<{
            staff: UserProfile[];
            roles: { key: AdminRole; label: string; permissions: PermissionKey[] }[];
            allPermissions: PermissionKey[];
          }>('/api/admin/staff')
            .then((r) => {
              setStaff(r.staff);
              setRoles(r.roles);
              setAllPermissions(r.allPermissions);
            })
            .catch(() => {})
        );
      }

      await Promise.all(tasks);
    } finally {
      setLoading(false);
    }
  }, [user, range, customStart, customEnd, can]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRefreshAll = async () => {
    await Promise.all([loadAll(), onPublicDataRefresh()]);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/bootstrap-claim' : '/api/auth/login';
      const body = needsSetup
        ? { name: setupName, email: loginEmail, password: loginPassword }
        : { email: loginEmail, password: loginPassword };
      const res = await apiRequest<{ token: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      if (res.user.role !== 'admin') {
        setAuthError('This account does not have administrator privileges.');
        return;
      }
      setSessionToken(res.token);
      setNeedsSetup(false);
      onAuthChange(res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    setSessionToken(null);
    onAuthChange(null);
  };

  // Sign-In / First-Run Setup Claim Gate
  if (!user || user.role !== 'admin') {
    return (
      <div className={darkMode ? 'dark' : ''}>
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
          <div className={`${CARD_CLS} w-full max-w-md p-8 space-y-6`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-emerald-700 dark:text-emerald-400 font-semibold">
                  {settings.name} Operations Studio
                </p>
                <h1 className="text-xl font-semibold mt-1">
                  {checkingSetup ? 'Checking Studio...' : needsSetup ? 'Claim Super Admin Account' : 'Administrator Sign In'}
                </h1>
              </div>
              <button type="button" onClick={onBackToStorefront} className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer">
                <ArrowLeft className="w-3.5 h-3.5" /> Store
              </button>
            </div>
            <form onSubmit={handleLogin} className="space-y-3.5">
              {needsSetup && (
                <input required placeholder="Full Name" value={setupName} onChange={(e) => setSetupName(e.target.value)} className={INPUT_CLS} />
              )}
              <input required type="email" placeholder="Admin Email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} className={INPUT_CLS} />
              <input required type="password" minLength={needsSetup ? 8 : 1} placeholder={needsSetup ? 'Create Password (8+ chars)' : 'Password'} value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} className={INPUT_CLS} />
              {authError && <p className="text-xs text-red-600">{authError}</p>}
              <button type="submit" disabled={authBusy} className={`${BTN_PRIMARY} w-full h-10`}>
                {authBusy ? 'Signing in...' : needsSetup ? 'Initialize Studio' : 'Enter Operations Studio'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visibleGroups = ADMIN_NAV_GROUPS.filter((g) => can(g.permission) || g.id === 'overview');

  const activeGroup = ADMIN_NAV_GROUPS.find((g) => g.items.some((i) => i.id === activeView));
  const activeItem = activeGroup?.items.find((i) => i.id === activeView);

  const SidebarContent = (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5" aria-label="Admin navigation">
      {visibleGroups.map((group) => {
        const isOpen = expandedGroups[group.id] ?? false;
        return (
          <div key={group.id} className="space-y-0.5">
            <button
              type="button"
              onClick={() => setExpandedGroups((prev) => ({ ...prev, [group.id]: !isOpen }))}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              <span>{group.label}</span>
              {isOpen ? <ChevronDown className="w-3.5 h-3.5 opacity-60" /> : <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
            </button>
            {isOpen && (
              <div className="pl-2 space-y-0.5">
                {group.items.map((item) => {
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveView(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-700 text-white font-medium'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  const renderMainView = () => {
    if (activeView.startsWith('overview-')) {
      const m = activeView.replace('overview-', '') as 'dashboard' | 'analytics' | 'reports' | 'logs';
      return (
        <AdminOverviewAndAnalytics
          mode={m}
          bi={bi}
          currencySymbol={settings.currencySymbol}
          widgets={widgets}
          orders={orders}
          ingredients={ingredients}
          reviews={reviews}
          auditLogs={auditLogs}
          range={range}
          customStart={customStart}
          customEnd={customEnd}
          onChangeRange={setRange}
          onChangeCustomDates={(s, e) => {
            setCustomStart(s);
            setCustomEnd(e);
          }}
          onSaveWidgets={async (next) => {
            setWidgets(next);
            await apiRequest('/api/admin/dashboard-layout', { method: 'PUT', body: JSON.stringify({ widgets: next }) });
          }}
          onResetWidgets={async () => {
            const res = await apiRequest<{ widgets: DashboardWidgetConfig[] }>('/api/admin/dashboard-layout/reset', { method: 'POST' });
            setWidgets(res.widgets);
            notify('Dashboard widgets reset.');
          }}
        />
      );
    }

    if (activeView.startsWith('ops-')) {
      const modeMap = {
        'ops-live-orders': 'live',
        'ops-all-orders': 'all',
        'ops-history': 'history',
        'ops-kitchen': 'kitchen',
        'ops-delivery': 'delivery',
        'ops-tables': 'tables',
        'ops-reservations': 'reservations',
      } as const;
      return (
        <AdminOperations
          mode={modeMap[activeView as keyof typeof modeMap]}
          orders={orders}
          tables={tables}
          reservations={reservations}
          currencySymbol={settings.currencySymbol}
          onRefresh={handleRefreshAll}
          notify={notify}
        />
      );
    }

    if (activeView.startsWith('menu-')) {
      const m = activeView.replace('menu-', '') as 'items' | 'add' | 'categories' | 'ingredients' | 'variations' | 'addons' | 'inventory' | 'availability';
      return (
        <AdminInventoryAndProducts
          mode={m}
          dishes={dishes}
          categories={categories}
          ingredients={ingredients}
          suppliers={suppliers}
          purchases={purchases}
          currencySymbol={settings.currencySymbol}
          onRefresh={handleRefreshAll}
          notify={notify}
        />
      );
    }

    if (activeView.startsWith('cust-') || activeView.startsWith('mkt-')) {
      return (
        <AdminCustomersAndMarketing
          mode={activeView as Parameters<typeof AdminCustomersAndMarketing>[0]['mode']}
          customers={customers}
          registeredUsers={registeredUsers}
          inquiries={inquiries}
          reviews={reviews}
          coupons={coupons}
          campaigns={campaigns}
          subscribers={subscribers}
          dishes={dishes}
          currencySymbol={settings.currencySymbol}
          onRefresh={handleRefreshAll}
          notify={notify}
        />
      );
    }

    if (activeView.startsWith('cms-')) {
      if (!cms) return <div className={`${CARD_CLS} p-10 text-center text-xs text-slate-500`}>Loading CMS configuration...</div>;
      return (
        <AdminCmsBuilder
          mode={activeView as Parameters<typeof AdminCmsBuilder>[0]['mode']}
          cms={cms}
          media={media}
          onCmsUpdated={(next) => {
            setCms(next);
            onPublicDataRefresh();
          }}
          onMediaRefresh={loadAll}
          notify={notify}
        />
      );
    }

    if (activeView.startsWith('design-')) {
      if (!cms) return <div className={`${CARD_CLS} p-10 text-center text-xs text-slate-500`}>Loading theme editor...</div>;
      return (
        <AdminDesignCenter
          mode={activeView as Parameters<typeof AdminDesignCenter>[0]['mode']}
          cms={cms}
          onCmsUpdated={(next) => {
            setCms(next);
            onPublicDataRefresh();
          }}
          notify={notify}
        />
      );
    }

    return (
      <AdminFinanceAndSystem
        mode={activeView as Parameters<typeof AdminFinanceAndSystem>[0]['mode']}
        bi={bi}
        orders={orders}
        expenses={expenses}
        refunds={refunds}
        settings={settings}
        staff={staff}
        roles={roles}
        allPermissions={allPermissions}
        onRefresh={handleRefreshAll}
        notify={notify}
      />
    );
  };

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-68 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-screen sticky top-0">
          <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold tracking-wider">{settings.name} STUDIO</p>
              <p className="text-[10px] text-slate-400 uppercase">{(user.adminRole || 'super_admin').replace(/_/g, ' ')}</p>
            </div>
          </div>
          {SidebarContent}
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
            <button type="button" onClick={onBackToStorefront} className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5" /> View Live Storefront
            </button>
            <button type="button" onClick={handleLogout} className="w-full h-9 px-3 rounded-xl text-xs text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2 cursor-pointer">
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </aside>

        {/* Mobile Sidebar Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 lg:hidden flex"
              onClick={() => setMobileNavOpen(false)}
            >
              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                className="w-72 h-full bg-white dark:bg-slate-900 flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="font-semibold text-sm">{settings.name} STUDIO</span>
                  <button type="button" onClick={() => setMobileNavOpen(false)}><X className="w-4 h-4" /></button>
                </div>
                {SidebarContent}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-16 sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button type="button" onClick={() => setMobileNavOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <Menu className="w-4 h-4" />
              </button>
              <div className="text-xs truncate">
                <span className="text-slate-400">{activeGroup?.label}</span>
                <span className="mx-2 text-slate-300">/</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{activeItem?.label}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRefreshAll}
                aria-label="Refresh dashboard data"
                className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="relative w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-red-600 text-white text-[9px] font-mono font-semibold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className={`${CARD_CLS} absolute right-0 mt-2 w-80 p-4 z-50 shadow-xl space-y-3`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">Notifications</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest('/api/admin/notifications/read-all', { method: 'PATCH' });
                          loadAll();
                        }}
                        className="text-[11px] text-emerald-700 dark:text-emerald-400 cursor-pointer"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {notifications.slice(0, 10).map((n) => (
                        <div key={n.id} className={`p-2.5 rounded-xl text-xs ${n.read ? 'opacity-65' : 'bg-emerald-50/70 dark:bg-emerald-950/30'}`}>
                          <p className="font-semibold">{n.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label="Toggle admin appearance"
                className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
            {renderMainView()}
          </main>
        </div>

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-xl"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
