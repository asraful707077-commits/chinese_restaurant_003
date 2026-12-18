import { useState } from 'react';
import { Plus, Star, Trash2 } from 'lucide-react';
import { apiRequest, formatMoney } from '../../lib/api';
import type {
  CampaignRecord,
  CouponRecord,
  DishItem,
  InquiryRecord,
  NewsletterSubscriber,
  ReviewItem,
  UserProfile,
} from '../../types';
import { BTN_PRIMARY, CARD_CLS, INPUT_CLS } from './adminShared';

export interface CustomerSummaryRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  registered: boolean;
  active: boolean;
  ordersCount: number;
  totalSpent: number;
  reservationsCount: number;
  lastActivity: string;
}

interface Props {
  mode:
    | 'cust-directory'
    | 'cust-profiles'
    | 'cust-segments'
    | 'cust-feedback'
    | 'cust-reviews'
    | 'mkt-promotions'
    | 'mkt-coupons'
    | 'mkt-campaigns'
    | 'mkt-loyalty'
    | 'mkt-featured'
    | 'mkt-newsletter';
  customers: CustomerSummaryRow[];
  registeredUsers: UserProfile[];
  inquiries: InquiryRecord[];
  reviews: ReviewItem[];
  coupons: CouponRecord[];
  campaigns: CampaignRecord[];
  subscribers: NewsletterSubscriber[];
  dishes: DishItem[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
}

export function AdminCustomersAndMarketing({
  mode,
  customers,
  registeredUsers,
  inquiries,
  reviews,
  coupons,
  campaigns,
  subscribers,
  dishes,
  currencySymbol,
  onRefresh,
  notify,
}: Props) {
  const [search, setSearch] = useState('');
  const [newCoupon, setNewCoupon] = useState({ code: '', description: '', discountType: 'percent' as 'percent' | 'fixed', value: 15, minOrder: 50, maxUses: 100, expiresAt: '2027-06-30' });
  const [newCampaign, setNewCampaign] = useState({ title: '', channel: 'banner' as CampaignRecord['channel'], couponCode: 'LANTERN15', message: '', status: 'active' as CampaignRecord['status'], startDate: new Date().toISOString().slice(0, 10), endDate: '2027-06-30' });
  const [newReview, setNewReview] = useState({ author: '', role: 'Guest', source: 'Direct', quote: '', dishMentioned: '21-Day Peking Duck', rating: 5 });

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', { method: 'POST', body: JSON.stringify(newCoupon) });
      setNewCoupon({ ...newCoupon, code: '', description: '' });
      await onRefresh();
      notify('Coupon created.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create coupon.');
    }
  };

  const createCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/campaigns', { method: 'POST', body: JSON.stringify(newCampaign) });
      setNewCampaign({ ...newCampaign, title: '', message: '' });
      await onRefresh();
      notify('Campaign created.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create campaign.');
    }
  };

  const createReview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/reviews', { method: 'POST', body: JSON.stringify(newReview) });
      setNewReview({ author: '', role: 'Guest', source: 'Direct', quote: '', dishMentioned: '21-Day Peking Duck', rating: 5 });
      await onRefresh();
      notify('Review added.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to add review.');
    }
  };

  const adjustLoyalty = async (userId: string, deltaPoints: number) => {
    try {
      await apiRequest(`/api/admin/customers/${userId}/loyalty`, { method: 'PATCH', body: JSON.stringify({ deltaPoints }) });
      await onRefresh();
      notify(`Updated loyalty points (${deltaPoints > 0 ? '+' : ''}${deltaPoints}).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to adjust loyalty points.');
    }
  };

  const toggleDishFlag = async (dish: DishItem, field: 'featured' | 'chefSpecial' | 'popular') => {
    try {
      await apiRequest(`/api/admin/dishes/${dish.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: !dish[field] }),
      });
      await onRefresh();
      notify(`Updated ${dish.name}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  if (mode === 'cust-feedback') {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Customer Inquiries & Private Dining Feedback</h2>
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <div className={`${CARD_CLS} p-8 text-center text-xs text-slate-500`}>No inquiries yet.</div>
          ) : (
            inquiries.map((inq) => (
              <div key={inq.id} className={`${CARD_CLS} p-5 flex flex-col sm:flex-row justify-between gap-4`}>
                <div>
                  <p className="text-sm font-semibold">{inq.subject}</p>
                  <p className="text-xs text-slate-500">{inq.name} · {inq.email}</p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-2">{inq.message}</p>
                </div>
                <select
                  value={inq.status}
                  onChange={async (e) => {
                    await apiRequest(`/api/admin/inquiries/${inq.id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) });
                    await onRefresh();
                  }}
                  className="h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs self-start"
                >
                  <option value="new">New</option>
                  <option value="replied">Replied</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (mode === 'cust-reviews') {
    return (
      <div className="space-y-5">
        <div className={`${CARD_CLS} p-5`}>
          <h3 className="text-sm font-semibold mb-3">Add Verified Guest Review</h3>
          <form onSubmit={createReview} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input required placeholder="Guest Name" value={newReview.author} onChange={(e) => setNewReview({ ...newReview, author: e.target.value })} className={INPUT_CLS} />
            <input placeholder="Role (e.g. Regular Diner)" value={newReview.role} onChange={(e) => setNewReview({ ...newReview, role: e.target.value })} className={INPUT_CLS} />
            <input placeholder="Dish Mentioned" value={newReview.dishMentioned} onChange={(e) => setNewReview({ ...newReview, dishMentioned: e.target.value })} className={INPUT_CLS} />
            <textarea required minLength={10} placeholder="Quote..." value={newReview.quote} onChange={(e) => setNewReview({ ...newReview, quote: e.target.value })} className="md:col-span-2 p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" rows={2} />
            <div className="flex items-end gap-2">
              <select value={newReview.rating} onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })} className={INPUT_CLS}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
              </select>
              <button type="submit" className={BTN_PRIMARY}>Add</button>
            </div>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((rev) => (
            <div key={rev.id} className={`${CARD_CLS} p-5 flex flex-col gap-3`}>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-current" />)}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/admin/reviews/${rev.id}`, { method: 'DELETE' });
                    await onRefresh();
                  }}
                  className="text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs leading-relaxed">“{rev.quote}”</p>
              <p className="text-[11px] text-slate-500">{rev.author} · {rev.dishMentioned}</p>
              <label className="flex items-center gap-2 text-[11px] cursor-pointer mt-auto">
                <input
                  type="checkbox"
                  checked={rev.approved !== false}
                  onChange={async (e) => {
                    await apiRequest(`/api/admin/reviews/${rev.id}`, { method: 'PATCH', body: JSON.stringify({ approved: e.target.checked }) });
                    await onRefresh();
                  }}
                />
                Published on Storefront
              </label>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'cust-directory' || mode === 'cust-profiles' || mode === 'cust-segments') {
    const filtered = customers.filter((c) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q);
    });
    const getSeg = (c: CustomerSummaryRow) => (c.totalSpent >= 200 ? 'VIP' : c.ordersCount >= 2 ? 'Regular' : 'New');

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">
              {mode === 'cust-segments' ? 'Customer Segmentation (Spend & Frequency)' : 'Customer Directory & Profiles'}
            </h2>
            <p className="text-xs text-slate-500">{filtered.length} guest profiles</p>
          </div>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search guest name or email..." className="h-9 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs w-64" />
        </div>

        {mode === 'cust-segments' && (
          <div className="grid grid-cols-3 gap-4">
            {['VIP', 'Regular', 'New'].map((seg) => {
              const count = customers.filter((c) => getSeg(c) === seg).length;
              return (
                <div key={seg} className={`${CARD_CLS} p-5`}>
                  <p className="text-xs text-slate-500">{seg} Tier</p>
                  <p className="text-2xl font-mono font-semibold mt-1">{count}</p>
                </div>
              );
            })}
          </div>
        )}

        <div className={`${CARD_CLS} overflow-x-auto`}>
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
              <tr>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Segment</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Reservations</th>
                <th className="px-4 py-3 text-right">Lifetime Spend</th>
                <th className="px-4 py-3">Account</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((c) => (
                <tr key={c.email}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{c.name}</p>
                    <p className="text-[11px] text-slate-500">{c.email}</p>
                  </td>
                  <td className="px-4 py-3 font-medium">{getSeg(c)}</td>
                  <td className="px-4 py-3 text-right font-mono">{c.ordersCount}</td>
                  <td className="px-4 py-3 text-right font-mono">{c.reservationsCount}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold">{formatMoney(c.totalSpent, currencySymbol)}</td>
                  <td className="px-4 py-3">{c.registered ? 'Registered' : 'Guest Checkout'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'mkt-featured') {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Featured & Signature Dish Merchandising</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {dishes.map((d) => (
            <div key={d.id} className={`${CARD_CLS} p-4 space-y-2.5`}>
              <p className="text-sm font-medium truncate">{d.name}</p>
              <div className="flex flex-wrap gap-2 text-[11px]">
                {(['featured', 'chefSpecial', 'popular'] as const).map((flag) => (
                  <button
                    key={flag}
                    type="button"
                    onClick={() => toggleDishFlag(d, flag)}
                    className={`px-3 py-1 rounded-full border cursor-pointer ${
                      d[flag]
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'border-slate-300 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    {flag === 'chefSpecial' ? "Chef's Pick" : flag === 'popular' ? 'Popular' : 'Featured'}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'mkt-loyalty') {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Loyalty Points Program</h2>
        <p className="text-xs text-slate-500">Registered customer accounts earn points automatically from spend and can be awarded bonus points below.</p>
        <div className={`${CARD_CLS} overflow-x-auto`}>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3 text-right">Points Balance</th>
                <th className="px-4 py-3 text-right">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {registeredUsers.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-500">No registered customer accounts yet.</td></tr>
              ) : (
                registeredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium">{u.name}</td>
                    <td className="px-4 py-3 text-slate-500">{u.email}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold">{u.loyaltyPoints || 0} pts</td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button type="button" onClick={() => adjustLoyalty(u.id, 100)} className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-medium cursor-pointer">+100</button>
                      <button type="button" onClick={() => adjustLoyalty(u.id, -50)} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium cursor-pointer">-50</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'mkt-newsletter') {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Newsletter Subscribers</h2>
        <p className="text-xs text-slate-500">{subscribers.length} active guest subscriber{subscribers.length === 1 ? '' : 's'} collected from your storefront footer.</p>
        <div className={`${CARD_CLS} overflow-x-auto`}>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Subscribed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {subscribers.length === 0 ? (
                <tr><td colSpan={3} className="px-4 py-10 text-center text-slate-500">No subscribers yet. Guests can subscribe from your storefront footer.</td></tr>
              ) : (
                subscribers.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-medium">{s.email}</td>
                    <td className="px-4 py-3 text-slate-500">{s.name || '—'}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{new Date(s.subscribedAt).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'mkt-campaigns') {
    return (
      <div className="space-y-5">
        <div className={`${CARD_CLS} p-5`}>
          <h3 className="text-sm font-semibold mb-3">Create Marketing Campaign</h3>
          <form onSubmit={createCampaign} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input required placeholder="Campaign Title" value={newCampaign.title} onChange={(e) => setNewCampaign({ ...newCampaign, title: e.target.value })} className={INPUT_CLS} />
            <select value={newCampaign.channel} onChange={(e) => setNewCampaign({ ...newCampaign, channel: e.target.value as CampaignRecord['channel'] })} className={INPUT_CLS}>
              <option value="banner">Storefront Banner</option>
              <option value="email">Email Blast</option>
              <option value="social">Social</option>
              <option value="loyalty">Loyalty</option>
            </select>
            <input placeholder="Coupon Code" value={newCampaign.couponCode} onChange={(e) => setNewCampaign({ ...newCampaign, couponCode: e.target.value })} className={INPUT_CLS} />
            <input required placeholder="Campaign Message" value={newCampaign.message} onChange={(e) => setNewCampaign({ ...newCampaign, message: e.target.value })} className="md:col-span-2 h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
            <button type="submit" className={BTN_PRIMARY}><Plus className="w-3.5 h-3.5" /> Launch Campaign</button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {campaigns.map((c) => (
            <div key={c.id} className={`${CARD_CLS} p-5 space-y-2.5`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{c.title}</p>
                  <p className="text-[11px] uppercase text-slate-400">{c.channel} · {c.couponCode || 'No code'}</p>
                </div>
                <select
                  value={c.status}
                  onChange={async (e) => {
                    await apiRequest(`/api/admin/campaigns/${c.id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) });
                    await onRefresh();
                  }}
                  className="text-[11px] rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1"
                >
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="ended">Ended</option>
                </select>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{c.message}</p>
              <p className="text-[11px] font-mono text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                Tracked: {c.impressions} impressions · {c.clicks} clicks
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Promotions & Coupon Management
  return (
    <div className="space-y-5">
      <div className={`${CARD_CLS} p-5`}>
        <h3 className="text-sm font-semibold mb-3">Create Discount Code</h3>
        <form onSubmit={createCoupon} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input required placeholder="CODE (e.g. SPRING20)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className={INPUT_CLS} />
          <input required placeholder="Short Description" value={newCoupon.description} onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })} className={INPUT_CLS} />
          <select value={newCoupon.discountType} onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value as 'percent' | 'fixed' })} className={INPUT_CLS}>
            <option value="percent">Percentage (%)</option>
            <option value="fixed">Fixed Amount ($)</option>
          </select>
          <input type="number" required value={newCoupon.value} onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })} placeholder="Value" className={INPUT_CLS} />
          <input type="number" value={newCoupon.minOrder} onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: Number(e.target.value) })} placeholder="Min Order ($)" className={INPUT_CLS} />
          <input type="number" value={newCoupon.maxUses} onChange={(e) => setNewCoupon({ ...newCoupon, maxUses: Number(e.target.value) })} placeholder="Max Uses" className={INPUT_CLS} />
          <input type="date" value={newCoupon.expiresAt} onChange={(e) => setNewCoupon({ ...newCoupon, expiresAt: e.target.value })} className={INPUT_CLS} />
          <button type="submit" className={BTN_PRIMARY}><Plus className="w-3.5 h-3.5" /> Add Coupon</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((cpn) => (
          <div key={cpn.id} className={`${CARD_CLS} p-5 flex flex-col gap-2`}>
            <div className="flex items-start justify-between">
              <p className="font-mono text-sm font-semibold">{cpn.code}</p>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/admin/coupons/${cpn.id}`, { method: 'DELETE' });
                  await onRefresh();
                }}
                className="text-slate-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{cpn.description}</p>
            <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
              {cpn.discountType === 'percent' ? `${cpn.value}% OFF` : `${formatMoney(cpn.value, currencySymbol)} OFF`} · Min {formatMoney(cpn.minOrder, currencySymbol)}
            </p>
            <p className="text-[11px] text-slate-500">Used {cpn.usedCount}/{cpn.maxUses} · Exp {cpn.expiresAt}</p>
            <label className="flex items-center gap-2 text-xs mt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={cpn.active}
                onChange={async (e) => {
                  await apiRequest(`/api/admin/coupons/${cpn.id}`, { method: 'PATCH', body: JSON.stringify({ active: e.target.checked }) });
                  await onRefresh();
                }}
              />
              Active
            </label>
          </div>
        ))}
      </div>
    </div>
  );
}
