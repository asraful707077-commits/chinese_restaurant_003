import { useState } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, formatMoney } from '../../lib/api';
import type { CategoryItem, DishItem } from '../../types';

interface AdminMenuPanelProps {
  dishes: DishItem[];
  categories: CategoryItem[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM = {
  categoryId: '',
  name: '',
  chineseName: '',
  description: '',
  price: '24',
  image: '',
  ingredients: '',
  dietary: '',
  spiceLevel: 0 as 0 | 1 | 2 | 3,
  prepMinutes: '15',
  available: true,
  popular: false,
  chefSpecial: false,
  seasonal: false,
  featured: false,
  visualTone: 'jade' as DishItem['visualTone'],
};

export function AdminMenuPanel({ dishes, categories, currencySymbol, onRefresh }: AdminMenuPanelProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [editing, setEditing] = useState<DishItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM, categoryId: categories[0]?.id || '' });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [newCatName, setNewCatName] = useState('');
  const [newCatZh, setNewCatZh] = useState('');
  const [catError, setCatError] = useState('');

  const filtered = dishes.filter((d) => {
    if (catFilter !== 'all' && d.categoryId !== catFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return d.name.toLowerCase().includes(q) || d.chineseName.includes(q);
    }
    return true;
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id || '' });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (dish: DishItem) => {
    setEditing(dish);
    setForm({
      categoryId: dish.categoryId,
      name: dish.name,
      chineseName: dish.chineseName,
      description: dish.description,
      price: String(dish.price),
      image: dish.image || '',
      ingredients: dish.ingredients.join(', '),
      dietary: dish.dietary.join(', '),
      spiceLevel: dish.spiceLevel,
      prepMinutes: String(dish.prepMinutes),
      available: dish.available,
      popular: dish.popular,
      chefSpecial: dish.chefSpecial,
      seasonal: dish.seasonal,
      featured: dish.featured,
      visualTone: dish.visualTone,
    });
    setError('');
    setModalOpen(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError('Image must be under 3MB.');
      return;
    }
    setUploading(true);
    setError('');
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiRequest<{ url: string }>('/api/admin/upload-image', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: String(reader.result) }),
        });
        setForm((f) => ({ ...f, image: res.url }));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed.');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      categoryId: form.categoryId,
      name: form.name.trim(),
      chineseName: form.chineseName.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      image: form.image.trim() || undefined,
      ingredients: form.ingredients.split(',').map((s) => s.trim()).filter(Boolean),
      dietary: form.dietary.split(',').map((s) => s.trim()).filter(Boolean),
      spiceLevel: form.spiceLevel,
      prepMinutes: Number(form.prepMinutes) || 15,
      available: form.available,
      popular: form.popular,
      chefSpecial: form.chefSpecial,
      seasonal: form.seasonal,
      featured: form.featured,
      visualTone: form.visualTone,
    };

    try {
      if (editing) {
        await apiRequest(`/api/admin/dishes/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/admin/dishes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      await onRefresh();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save dish.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailable = async (dish: DishItem) => {
    await apiRequest(`/api/admin/dishes/${dish.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ available: !dish.available }),
    });
    await onRefresh();
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/admin/dishes/${id}`, { method: 'DELETE' });
    await onRefresh();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setCatError('');
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCatName.trim(), chineseName: newCatZh.trim(), description: '' }),
      });
      setNewCatName('');
      setNewCatZh('');
      await onRefresh();
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Failed to create category.');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setCatError('');
    try {
      await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Reassign dishes first.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu items..."
            className="w-56 px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          >
            <option value="all">All Categories ({dishes.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-emerald-800 dark:bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" /> Add Dish
        </button>
      </div>

      <div className="border border-slate-200 dark:border-slate-800 overflow-x-auto bg-white dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
            <tr>
              <th className="py-3 px-4 font-medium">Dish</th>
              <th className="py-3 px-4 font-medium">Category</th>
              <th className="py-3 px-4 font-medium text-right">Price</th>
              <th className="py-3 px-4 font-medium">Flags</th>
              <th className="py-3 px-4 font-medium">Availability</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {filtered.map((dish) => {
              const cat = categories.find((c) => c.id === dish.categoryId);
              return (
                <tr key={dish.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{dish.name}</p>
                    <p className="text-[11px] text-slate-500">{dish.chineseName}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{cat?.name || '—'}</td>
                  <td className="py-3 px-4 text-right font-mono-num">{formatMoney(dish.price, currencySymbol)}</td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                    {[dish.chefSpecial && 'Chef', dish.popular && 'Popular', dish.seasonal && 'Seasonal'].filter(Boolean).join(' · ') || 'Standard'}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleToggleAvailable(dish)}
                      className={`text-xs font-medium cursor-pointer hover:underline ${
                        dish.available ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {dish.available ? 'Available' : 'Paused'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(dish)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        aria-label={`Edit ${dish.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(dish.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                        aria-label={`Delete ${dish.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Category Manager */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Menu Categories</h3>
          <form onSubmit={handleCreateCategory} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="New category name"
              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
            <input
              type="text"
              value={newCatZh}
              onChange={(e) => setNewCatZh(e.target.value)}
              placeholder="Chinese mark"
              className="w-28 px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Add Category
            </button>
          </form>
        </div>
        {catError && <p className="text-xs text-rose-600">{catError}</p>}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
          {categories.map((cat) => (
            <div key={cat.id} className="flex items-center justify-between px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="truncate">{cat.name} · {cat.chineseName}</span>
              <button
                type="button"
                onClick={() => handleDeleteCategory(cat.id)}
                className="text-slate-400 hover:text-rose-600 ml-2 cursor-pointer"
                aria-label={`Delete ${cat.name}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Add/Edit Dish Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-semibold">{editing ? 'Edit Dish' : 'Create Dish'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            {error && <p className="text-xs text-rose-600 border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-2.5">{error}</p>}

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required placeholder="Dish name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-transparent" />
                <input placeholder="Chinese name" value={form.chineseName} onChange={(e) => setForm({ ...form, chineseName: e.target.value })} className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-transparent" />
                <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input required type="number" step="0.01" min="1" placeholder="Price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-transparent font-mono-num" />
              </div>

              <textarea required rows={3} placeholder="Editorial description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-transparent" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="Ingredients (comma separated)" value={form.ingredients} onChange={(e) => setForm({ ...form, ingredients: e.target.value })} className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-transparent" />
                <input placeholder="Dietary tags (Vegan, Spicy...)" value={form.dietary} onChange={(e) => setForm({ ...form, dietary: e.target.value })} className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-transparent" />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <select value={form.spiceLevel} onChange={(e) => setForm({ ...form, spiceLevel: Number(e.target.value) as 0 | 1 | 2 | 3 })} className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <option value={0}>Spice 0 (Mild)</option>
                  <option value={1}>Spice 1 (Gentle)</option>
                  <option value={2}>Spice 2 (Medium)</option>
                  <option value={3}>Spice 3 (Fiery)</option>
                </select>
                <select value={form.visualTone} onChange={(e) => setForm({ ...form, visualTone: e.target.value as DishItem['visualTone'] })} className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <option value="jade">Jade Plate</option>
                  <option value="copper">Copper Plate</option>
                  <option value="obsidian">Obsidian Plate</option>
                  <option value="sandstone">Sandstone Plate</option>
                  <option value="plum">Plum Plate</option>
                </select>
                <input type="number" min="1" placeholder="Prep min" value={form.prepMinutes} onChange={(e) => setForm({ ...form, prepMinutes: e.target.value })} className="px-3 py-2 border border-slate-200 dark:border-slate-700 bg-transparent font-mono-num" />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <input placeholder="Image URL or upload" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="flex-1 min-w-[180px] px-3 py-2 border border-slate-200 dark:border-slate-700 bg-transparent" />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Uploading...' : 'Upload Photo'}
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={handleUpload} />
                </label>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                {(['available', 'popular', 'chefSpecial', 'seasonal', 'featured'] as const).map((flag) => (
                  <label key={flag} className="inline-flex items-center gap-1.5 capitalize cursor-pointer">
                    <input type="checkbox" checked={form[flag]} onChange={(e) => setForm({ ...form, [flag]: e.target.checked })} />
                    {flag === 'chefSpecial' ? "Chef's Special" : flag}
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-200 dark:border-slate-700 cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 bg-emerald-800 dark:bg-emerald-600 text-white font-medium cursor-pointer disabled:opacity-60">
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
