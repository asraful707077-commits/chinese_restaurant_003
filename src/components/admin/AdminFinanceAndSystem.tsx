import { useState } from 'react';
import { Download, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { apiRequest, formatMoney, getSessionToken } from '../../lib/api';
import type {
  AdminRole,
  BiAnalyticsPayload,
  ExpenseRecord,
  OrderRecord,
  PermissionKey,
  RefundRecord,
  RestaurantSettings,
  UserProfile,
} from '../../types';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLS, INPUT_CLS, downloadAuthorizedFile } from './adminShared';

interface Props {
  mode:
    | 'fin-revenue'
    | 'fin-expenses'
    | 'fin-payments'
    | 'fin-refunds'
    | 'fin-tax'
    | 'fin-discounts'
    | 'fin-reports'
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
  bi: BiAnalyticsPayload | null;
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  refunds: RefundRecord[];
  settings: RestaurantSettings;
  staff: UserProfile[];
  roles: { key: AdminRole; label: string; permissions: PermissionKey[] }[];
  allPermissions: PermissionKey[];
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
}

export function AdminFinanceAndSystem({
  mode,
  bi,
  orders,
  expenses,
  refunds,
  settings,
  staff,
  roles,
  allPermissions,
  onRefresh,
  notify,
}: Props) {
  const token = getSessionToken();
  const [draftSettings, setDraftSettings] = useState<RestaurantSettings>(settings);
  const [newExp, setNewExp] = useState({ title: '', category: 'ingredients' as ExpenseRecord['category'], amount: 0, date: new Date().toISOString().slice(0, 10), vendor: '', notes: '' });
  const [newRef, setNewRef] = useState({ orderId: orders[0]?.id || '', amount: 0, reason: '' });
  const [newStaff, setNewStaff] = useState({ name: '', email: '', password: '', adminRole: 'restaurant_manager' as AdminRole });

  const saveSettings = async (patch: Partial<RestaurantSettings>) => {
    try {
      await apiRequest('/api/admin/settings', { method: 'PATCH', body: JSON.stringify(patch) });
      await onRefresh();
      notify('Settings saved to database.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save settings.');
    }
  };

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/expenses', { method: 'POST', body: JSON.stringify(newExp) });
      setNewExp({ ...newExp, title: '', amount: 0, vendor: '', notes: '' });
      await onRefresh();
      notify('Expense logged.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to log expense.');
    }
  };

  const createRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/refunds', { method: 'POST', body: JSON.stringify(newRef) });
      setNewRef({ ...newRef, amount: 0, reason: '' });
      await onRefresh();
      notify('Refund processed.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to process refund.');
    }
  };

  const createStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/staff', { method: 'POST', body: JSON.stringify(newStaff) });
      setNewStaff({ name: '', email: '', password: '', adminRole: 'restaurant_manager' });
      await onRefresh();
      notify('Staff account created.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add staff.');
    }
  };

  // FINANCE SCREENS
  if (mode === 'fin-expenses') {
    return (
      <div className="space-y-5">
        <div className={`${CARD_CLS} p-5`}>
          <h3 className="text-sm font-semibold mb-3">Log Operating Expense</h3>
          <form onSubmit={addExpense} className="grid grid-cols-1 md:grid-cols-6 gap-3">
            <input required placeholder="Expense title" value={newExp.title} onChange={(e) => setNewExp({ ...newExp, title: e.target.value })} className={INPUT_CLS} />
            <select value={newExp.category} onChange={(e) => setNewExp({ ...newExp, category: e.target.value as ExpenseRecord['category'] })} className={INPUT_CLS}>
              {['ingredients', 'payroll', 'rent', 'utilities', 'marketing', 'equipment', 'other'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input required type="number" step="0.01" placeholder="Amount" value={newExp.amount || ''} onChange={(e) => setNewExp({ ...newExp, amount: Number(e.target.value) })} className={INPUT_CLS} />
            <input required type="date" value={newExp.date} onChange={(e) => setNewExp({ ...newExp, date: e.target.value })} className={INPUT_CLS} />
            <input required placeholder="Vendor" value={newExp.vendor} onChange={(e) => setNewExp({ ...newExp, vendor: e.target.value })} className={INPUT_CLS} />
            <button type="submit" className={BTN_PRIMARY}><Plus className="w-3.5 h-3.5" /> Add</button>
          </form>
        </div>

        <div className={`${CARD_CLS} overflow-x-auto`}>
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {expenses.map((ex) => (
                <tr key={ex.id}>
                  <td className="px-4 py-3 font-mono">{ex.date}</td>
                  <td className="px-4 py-3 font-medium">{ex.title}</td>
                  <td className="px-4 py-3 capitalize text-slate-500">{ex.category}</td>
                  <td className="px-4 py-3">{ex.vendor}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-amber-700 dark:text-amber-400">
                    {formatMoney(ex.amount, settings.currencySymbol)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/expenses/${ex.id}`, { method: 'DELETE' });
                        await onRefresh();
                      }}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'fin-refunds') {
    return (
      <div className="space-y-5">
        <div className={`${CARD_CLS} p-5`}>
          <h3 className="text-sm font-semibold mb-3">Process Order Refund</h3>
          <form onSubmit={createRefund} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select value={newRef.orderId} onChange={(e) => setNewRef({ ...newRef, orderId: e.target.value })} className={INPUT_CLS}>
              {orders.map((o) => <option key={o.id} value={o.id}>{o.orderNumber} — {formatMoney(o.total, settings.currencySymbol)}</option>)}
            </select>
            <input required type="number" step="0.01" placeholder="Refund amount" value={newRef.amount || ''} onChange={(e) => setNewRef({ ...newRef, amount: Number(e.target.value) })} className={INPUT_CLS} />
            <input required placeholder="Reason" value={newRef.reason} onChange={(e) => setNewRef({ ...newRef, reason: e.target.value })} className={INPUT_CLS} />
            <button type="submit" className={BTN_PRIMARY}>Issue Refund</button>
          </form>
        </div>

        <div className={`${CARD_CLS} overflow-x-auto`}>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Processed By</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {refunds.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No refunds recorded.</td></tr>
              ) : (
                refunds.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-mono font-semibold">{r.orderNumber}</td>
                    <td className="px-4 py-3">{r.reason}</td>
                    <td className="px-4 py-3 text-slate-500">{r.processedBy}</td>
                    <td className="px-4 py-3 text-right font-mono text-red-600">{formatMoney(r.amount, settings.currencySymbol)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'fin-revenue' || mode === 'fin-payments' || mode === 'fin-discounts' || mode === 'fin-reports') {
    return (
      <div className="space-y-5">
        {bi && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { l: 'Gross Revenue', v: bi.financials.grossRevenue },
              { l: 'Net Sales', v: bi.financials.netSales },
              { l: 'Discounts', v: bi.financials.totalDiscounts },
              { l: 'Estimated Profit', v: bi.financials.estimatedProfit },
            ].map((k) => (
              <div key={k.l} className={`${CARD_CLS} p-5`}>
                <p className="text-[11px] text-slate-500">{k.l}</p>
                <p className="text-xl font-mono font-semibold mt-1">{formatMoney(k.v, settings.currencySymbol)}</p>
              </div>
            ))}
          </div>
        )}
        <div className={`${CARD_CLS} overflow-x-auto`}>
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Payment Ref</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3 text-right">Discount</th>
                <th className="px-4 py-3 text-right">Tax</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono font-medium">{o.orderNumber}</td>
                  <td className="px-4 py-3 font-mono text-slate-500">{o.paymentRef}</td>
                  <td className="px-4 py-3 uppercase text-[11px]">{o.paymentMethod}</td>
                  <td className="px-4 py-3 text-right font-mono">{formatMoney(o.discount, settings.currencySymbol)}</td>
                  <td className="px-4 py-3 text-right font-mono">{formatMoney(o.tax, settings.currencySymbol)}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold">{formatMoney(o.total, settings.currencySymbol)}</td>
                  <td className="px-4 py-3 capitalize">{o.paymentStatus.replace(/_/g, ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'fin-tax' || mode === 'sys-delivery') {
    return (
      <div className={`${CARD_CLS} p-6 max-w-xl space-y-4`}>
        <h2 className="text-base font-semibold">{mode === 'fin-tax' ? 'Tax Rate & Currency Settings' : 'Delivery Pricing & Thresholds'}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs">
            <span className="text-slate-500">Tax Rate (decimal, e.g. 0.08875)</span>
            <input type="number" step="0.0001" value={draftSettings.taxRate} onChange={(e) => setDraftSettings({ ...draftSettings, taxRate: Number(e.target.value) })} className={INPUT_CLS} />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-slate-500">Delivery Fee ($)</span>
            <input type="number" step="0.5" value={draftSettings.deliveryFee} onChange={(e) => setDraftSettings({ ...draftSettings, deliveryFee: Number(e.target.value) })} className={INPUT_CLS} />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-slate-500">Free Delivery Threshold ($)</span>
            <input type="number" step="1" value={draftSettings.freeDeliveryThreshold} onChange={(e) => setDraftSettings({ ...draftSettings, freeDeliveryThreshold: Number(e.target.value) })} className={INPUT_CLS} />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-slate-500">Currency Symbol</span>
            <input value={draftSettings.currencySymbol} onChange={(e) => setDraftSettings({ ...draftSettings, currencySymbol: e.target.value })} className={INPUT_CLS} />
          </label>
        </div>
        <button type="button" onClick={() => saveSettings({ taxRate: draftSettings.taxRate, deliveryFee: draftSettings.deliveryFee, freeDeliveryThreshold: draftSettings.freeDeliveryThreshold, currencySymbol: draftSettings.currencySymbol })} className={BTN_PRIMARY}>
          Save Settings
        </button>
      </div>
    );
  }

  // SYSTEM: ROLES & STAFF
  if (mode === 'sys-roles' || mode === 'sys-permissions') {
    return (
      <div className="space-y-6">
        {mode === 'sys-roles' && (
          <div className={`${CARD_CLS} p-5 space-y-4`}>
            <h3 className="text-sm font-semibold">Add Admin Staff Account</h3>
            <form onSubmit={createStaff} className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <input required placeholder="Full Name" value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} className={INPUT_CLS} />
              <input required type="email" placeholder="Work Email" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} className={INPUT_CLS} />
              <input required type="password" minLength={8} placeholder="Password (8+ chars)" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} className={INPUT_CLS} />
              <select value={newStaff.adminRole} onChange={(e) => setNewStaff({ ...newStaff, adminRole: e.target.value as AdminRole })} className={INPUT_CLS}>
                {roles.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
              </select>
              <button type="submit" className={BTN_PRIMARY}>Create Staff</button>
            </form>

            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Email</th>
                    <th className="px-4 py-2.5">Role</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {staff.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-2.5 font-medium">{s.name}</td>
                      <td className="px-4 py-2.5 text-slate-500">{s.email}</td>
                      <td className="px-4 py-2.5">
                        <select
                          value={s.adminRole || 'super_admin'}
                          onChange={async (e) => {
                            await apiRequest(`/api/admin/staff/${s.id}`, { method: 'PATCH', body: JSON.stringify({ adminRole: e.target.value }) });
                            await onRefresh();
                          }}
                          className="h-8 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                        >
                          {roles.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-2.5">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={s.active}
                            onChange={async (e) => {
                              await apiRequest(`/api/admin/staff/${s.id}`, { method: 'PATCH', body: JSON.stringify({ active: e.target.checked }) });
                              await onRefresh();
                            }}
                          />
                          {s.active ? 'Active' : 'Disabled'}
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className={`${CARD_CLS} overflow-x-auto`}>
          <div className="p-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold">Role Permission Matrix (Enforced Server-Side)</h3>
          </div>
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Permission</th>
                {roles.map((r) => <th key={r.key} className="px-3 py-2.5 text-center">{r.label.split(' ')[0]}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {allPermissions.map((perm) => (
                <tr key={perm}>
                  <td className="px-4 py-2 font-mono capitalize">{perm}</td>
                  {roles.map((r) => (
                    <td key={r.key} className="px-3 py-2 text-center">
                      {r.permissions.includes(perm) ? (
                        <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-600" />
                      ) : (
                        <span className="inline-block w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // SYSTEM: BACKUP & SECURITY
  if (mode === 'sys-backup') {
    return (
      <div className={`${CARD_CLS} p-6 max-w-xl space-y-4`}>
        <h2 className="text-base font-semibold">Database & Backup Snapshots</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          All orders, reservations, menu items, inventory, expenses, themes, and CMS history are stored atomically in your persistent server database. Export a clean JSON snapshot below (password hashes excluded).
        </p>
        <button
          type="button"
          onClick={() => downloadAuthorizedFile('/api/admin/backup', 'qinglan-backup.json', token)}
          className={BTN_PRIMARY}
        >
          <Download className="w-3.5 h-3.5" /> Download Full Database Backup (.json)
        </button>
      </div>
    );
  }

  if (mode === 'sys-security') {
    return (
      <div className={`${CARD_CLS} p-6 max-w-2xl space-y-4`}>
        <h2 className="text-base font-semibold flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-700" /> Security Safeguards Active</h2>
        <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <li>• All administrator sessions use signed in-memory Bearer tokens (never written to browser storage).</li>
          <li>• Staff and customer passwords are hashed with salted scrypt and compared in constant time.</li>
          <li>• Every protected admin endpoint verifies granular role permissions on the server before mutating data.</li>
          <li>• Image uploads are validated for PNG/JPEG/WebP, capped at 3 MB, and strictly confined to the uploads folder.</li>
          <li>• Order totals, coupons, delivery fees, taxes, and table allocations are calculated exclusively on the server.</li>
        </ul>
      </div>
    );
  }

  if (mode === 'sys-hours') {
    return (
      <div className={`${CARD_CLS} p-6 max-w-2xl space-y-4`}>
        <h2 className="text-base font-semibold">Opening Hours</h2>
        <div className="space-y-3">
          {draftSettings.hours.map((h, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input value={h.dayLabel} onChange={(e) => {
                const next = [...draftSettings.hours];
                next[i] = { ...next[i], dayLabel: e.target.value };
                setDraftSettings({ ...draftSettings, hours: next });
              }} className={INPUT_CLS} />
              <input value={h.lunch} onChange={(e) => {
                const next = [...draftSettings.hours];
                next[i] = { ...next[i], lunch: e.target.value };
                setDraftSettings({ ...draftSettings, hours: next });
              }} className={INPUT_CLS} />
              <input value={h.dinner} onChange={(e) => {
                const next = [...draftSettings.hours];
                next[i] = { ...next[i], dinner: e.target.value };
                setDraftSettings({ ...draftSettings, hours: next });
              }} className={INPUT_CLS} />
            </div>
          ))}
        </div>
        <button type="button" onClick={() => saveSettings({ hours: draftSettings.hours })} className={BTN_PRIMARY}>Save Hours</button>
      </div>
    );
  }

  if (mode === 'sys-notifications') {
    const n = draftSettings.notifications || { newOrders: true, lowStock: true, reservations: true, reviews: true, refunds: true };
    return (
      <div className={`${CARD_CLS} p-6 max-w-xl space-y-4`}>
        <h2 className="text-base font-semibold">Admin Notification Preferences</h2>
        <div className="space-y-3 text-xs">
          {(Object.keys(n) as (keyof typeof n)[]).map((k) => (
            <label key={k} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
              <span className="capitalize font-medium">{k.replace(/([A-Z])/g, ' $1')}</span>
              <input
                type="checkbox"
                checked={n[k]}
                onChange={(e) => setDraftSettings({ ...draftSettings, notifications: { ...n, [k]: e.target.checked } })}
              />
            </label>
          ))}
        </div>
        <button type="button" onClick={() => saveSettings({ notifications: draftSettings.notifications })} className={BTN_PRIMARY}>Save Preferences</button>
      </div>
    );
  }

  if (mode === 'sys-payments') {
    const pm = draftSettings.paymentMethods || { card: true, applePay: true, cod: true };
    return (
      <div className={`${CARD_CLS} p-6 max-w-xl space-y-4`}>
        <h2 className="text-base font-semibold">Accepted Payment Methods</h2>
        <div className="space-y-3 text-xs">
          {(Object.keys(pm) as (keyof typeof pm)[]).map((k) => (
            <label key={k} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
              <span className="uppercase font-medium">{k === 'cod' ? 'Pay on Pickup / Delivery' : k}</span>
              <input
                type="checkbox"
                checked={pm[k]}
                onChange={(e) => setDraftSettings({ ...draftSettings, paymentMethods: { ...pm, [k]: e.target.checked } })}
              />
            </label>
          ))}
        </div>
        <button type="button" onClick={() => saveSettings({ paymentMethods: draftSettings.paymentMethods })} className={BTN_PRIMARY}>Save Payment Settings</button>
      </div>
    );
  }

  // General Settings & Restaurant Info
  return (
    <div className={`${CARD_CLS} p-6 max-w-2xl space-y-4`}>
      <h2 className="text-base font-semibold">{mode === 'sys-info' ? 'Restaurant Information' : 'General Store Settings'}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="space-y-1 text-xs">
          <span className="text-slate-500">Restaurant Name</span>
          <input value={draftSettings.name} onChange={(e) => setDraftSettings({ ...draftSettings, name: e.target.value })} className={INPUT_CLS} />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-500">Chinese Mark</span>
          <input value={draftSettings.chineseMark} onChange={(e) => setDraftSettings({ ...draftSettings, chineseMark: e.target.value })} className={INPUT_CLS} />
        </label>
        <label className="space-y-1 text-xs sm:col-span-2">
          <span className="text-slate-500">Tagline</span>
          <input value={draftSettings.tagline} onChange={(e) => setDraftSettings({ ...draftSettings, tagline: e.target.value })} className={INPUT_CLS} />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-500">Address</span>
          <input value={draftSettings.address} onChange={(e) => setDraftSettings({ ...draftSettings, address: e.target.value })} className={INPUT_CLS} />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-500">City</span>
          <input value={draftSettings.city} onChange={(e) => setDraftSettings({ ...draftSettings, city: e.target.value })} className={INPUT_CLS} />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-500">Phone</span>
          <input value={draftSettings.phone} onChange={(e) => setDraftSettings({ ...draftSettings, phone: e.target.value })} className={INPUT_CLS} />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-500">Concierge Email</span>
          <input value={draftSettings.email} onChange={(e) => setDraftSettings({ ...draftSettings, email: e.target.value })} className={INPUT_CLS} />
        </label>
      </div>
      <div className="flex flex-wrap gap-4 text-xs pt-2">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={draftSettings.acceptingOrders} onChange={(e) => setDraftSettings({ ...draftSettings, acceptingOrders: e.target.checked })} />
          Accepting Online Orders
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={draftSettings.acceptingReservations} onChange={(e) => setDraftSettings({ ...draftSettings, acceptingReservations: e.target.checked })} />
          Accepting Reservations
        </label>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => saveSettings(draftSettings)} className={BTN_PRIMARY}>Save Changes</button>
        <button type="button" onClick={() => setDraftSettings(settings)} className={BTN_SECONDARY}>Reset</button>
      </div>
    </div>
  );
}
