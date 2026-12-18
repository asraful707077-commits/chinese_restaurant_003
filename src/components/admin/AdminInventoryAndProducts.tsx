import { useState } from 'react';
import { AlertTriangle, Minus, Plus } from 'lucide-react';
import { apiRequest, formatMoney } from '../../lib/api';
import type {
  CategoryItem,
  DishItem,
  IngredientRecord,
  PurchaseRecord,
  SupplierRecord,
} from '../../types';
import { AdminMenuPanel } from './AdminMenuPanel';
import { BTN_PRIMARY, CARD_CLS, INPUT_CLS } from './adminShared';

interface Props {
  mode: 'items' | 'add' | 'categories' | 'ingredients' | 'variations' | 'addons' | 'inventory' | 'availability';
  dishes: DishItem[];
  categories: CategoryItem[];
  ingredients: IngredientRecord[];
  suppliers: SupplierRecord[];
  purchases: PurchaseRecord[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
}

export function AdminInventoryAndProducts({
  mode,
  dishes,
  categories,
  ingredients,
  suppliers,
  purchases,
  currencySymbol,
  onRefresh,
  notify,
}: Props) {
  const [newIng, setNewIng] = useState({ name: '', sku: '', unit: 'lb', stockQty: 10, reorderLevel: 5, unitCost: 8, supplierId: '', autoPauseDishes: true });
  const [newSup, setNewSup] = useState({ name: '', contactName: '', email: '', phone: '', category: 'Produce', leadTimeDays: 2 });
  const [newPur, setNewPur] = useState({ supplierId: suppliers[0]?.id || '', ingredientId: ingredients[0]?.id || '', quantity: 10, unitCost: 12, note: '' });

  const adjustStock = async (id: string, delta: number) => {
    try {
      const res = await apiRequest<{ pausedCount: number }>(`/api/admin/ingredients/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ adjustDelta: delta }),
      });
      await onRefresh();
      notify(res.pausedCount > 0 ? `Stock updated. ${res.pausedCount} linked dish auto-paused.` : 'Stock adjusted.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Stock adjustment failed.');
    }
  };

  const toggleAutoPause = async (ing: IngredientRecord) => {
    try {
      await apiRequest(`/api/admin/ingredients/${ing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ autoPauseDishes: !ing.autoPauseDishes }),
      });
      await onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update rule.');
    }
  };

  const addIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/ingredients', { method: 'POST', body: JSON.stringify(newIng) });
      setNewIng({ name: '', sku: '', unit: 'lb', stockQty: 10, reorderLevel: 5, unitCost: 8, supplierId: '', autoPauseDishes: true });
      await onRefresh();
      notify('Ingredient added.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add ingredient.');
    }
  };

  const addSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/suppliers', { method: 'POST', body: JSON.stringify(newSup) });
      setNewSup({ name: '', contactName: '', email: '', phone: '', category: 'Produce', leadTimeDays: 2 });
      await onRefresh();
      notify('Supplier saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add supplier.');
    }
  };

  const addPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/purchases', { method: 'POST', body: JSON.stringify(newPur) });
      await onRefresh();
      notify('Purchase recorded & stock replenished.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to record purchase.');
    }
  };

  const toggleDishAvailability = async (dish: DishItem) => {
    try {
      await apiRequest(`/api/admin/dishes/${dish.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ available: !dish.available }),
      });
      await onRefresh();
      notify(`${dish.name} marked ${!dish.available ? 'Available' : 'Unavailable'}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update dish.');
    }
  };

  if (mode === 'items' || mode === 'add' || mode === 'categories') {
    return (
      <AdminMenuPanel
        dishes={dishes}
        categories={categories}
        currencySymbol={currencySymbol}
        onRefresh={onRefresh}
      />
    );
  }

  if (mode === 'availability') {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Live Menu Availability Management</h2>
          <p className="text-xs text-slate-500">Toggle dishes on or off in real time. Linked ingredients also auto-pause dishes at zero stock.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {dishes.map((d) => {
            const margin = d.costPrice ? Math.round(((d.price - d.costPrice) / d.price) * 100) : null;
            return (
              <div key={d.id} className={`${CARD_CLS} p-4 flex items-center justify-between gap-3`}>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{d.name}</p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {formatMoney(d.price, currencySymbol)}
                    {margin !== null ? ` · Margin ${margin}%` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleDishAvailability(d)}
                  className={`h-8 px-3 rounded-full text-[11px] font-semibold cursor-pointer shrink-0 ${
                    d.available
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                  }`}
                >
                  {d.available ? 'Available' : 'Paused'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (mode === 'variations' || mode === 'addons') {
    const groups = dishes.flatMap((d) =>
      d.customizations
        .filter((g) => (mode === 'variations' ? !g.multiSelect : g.multiSelect))
        .map((g) => ({ dishName: d.name, group: g }))
    );
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">
            {mode === 'variations' ? 'Food Variations (Single-Select Portions & Levels)' : 'Add-ons & Extras (Multi-Select Upgrades)'}
          </h2>
          <p className="text-xs text-slate-500">Active customization groups configured across your menu catalog.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.length === 0 ? (
            <div className={`${CARD_CLS} p-8 text-xs text-slate-500 col-span-2 text-center`}>
              No matching customization groups configured yet.
            </div>
          ) : (
            groups.map((item, idx) => (
              <div key={idx} className={`${CARD_CLS} p-5 space-y-2.5`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">{item.group.name}</p>
                    <p className="text-[11px] text-slate-500">{item.dishName}</p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                    {item.group.required ? 'Required' : 'Optional'}
                  </span>
                </div>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {item.group.options.map((o) => (
                    <li key={o.id} className="py-1.5 flex justify-between">
                      <span>{o.label}</span>
                      <span className="font-mono text-slate-500">
                        {o.priceDelta > 0 ? `+${formatMoney(o.priceDelta, currencySymbol)}` : 'Included'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Ingredients & Inventory Management
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">
            {mode === 'ingredients' ? 'Ingredients & Cost Registry' : 'Inventory, Suppliers & Purchases'}
          </h2>
          <p className="text-xs text-slate-500">
            Track live stock levels, trigger low-stock alerts, and automatically pause linked dishes when depleted.
          </p>
        </div>
      </div>

      <div className={`${CARD_CLS} overflow-x-auto`}>
        <table className="w-full text-left text-xs min-w-[760px]">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
            <tr>
              <th className="px-4 py-3">Ingredient</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3 text-right">Reorder At</th>
              <th className="px-4 py-3 text-right">Unit Cost</th>
              <th className="px-4 py-3">Auto-Pause Dish</th>
              <th className="px-4 py-3 text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {ingredients.map((ing) => {
              const low = ing.stockQty <= ing.reorderLevel;
              return (
                <tr key={ing.id}>
                  <td className="px-4 py-3 font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      {low && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                      {ing.name}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-500">{ing.sku}</td>
                  <td className={`px-4 py-3 text-right font-mono font-semibold ${low ? 'text-amber-600' : ''}`}>
                    {ing.stockQty} {ing.unit}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-500">{ing.reorderLevel}</td>
                  <td className="px-4 py-3 text-right font-mono">{formatMoney(ing.unitCost, currencySymbol)}</td>
                  <td className="px-4 py-3">
                    <input type="checkbox" checked={ing.autoPauseDishes} onChange={() => toggleAutoPause(ing)} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => adjustStock(ing.id, -1)}
                        className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustStock(ing.id, 1)}
                        className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustStock(ing.id, 10)}
                        className="h-7 px-2 rounded-lg border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold cursor-pointer"
                      >
                        +10
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${CARD_CLS} p-5 space-y-3`}>
          <h3 className="text-sm font-semibold">Add Ingredient</h3>
          <form onSubmit={addIngredient} className="grid grid-cols-2 gap-3">
            <input required placeholder="Ingredient Name" value={newIng.name} onChange={(e) => setNewIng({ ...newIng, name: e.target.value })} className={`${INPUT_CLS} col-span-2`} />
            <input required placeholder="SKU" value={newIng.sku} onChange={(e) => setNewIng({ ...newIng, sku: e.target.value })} className={INPUT_CLS} />
            <input required placeholder="Unit (lb, bird, oz)" value={newIng.unit} onChange={(e) => setNewIng({ ...newIng, unit: e.target.value })} className={INPUT_CLS} />
            <input type="number" step="0.1" placeholder="Opening Stock" value={newIng.stockQty} onChange={(e) => setNewIng({ ...newIng, stockQty: Number(e.target.value) })} className={INPUT_CLS} />
            <input type="number" step="0.1" placeholder="Reorder Level" value={newIng.reorderLevel} onChange={(e) => setNewIng({ ...newIng, reorderLevel: Number(e.target.value) })} className={INPUT_CLS} />
            <input type="number" step="0.01" placeholder="Unit Cost" value={newIng.unitCost} onChange={(e) => setNewIng({ ...newIng, unitCost: Number(e.target.value) })} className={INPUT_CLS} />
            <button type="submit" className={BTN_PRIMARY}>Add Ingredient</button>
          </form>
        </div>

        <div className={`${CARD_CLS} p-5 space-y-3`}>
          <h3 className="text-sm font-semibold">Record Restock Purchase</h3>
          <form onSubmit={addPurchase} className="grid grid-cols-2 gap-3">
            <select value={newPur.supplierId} onChange={(e) => setNewPur({ ...newPur, supplierId: e.target.value })} className={INPUT_CLS}>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={newPur.ingredientId} onChange={(e) => setNewPur({ ...newPur, ingredientId: e.target.value })} className={INPUT_CLS}>
              {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
            <input type="number" step="0.1" placeholder="Quantity" value={newPur.quantity} onChange={(e) => setNewPur({ ...newPur, quantity: Number(e.target.value) })} className={INPUT_CLS} />
            <input type="number" step="0.01" placeholder="Unit Cost" value={newPur.unitCost} onChange={(e) => setNewPur({ ...newPur, unitCost: Number(e.target.value) })} className={INPUT_CLS} />
            <input placeholder="Invoice note" value={newPur.note} onChange={(e) => setNewPur({ ...newPur, note: e.target.value })} className={INPUT_CLS} />
            <button type="submit" className={BTN_PRIMARY}>Record Purchase</button>
          </form>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-[11px] text-slate-500">
            {purchases.slice(0, 4).map((p) => (
              <p key={p.id} className="flex justify-between">
                <span>{ingredients.find((i) => i.id === p.ingredientId)?.name || 'Stock'} ({p.quantity})</span>
                <span className="font-mono">{formatMoney(p.totalCost, currencySymbol)}</span>
              </p>
            ))}
          </div>
        </div>
      </div>

      <div className={`${CARD_CLS} p-5 space-y-4`}>
        <h3 className="text-sm font-semibold">Suppliers Directory</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {suppliers.map((s) => (
            <div key={s.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <p className="font-semibold">{s.name}</p>
              <p className="text-slate-500">{s.contactName} · {s.category}</p>
              <p className="text-[11px] text-slate-400 mt-1">{s.phone} · {s.leadTimeDays}d lead</p>
            </div>
          ))}
        </div>
        <form onSubmit={addSupplier} className="grid grid-cols-2 md:grid-cols-6 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <input required placeholder="Supplier Name" value={newSup.name} onChange={(e) => setNewSup({ ...newSup, name: e.target.value })} className={INPUT_CLS} />
          <input required placeholder="Contact" value={newSup.contactName} onChange={(e) => setNewSup({ ...newSup, contactName: e.target.value })} className={INPUT_CLS} />
          <input required type="email" placeholder="Email" value={newSup.email} onChange={(e) => setNewSup({ ...newSup, email: e.target.value })} className={INPUT_CLS} />
          <input required placeholder="Phone" value={newSup.phone} onChange={(e) => setNewSup({ ...newSup, phone: e.target.value })} className={INPUT_CLS} />
          <input required placeholder="Category" value={newSup.category} onChange={(e) => setNewSup({ ...newSup, category: e.target.value })} className={INPUT_CLS} />
          <button type="submit" className={BTN_PRIMARY}>Add Supplier</button>
        </form>
      </div>
    </div>
  );
}
