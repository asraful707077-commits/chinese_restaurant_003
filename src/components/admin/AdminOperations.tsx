import { useEffect, useState } from 'react';
import { Clock, Flame, Plus, Trash2, Truck } from 'lucide-react';
import { apiRequest, formatMoney } from '../../lib/api';
import type { DiningTable, OrderRecord, ReservationRecord } from '../../types';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLS, INPUT_CLS } from './adminShared';

interface OpsProps {
  mode: 'live' | 'all' | 'history' | 'kitchen' | 'delivery' | 'tables' | 'reservations';
  orders: OrderRecord[];
  tables: DiningTable[];
  reservations: ReservationRecord[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
}

export function AdminOperations({
  mode,
  orders,
  tables,
  reservations,
  currencySymbol,
  onRefresh,
  notify,
}: OpsProps) {
  const [search, setSearch] = useState('');
  const [nowTick, setNowTick] = useState(Date.now());
  const [newTable, setNewTable] = useState<{ label: string; zone: DiningTable['zone']; capacity: number }>({
    label: '',
    zone: 'Main Salon',
    capacity: 4,
  });

  useEffect(() => {
    if (mode !== 'kitchen' && mode !== 'live') return;
    const t = window.setInterval(() => setNowTick(Date.now()), 10000);
    return () => window.clearInterval(t);
  }, [mode]);

  const updateOrder = async (
    id: string,
    body: { status?: OrderRecord['status']; priority?: 'normal' | 'high' | 'rush'; assignedDriver?: string }
  ) => {
    try {
      await apiRequest(`/api/admin/kds/orders/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      await onRefresh();
      notify('Order updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  const updateTable = async (id: string, body: Partial<DiningTable>) => {
    try {
      await apiRequest(`/api/admin/tables/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      await onRefresh();
      notify('Table updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update table.');
    }
  };

  const createTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTable.label.trim()) return;
    try {
      await apiRequest('/api/admin/tables', { method: 'POST', body: JSON.stringify(newTable) });
      setNewTable({ label: '', zone: 'Main Salon', capacity: 4 });
      await onRefresh();
      notify('Table added.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create table.');
    }
  };

  const deleteTable = async (id: string) => {
    try {
      await apiRequest(`/api/admin/tables/${id}`, { method: 'DELETE' });
      await onRefresh();
      notify('Table deleted.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete table.');
    }
  };

  const updateReservation = async (id: string, body: { status?: ReservationRecord['status']; tableId?: string }) => {
    try {
      await apiRequest(`/api/admin/reservations/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      await onRefresh();
      notify('Reservation updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update reservation.');
    }
  };

  // Dedicated Kitchen Display System
  if (mode === 'kitchen') {
    const queue = orders.filter((o) => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status));
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-600" /> Kitchen Display System (KDS)
            </h2>
            <p className="text-xs text-slate-500">Live preparation queue with elapsed timers, priority flags, and special instructions.</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-mono font-semibold">
            {queue.length} active ticket{queue.length === 1 ? '' : 's'}
          </span>
        </div>

        {queue.length === 0 ? (
          <div className={`${CARD_CLS} p-12 text-center text-xs text-slate-500`}>
            Kitchen pass is clear. New incoming orders will appear automatically.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {queue.map((ord) => {
              const started = new Date(ord.prepStartedAt || ord.createdAt).getTime();
              const elapsedMin = Math.max(0, Math.floor((nowTick - started) / 60000));
              const urgent = ord.priority === 'rush' || elapsedMin > 25;
              return (
                <article
                  key={ord.id}
                  className={`${CARD_CLS} p-5 flex flex-col gap-3 ${
                    urgent ? 'border-red-400 dark:border-red-700' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <p className="font-mono text-sm font-semibold">{ord.orderNumber}</p>
                      <p className="text-[11px] text-slate-500 capitalize">
                        {ord.fulfillment} · {ord.customerName}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-flex items-center gap-1 text-xs font-mono font-semibold ${urgent ? 'text-red-600' : 'text-amber-600'}`}>
                        <Clock className="w-3.5 h-3.5" /> {elapsedMin}m
                      </span>
                      <select
                        value={ord.priority || 'normal'}
                        onChange={(e) => updateOrder(ord.id, { priority: e.target.value as 'normal' | 'high' | 'rush' })}
                        className="block mt-1 text-[10px] rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-1.5 py-0.5"
                      >
                        <option value="normal">Normal</option>
                        <option value="high">High</option>
                        <option value="rush">Rush</option>
                      </select>
                    </div>
                  </div>

                  <ul className="space-y-2 text-xs">
                    {ord.items.map((item, i) => (
                      <li key={i} className="border-b border-slate-100 dark:border-slate-800/60 pb-1.5 last:border-0">
                        <p className="font-semibold">
                          <span className="font-mono text-emerald-700 dark:text-emerald-400 mr-1.5">{item.quantity}×</span>
                          {item.name}
                        </p>
                        {item.selectedOptions.length > 0 && (
                          <p className="text-[11px] text-slate-500 ml-5">
                            {item.selectedOptions.map((o) => o.label).join(', ')}
                          </p>
                        )}
                        {item.notes && <p className="text-[11px] text-amber-700 dark:text-amber-400 ml-5">Note: {item.notes}</p>}
                      </li>
                    ))}
                  </ul>

                  {ord.specialInstructions && (
                    <p className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-[11px] text-amber-800 dark:text-amber-300">
                      Kitchen Note: {ord.specialInstructions}
                    </p>
                  )}

                  <div className="mt-auto pt-2 flex flex-wrap gap-2">
                    {ord.status !== 'preparing' && ord.status !== 'ready' && (
                      <button type="button" onClick={() => updateOrder(ord.id, { status: 'preparing' })} className={BTN_PRIMARY}>
                        Start Prep
                      </button>
                    )}
                    {ord.status === 'preparing' && (
                      <button type="button" onClick={() => updateOrder(ord.id, { status: 'ready' })} className={BTN_PRIMARY}>
                        Mark Ready
                      </button>
                    )}
                    {ord.status === 'ready' && (
                      <button
                        type="button"
                        onClick={() => updateOrder(ord.id, { status: ord.fulfillment === 'delivery' ? 'out_for_delivery' : 'completed' })}
                        className={BTN_PRIMARY}
                      >
                        {ord.fulfillment === 'delivery' ? 'Send to Courier' : 'Complete Pickup'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Table Management
  if (mode === 'tables') {
    return (
      <div className="space-y-6">
        <div className={`${CARD_CLS} p-5`}>
          <h3 className="text-sm font-semibold mb-3">Add Dining Table</h3>
          <form onSubmit={createTable} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              required
              placeholder="Table Label (e.g. C-04)"
              value={newTable.label}
              onChange={(e) => setNewTable({ ...newTable, label: e.target.value })}
              className={INPUT_CLS}
            />
            <select
              value={newTable.zone}
              onChange={(e) => setNewTable({ ...newTable, zone: e.target.value as DiningTable['zone'] })}
              className={INPUT_CLS}
            >
              <option value="Main Salon">Main Salon</option>
              <option value="Bamboo Courtyard">Bamboo Courtyard</option>
              <option value="Hearth Counter">Hearth Counter</option>
              <option value="Private Tea Room">Private Tea Room</option>
            </select>
            <input
              type="number"
              min={1}
              max={20}
              value={newTable.capacity}
              onChange={(e) => setNewTable({ ...newTable, capacity: Number(e.target.value) })}
              className={INPUT_CLS}
            />
            <button type="submit" className={BTN_PRIMARY}>
              <Plus className="w-3.5 h-3.5" /> Add Table
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {tables.map((tbl) => (
            <div key={tbl.id} className={`${CARD_CLS} p-5 space-y-3`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-base font-mono font-semibold">{tbl.label}</p>
                  <p className="text-xs text-slate-500">{tbl.zone} · {tbl.capacity} seats</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteTable(tbl.id)}
                  aria-label={`Delete ${tbl.label}`}
                  className="text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <select
                value={tbl.occupancyStatus || 'available'}
                onChange={(e) => updateTable(tbl.id, { occupancyStatus: e.target.value as DiningTable['occupancyStatus'] })}
                className={INPUT_CLS}
              >
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="occupied">Occupied</option>
                <option value="cleaning">Cleaning</option>
              </select>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tbl.active}
                  onChange={(e) => updateTable(tbl.id, { active: e.target.checked })}
                />
                Accepting bookings
              </label>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Reservations Management
  if (mode === 'reservations') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Reservations & Table Allocation</h2>
            <p className="text-xs text-slate-500">Assign dining tables and update seating statuses in real time.</p>
          </div>
          <span className="text-xs font-mono text-slate-500">{reservations.length} total</span>
        </div>
        <div className={`${CARD_CLS} overflow-x-auto`}>
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Party</th>
                <th className="px-4 py-3">Table</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {reservations.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono font-medium">{r.confirmationCode}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{r.guestName}</p>
                    <p className="text-[11px] text-slate-500">{r.guestEmail}</p>
                  </td>
                  <td className="px-4 py-3 font-mono">{r.date} · {r.time}</td>
                  <td className="px-4 py-3 font-mono">{r.guests}</td>
                  <td className="px-4 py-3">
                    <select
                      value={r.tableId}
                      onChange={(e) => updateReservation(r.id, { tableId: e.target.value })}
                      className="h-8 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    >
                      {tables.map((t) => (
                        <option key={t.id} value={t.id}>{t.label} ({t.zone})</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={r.status}
                      onChange={(e) => updateReservation(r.id, { status: e.target.value as ReservationRecord['status'] })}
                      className="h-8 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs capitalize"
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="seated">Seated</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="no_show">No Show</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Delivery Management
  if (mode === 'delivery') {
    const deliveries = orders.filter((o) => o.fulfillment === 'delivery');
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Truck className="w-5 h-5 text-emerald-700" /> Delivery Dispatch Queue</h2>
          <p className="text-xs text-slate-500">Assign couriers, track drop-off addresses, and complete active deliveries.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {deliveries.map((o) => (
            <div key={o.id} className={`${CARD_CLS} p-5 space-y-3`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono font-semibold text-sm">{o.orderNumber}</p>
                  <p className="text-xs text-slate-500">{o.customerName} · {o.customerPhone}</p>
                </div>
                <span className="font-mono text-sm font-semibold">{formatMoney(o.total, currencySymbol)}</span>
              </div>
              {o.address && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {o.address.street}{o.address.unit ? `, ${o.address.unit}` : ''}, {o.address.city} {o.address.postalCode}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Assign courier name..."
                  defaultValue={o.assignedDriver || ''}
                  onBlur={(e) => {
                    if (e.target.value !== (o.assignedDriver || '')) {
                      updateOrder(o.id, { assignedDriver: e.target.value });
                    }
                  }}
                  className={INPUT_CLS}
                />
                <select
                  value={o.status}
                  onChange={(e) => updateOrder(o.id, { status: e.target.value as OrderRecord['status'] })}
                  className={INPUT_CLS}
                >
                  <option value="confirmed">Confirmed</option>
                  <option value="preparing">Preparing</option>
                  <option value="ready">Ready for Pickup</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="completed">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Live Orders / All Orders / Order History
  const filtered = orders.filter((o) => {
    if (mode === 'live' && ['completed', 'cancelled'].includes(o.status)) return false;
    if (mode === 'history' && !['completed', 'cancelled'].includes(o.status)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">
            {mode === 'live' ? 'Live Active Orders' : mode === 'history' ? 'Order History' : 'All Orders'}
          </h2>
          <p className="text-xs text-slate-500">{filtered.length} matching orders</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, guest..."
            className="h-9 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs w-56"
          />
          <button type="button" onClick={onRefresh} className={BTN_SECONDARY}>Refresh</button>
        </div>
      </div>

      <div className={`${CARD_CLS} overflow-x-auto`}>
        <table className="w-full text-left text-xs min-w-[780px]">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">No orders in this view.</td>
              </tr>
            ) : (
              filtered.map((ord) => (
                <tr key={ord.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold">{ord.orderNumber}</p>
                    <p className="text-[10px] text-slate-400">{new Date(ord.createdAt).toLocaleString()}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{ord.customerName}</p>
                    <p className="text-[11px] text-slate-500">{ord.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </td>
                  <td className="px-4 py-3 capitalize">{ord.fulfillment}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold">{formatMoney(ord.total, currencySymbol)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={ord.status}
                      onChange={(e) => updateOrder(ord.id, { status: e.target.value as OrderRecord['status'] })}
                      className="h-8 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs capitalize"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="preparing">Preparing</option>
                      <option value="ready">Ready</option>
                      <option value="out_for_delivery">Out for Delivery</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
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
