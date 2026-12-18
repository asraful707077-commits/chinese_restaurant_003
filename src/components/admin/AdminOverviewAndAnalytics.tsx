import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import { formatMoney, getSessionToken } from '../../lib/api';
import type {
  AuditLogRecord,
  BiAnalyticsPayload,
  DashboardWidgetConfig,
  IngredientRecord,
  OrderRecord,
  ReviewItem,
} from '../../types';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLS, CHART_COLORS, downloadAuthorizedFile } from './adminShared';

interface OverviewProps {
  mode: 'dashboard' | 'analytics' | 'reports' | 'logs';
  bi: BiAnalyticsPayload | null;
  currencySymbol: string;
  widgets: DashboardWidgetConfig[];
  orders: OrderRecord[];
  ingredients: IngredientRecord[];
  reviews: ReviewItem[];
  auditLogs: AuditLogRecord[];
  range: string;
  customStart: string;
  customEnd: string;
  onChangeRange: (r: string) => void;
  onChangeCustomDates: (s: string, e: string) => void;
  onSaveWidgets: (next: DashboardWidgetConfig[]) => Promise<void>;
  onResetWidgets: () => Promise<void>;
}

export function AdminOverviewAndAnalytics({
  mode,
  bi,
  currencySymbol,
  widgets,
  orders,
  ingredients,
  reviews,
  auditLogs,
  range,
  customStart,
  customEnd,
  onChangeRange,
  onChangeCustomDates,
  onSaveWidgets,
  onResetWidgets,
}: OverviewProps) {
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [biTab, setBiTab] = useState<'revenue' | 'orders' | 'products' | 'customers' | 'financial' | 'operational'>('revenue');
  const [logSearch, setLogSearch] = useState('');
  const [savingLayout, setSavingLayout] = useState(false);
  const token = getSessionToken();

  const moveWidget = (idx: number, dir: -1 | 1) => {
    const next = [...widgets];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    onSaveWidgets(next);
  };

  const toggleWidget = (id: string) => {
    onSaveWidgets(widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)));
  };

  const toggleSpan = (id: string) => {
    onSaveWidgets(widgets.map((w) => (w.id === id ? { ...w, span: w.span === 2 ? 1 : 2 } : w)));
  };

  if (mode === 'logs') {
    const filteredLogs = auditLogs.filter((l) => {
      if (!logSearch.trim()) return true;
      const q = logSearch.toLowerCase();
      return (
        l.action.toLowerCase().includes(q) ||
        l.entity.toLowerCase().includes(q) ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.detail.toLowerCase().includes(q)
      );
    });
    return (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Audit & Activity Logs</h2>
            <p className="text-xs text-slate-500">Tracked administrator mutations across CMS, orders, inventory, staff, and finance.</p>
          </div>
          <input
            type="search"
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            placeholder="Filter action, entity, or actor..."
            className="h-9 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs w-full sm:w-64"
          />
        </div>
        <div className={`${CARD_CLS} overflow-x-auto`}>
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Timestamp</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Entity</th>
                <th className="px-4 py-3 font-medium">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No activity events recorded yet. Admin actions appear here automatically.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium">{log.actorEmail}</td>
                    <td className="px-4 py-3 capitalize text-slate-500">{log.actorRole.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-emerald-700 dark:text-emerald-400">{log.action}</td>
                    <td className="px-4 py-3">{log.entity}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{log.detail}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (!bi) {
    return (
      <div className={`${CARD_CLS} p-12 text-center text-xs text-slate-500`}>
        Loading real-time business intelligence metrics...
      </div>
    );
  }

  const RangeBar = (
    <div className="flex flex-wrap items-center gap-2">
      {[
        { id: 'today', label: 'Today' },
        { id: 'yesterday', label: 'Yesterday' },
        { id: '7d', label: '7D' },
        { id: '30d', label: '30D' },
        { id: '90d', label: '90D' },
        { id: 'year', label: 'Year' },
        { id: 'custom', label: 'Custom' },
      ].map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChangeRange(opt.id)}
          className={`h-8 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
            range === opt.id
              ? 'bg-emerald-700 text-white'
              : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          {opt.label}
        </button>
      ))}
      {range === 'custom' && (
        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={customStart}
            onChange={(e) => onChangeCustomDates(e.target.value, customEnd)}
            className="h-8 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
          />
          <span className="text-xs text-slate-400">–</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => onChangeCustomDates(customStart, e.target.value)}
            className="h-8 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
          />
        </div>
      )}
    </div>
  );

  if (mode === 'reports') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Exportable Business Reports</h2>
            <p className="text-xs text-slate-500">Download CSV datasets or print formatted executive summaries.</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => window.print()} className={BTN_SECONDARY}>
              <Printer className="w-3.5 h-3.5" /> Print / PDF Summary
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { id: 'orders', title: 'Orders Ledger CSV', desc: 'Line-level order totals, taxes, discounts, fulfillment, and payment refs.' },
            { id: 'reservations', title: 'Reservations CSV', desc: 'Dates, seatings, guests, table assignments, and statuses.' },
            { id: 'menu', title: 'Menu Catalog CSV', desc: 'Dishes, prices, categories, availability, and collection tags.' },
            { id: 'customers', title: 'Customers CSV', desc: 'Guest emails, order counts, and lifetime revenue.' },
          ].map((rep) => (
            <div key={rep.id} className={`${CARD_CLS} p-5 flex flex-col justify-between gap-4`}>
              <div>
                <h3 className="text-sm font-semibold">{rep.title}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{rep.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => downloadAuthorizedFile(`/api/admin/export/${rep.id}`, `qinglan-${rep.id}.csv`, token)}
                className={BTN_PRIMARY}
              >
                <Download className="w-3.5 h-3.5" /> Download CSV
              </button>
            </div>
          ))}
        </div>

        <div className={`${CARD_CLS} p-6 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Executive Profit & Loss Snapshot ({range.toUpperCase()})</h3>
            {RangeBar}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <p className="text-slate-500">Gross Revenue</p>
              <p className="text-lg font-mono font-semibold mt-1">{formatMoney(bi.financials.grossRevenue, currencySymbol)}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <p className="text-slate-500">Net Sales (incl. tax/fee)</p>
              <p className="text-lg font-mono font-semibold mt-1">{formatMoney(bi.financials.netSales, currencySymbol)}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <p className="text-slate-500">COGS + Operating Exp.</p>
              <p className="text-lg font-mono font-semibold mt-1 text-amber-700 dark:text-amber-400">
                {formatMoney(bi.financials.totalCogs + bi.financials.operatingExpenses, currencySymbol)}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <p className="text-slate-500">Estimated Profit</p>
              <p className={`text-lg font-mono font-semibold mt-1 ${bi.financials.estimatedProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                {formatMoney(bi.financials.estimatedProfit, currencySymbol)}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'analytics') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Business Intelligence Center</h2>
            <p className="text-xs text-slate-500">Real database-driven metrics with revenue, cost, order, customer, and operational breakdowns.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {RangeBar}
            <button type="button" onClick={() => window.print()} className={BTN_SECONDARY}>
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3">
          {([
            ['revenue', 'Revenue Analytics'],
            ['orders', 'Order Analytics'],
            ['products', 'Product Analytics'],
            ['customers', 'Customer Analytics'],
            ['financial', 'Financial Analytics'],
            ['operational', 'Operational Analytics'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setBiTab(id)}
              className={`h-8 px-3.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                biTab === id
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {biTab === 'revenue' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className={`lg:col-span-8 ${CARD_CLS} p-5`}>
              <h3 className="text-sm font-semibold mb-4">Revenue vs Expenses & Profit Trend</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={bi.timeSeries}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#0F766E" fill="#0F766E" fillOpacity={0.18} strokeWidth={2} />
                    <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#D97706" fill="#D97706" fillOpacity={0.14} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className={`lg:col-span-4 ${CARD_CLS} p-5`}>
              <h3 className="text-sm font-semibold mb-4">Revenue by Payment Method</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={bi.orders.byPayment} dataKey="value" nameKey="name" innerRadius={56} outerRadius={88} startAngle={0} endAngle={360} paddingAngle={2}>
                      {bi.orders.byPayment.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className={`lg:col-span-12 ${CARD_CLS} p-5`}>
              <h3 className="text-sm font-semibold mb-4">Revenue by Food Category</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bi.products.byCategory}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="revenue" name="Revenue ($)" fill="#0F766E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {biTab === 'orders' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-12 grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { l: 'Total Orders', v: String(bi.orders.total) },
                { l: 'Avg Order Value', v: formatMoney(bi.orders.avgOrderValue, currencySymbol) },
                { l: 'Completed', v: String(bi.orders.completed) },
                { l: 'Cancellation Rate', v: `${bi.orders.cancellationRate}%` },
              ].map((k) => (
                <div key={k.l} className={`${CARD_CLS} p-4`}>
                  <p className="text-[11px] text-slate-500">{k.l}</p>
                  <p className="text-xl font-mono font-semibold mt-1">{k.v}</p>
                </div>
              ))}
            </div>
            <div className={`lg:col-span-7 ${CARD_CLS} p-5`}>
              <h3 className="text-sm font-semibold mb-4">Orders by Weekday</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bi.orders.byWeekday}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="orders" name="Orders" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className={`lg:col-span-5 ${CARD_CLS} p-5`}>
              <h3 className="text-sm font-semibold mb-4">Delivery vs Pickup</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={bi.orders.fulfillmentSplit} dataKey="value" nameKey="name" innerRadius={52} outerRadius={84} startAngle={0} endAngle={360}>
                      <Cell fill="#0F766E" />
                      <Cell fill="#D97706" />
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className={`lg:col-span-12 ${CARD_CLS} p-5`}>
              <h3 className="text-sm font-semibold mb-4">Peak Ordering Hours</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={bi.orders.peakHours}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="orders" stroke="#0F766E" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {biTab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className={`lg:col-span-8 ${CARD_CLS} overflow-x-auto`}>
              <div className="p-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-semibold">Best-Selling Dishes & Gross Profitability</h3>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Dish</th>
                    <th className="px-4 py-2.5 text-right">Qty</th>
                    <th className="px-4 py-2.5 text-right">Revenue</th>
                    <th className="px-4 py-2.5 text-right">Food Cost</th>
                    <th className="px-4 py-2.5 text-right">Gross Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {bi.products.ranked.map((p) => (
                    <tr key={p.dishId}>
                      <td className="px-4 py-2.5 font-medium">{p.name}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{p.quantity}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{formatMoney(p.revenue, currencySymbol)}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-500">{formatMoney(p.cost, currencySymbol)}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-emerald-700 dark:text-emerald-400">{formatMoney(p.profit, currencySymbol)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className={`lg:col-span-4 space-y-5`}>
              <div className={`${CARD_CLS} p-5`}>
                <h3 className="text-sm font-semibold mb-3">Popular Combinations</h3>
                {bi.products.popularCombinations.length === 0 ? (
                  <p className="text-xs text-slate-500">Multi-item order pairings will appear here.</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {bi.products.popularCombinations.map((c) => (
                      <li key={c.pair} className="flex justify-between gap-2">
                        <span className="text-slate-600 dark:text-slate-300">{c.pair}</span>
                        <span className="font-mono font-semibold shrink-0">{c.count}×</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className={`${CARD_CLS} p-5`}>
                <h3 className="text-sm font-semibold mb-3">Slow-Moving / Unordered Dishes</h3>
                <ul className="space-y-1.5 text-xs text-slate-500">
                  {bi.products.leastSelling.map((l) => (
                    <li key={l.dishId} className="truncate">• {l.name}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {biTab === 'customers' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { l: 'Total Ordering Guests', v: String(bi.customers.total) },
                { l: 'Returning Customers', v: String(bi.customers.returning) },
                { l: 'Retention Rate', v: `${bi.customers.retentionRate}%` },
                { l: 'Average Spend / Guest', v: formatMoney(bi.customers.avgSpending, currencySymbol) },
              ].map((k) => (
                <div key={k.l} className={`${CARD_CLS} p-4`}>
                  <p className="text-[11px] text-slate-500">{k.l}</p>
                  <p className="text-xl font-mono font-semibold mt-1">{k.v}</p>
                </div>
              ))}
            </div>
            <div className={`${CARD_CLS} overflow-x-auto`}>
              <div className="p-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-semibold">Top Customers by Revenue</h3>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Email</th>
                    <th className="px-4 py-2.5 text-right">Orders</th>
                    <th className="px-4 py-2.5 text-right">Total Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {bi.customers.topCustomers.map((c) => (
                    <tr key={c.email}>
                      <td className="px-4 py-2.5 font-medium">{c.name}</td>
                      <td className="px-4 py-2.5 text-slate-500">{c.email}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{c.orders}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold">{formatMoney(c.spent, currencySymbol)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {biTab === 'financial' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
              {[
                { l: 'Gross Revenue', v: bi.financials.grossRevenue },
                { l: 'Discounts Applied', v: -bi.financials.totalDiscounts },
                { l: 'Refunds Processed', v: -bi.financials.totalRefunds },
                { l: 'Collected Tax', v: bi.financials.totalTax },
                { l: 'Delivery Revenue', v: bi.financials.deliveryRevenue },
                { l: 'Food Cost (COGS)', v: -bi.financials.totalCogs },
                { l: 'Operating Expenses', v: -bi.financials.operatingExpenses },
                { l: 'Gross Profit', v: bi.financials.grossProfit },
                { l: 'Estimated Net Profit', v: bi.financials.estimatedProfit },
              ].map((m) => (
                <div key={m.l} className={`${CARD_CLS} p-4`}>
                  <p className="text-[11px] text-slate-500">{m.l}</p>
                  <p className={`text-lg font-mono font-semibold mt-1 ${m.v < 0 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                    {formatMoney(Math.abs(m.v), currencySymbol)}{m.v < 0 ? ' (-)' : ''}
                  </p>
                </div>
              ))}
            </div>
            <div className={`lg:col-span-5 ${CARD_CLS} p-5`}>
              <h3 className="text-sm font-semibold mb-4">Expenses by Category</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bi.expensesByCategory} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={90} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#D97706" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {biTab === 'operational' && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { l: 'Avg Prep Time', v: `${bi.operations.avgPrepMinutes} min` },
              { l: 'Est. Avg Delivery Time', v: `${bi.operations.avgDeliveryMinutes} min` },
              { l: 'Table Utilization', v: `${bi.operations.tableUtilization}%` },
              { l: 'Reservation Occupancy', v: `${bi.operations.reservationOccupancy}%` },
              { l: 'Active Dining Tables', v: String(bi.operations.activeTables) },
              { l: 'Occupied / Reserved', v: String(bi.operations.occupiedTables) },
              { l: 'Active Reservations', v: String(bi.operations.activeReservations) },
              { l: 'Low-Stock Ingredients', v: String(bi.operations.lowStockCount) },
            ].map((k) => (
              <div key={k.l} className={`${CARD_CLS} p-5`}>
                <p className="text-[11px] text-slate-500">{k.l}</p>
                <p className="text-2xl font-mono font-semibold mt-1">{k.v}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Customizable Dashboard Mode
  const lowStockItems = ingredients.filter((i) => i.stockQty <= i.reorderLevel);
  const renderWidgetBody = (w: DashboardWidgetConfig) => {
    switch (w.type) {
      case 'revenue_overview':
        return (
          <div>
            <p className="text-2xl font-mono font-semibold text-emerald-700 dark:text-emerald-400">
              {formatMoney(bi.financials.netSales, currencySymbol)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Gross {formatMoney(bi.financials.grossRevenue, currencySymbol)} · Profit {formatMoney(bi.financials.estimatedProfit, currencySymbol)}
            </p>
          </div>
        );
      case 'today_orders':
        return (
          <div>
            <p className="text-2xl font-mono font-semibold">{bi.orders.total}</p>
            <p className="text-[11px] text-slate-500 mt-1">Avg order {formatMoney(bi.orders.avgOrderValue, currencySymbol)}</p>
          </div>
        );
      case 'pending_orders':
        return (
          <div>
            <p className="text-2xl font-mono font-semibold text-amber-600 dark:text-amber-400">{bi.orders.pending}</p>
            <p className="text-[11px] text-slate-500 mt-1">{bi.orders.completed} completed in period</p>
          </div>
        );
      case 'active_reservations':
        return (
          <div>
            <p className="text-2xl font-mono font-semibold">{bi.operations.activeReservations}</p>
            <p className="text-[11px] text-slate-500 mt-1">{bi.operations.reservationOccupancy}% occupancy across {bi.operations.activeTables} tables</p>
          </div>
        );
      case 'sales_chart':
        return (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={bi.timeSeries}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#0F766E" fill="#0F766E" fillOpacity={0.16} strokeWidth={2} />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#D97706" fill="#D97706" fillOpacity={0.1} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        );
      case 'order_status':
        return (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={bi.orders.byStatus} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} startAngle={0} endAngle={360}>
                  {bi.orders.byStatus.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        );
      case 'popular_dishes':
        return (
          <ul className="space-y-2.5 text-xs">
            {bi.products.ranked.slice(0, 5).map((d) => (
              <li key={d.dishId} className="flex items-center justify-between gap-2">
                <span className="truncate font-medium">{d.name}</span>
                <span className="font-mono text-slate-500 shrink-0">{d.quantity}× · {formatMoney(d.revenue, currencySymbol)}</span>
              </li>
            ))}
          </ul>
        );
      case 'recent_transactions':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-3">Order</th>
                  <th className="py-2 pr-3">Guest</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {orders.slice(0, 5).map((o) => (
                  <tr key={o.id}>
                    <td className="py-2 pr-3 font-mono font-medium">{o.orderNumber}</td>
                    <td className="py-2 pr-3 truncate max-w-[140px]">{o.customerName}</td>
                    <td className="py-2 pr-3 capitalize text-slate-500">{o.status.replace(/_/g, ' ')}</td>
                    <td className="py-2 text-right font-mono">{formatMoney(o.total, currencySymbol)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case 'low_stock':
        return lowStockItems.length === 0 ? (
          <p className="text-xs text-emerald-700 dark:text-emerald-400">All ingredients are above reorder levels.</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {lowStockItems.map((ing) => (
              <li key={ing.id} className="flex items-center justify-between gap-2 text-amber-700 dark:text-amber-400">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {ing.name}
                </span>
                <span className="font-mono shrink-0">{ing.stockQty} {ing.unit}</span>
              </li>
            ))}
          </ul>
        );
      case 'customer_activity':
        return (
          <div className="space-y-2 text-xs">
            <p className="flex justify-between"><span>Total Guests</span><strong className="font-mono">{bi.customers.total}</strong></p>
            <p className="flex justify-between"><span>Returning</span><strong className="font-mono">{bi.customers.returning}</strong></p>
            <p className="flex justify-between"><span>Retention Rate</span><strong className="font-mono">{bi.customers.retentionRate}%</strong></p>
          </div>
        );
      case 'recent_reviews':
        return (
          <ul className="space-y-2 text-xs">
            {reviews.slice(0, 3).map((r) => (
              <li key={r.id} className="border-b border-slate-100 dark:border-slate-800 pb-2 last:border-0">
                <p className="font-medium">{r.author} · {r.rating}/5</p>
                <p className="text-slate-500 line-clamp-1 mt-0.5">“{r.quote}”</p>
              </li>
            ))}
          </ul>
        );
      case 'business_performance':
        return (
          <div className="space-y-2 text-xs">
            <p className="flex justify-between"><span>Gross Profit</span><strong className="font-mono text-emerald-700 dark:text-emerald-400">{formatMoney(bi.financials.grossProfit, currencySymbol)}</strong></p>
            <p className="flex justify-between"><span>COGS</span><strong className="font-mono">{formatMoney(bi.financials.totalCogs, currencySymbol)}</strong></p>
            <p className="flex justify-between"><span>Operating Exp.</span><strong className="font-mono">{formatMoney(bi.financials.operatingExpenses, currencySymbol)}</strong></p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Executive Operations Dashboard</h2>
          <p className="text-xs text-slate-500">Live metrics calculated from persisted orders, costs, expenses, inventory, and reservations.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {RangeBar}
          <button type="button" onClick={() => setCustomizeOpen((v) => !v)} className={BTN_SECONDARY}>
            <SlidersHorizontal className="w-3.5 h-3.5" /> Customize Widgets
          </button>
        </div>
      </div>

      {customizeOpen && (
        <div className={`${CARD_CLS} p-5 space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Dashboard Layout Manager</h3>
              <p className="text-[11px] text-slate-500">Toggle visibility, resize widget span, or reorder widgets. Changes save automatically.</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onResetWidgets} className={BTN_SECONDARY}>
                <RotateCcw className="w-3.5 h-3.5" /> Reset Default
              </button>
              <button
                type="button"
                disabled={savingLayout}
                onClick={async () => {
                  setSavingLayout(true);
                  await onSaveWidgets(widgets);
                  setSavingLayout(false);
                  setCustomizeOpen(false);
                }}
                className={BTN_PRIMARY}
              >
                <Save className="w-3.5 h-3.5" /> Done
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {widgets.map((w, idx) => (
              <div key={w.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                <span className={`truncate ${w.visible ? 'font-medium' : 'text-slate-400 line-through'}`}>{w.title}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => moveWidget(idx, -1)} aria-label="Move up" className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                  <button type="button" onClick={() => moveWidget(idx, 1)} aria-label="Move down" className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                  <button type="button" onClick={() => toggleSpan(w.id)} aria-label="Resize" className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer">
                    {w.span === 2 ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                  </button>
                  <button type="button" onClick={() => toggleWidget(w.id)} aria-label="Toggle visibility" className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer">
                    {w.visible ? <Eye className="w-3 h-3 text-emerald-600" /> : <EyeOff className="w-3 h-3 text-slate-400" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {widgets.filter((w) => w.visible).map((w) => (
          <div key={w.id} className={`${CARD_CLS} p-5 ${w.span === 2 ? 'md:col-span-2' : ''}`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{w.title}</h3>
            </div>
            {renderWidgetBody(w)}
          </div>
        ))}
      </div>
    </div>
  );
}
