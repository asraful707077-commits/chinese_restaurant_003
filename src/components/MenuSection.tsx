import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { CompactMenuCard, EditorialFeaturedCard, SignatureDishCard } from './DishCards';
import type { CategoryItem, DishItem } from '../types';

interface MenuSectionProps {
  categories: CategoryItem[];
  dishes: DishItem[];
  currencySymbol: string;
  favoriteIds: string[];
  selectedCategory: string;
  onChangeCategory: (categoryId: string) => void;
  onToggleFavorite: (dishId: string) => void;
  onSelectDish: (dish: DishItem) => void;
  onQuickAdd: (dish: DishItem) => void;
}

export function MenuSection({
  categories,
  dishes,
  currencySymbol,
  favoriteIds,
  selectedCategory,
  onChangeCategory,
  onToggleFavorite,
  onSelectDish,
  onQuickAdd,
}: MenuSectionProps) {
  const [collectionFilter, setCollectionFilter] = useState<'all' | 'popular' | 'chef' | 'seasonal'>('all');
  const [dietaryFilter, setDietaryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const catScrollRef = useRef<HTMLDivElement>(null);

  const countByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of dishes) {
      map.set(d.categoryId, (map.get(d.categoryId) || 0) + 1);
    }
    return map;
  }, [dishes]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dishes.filter((d) => {
      if (selectedCategory !== 'all' && d.categoryId !== selectedCategory) return false;
      if (collectionFilter === 'popular' && !d.popular) return false;
      if (collectionFilter === 'chef' && !d.chefSpecial) return false;
      if (collectionFilter === 'seasonal' && !d.seasonal) return false;
      if (dietaryFilter !== 'all' && !d.dietary.some((t) => t.toLowerCase().includes(dietaryFilter))) return false;
      if (q) {
        return (
          d.name.toLowerCase().includes(q) ||
          d.chineseName.includes(q) ||
          d.description.toLowerCase().includes(q) ||
          d.ingredients.some((i) => i.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [dishes, selectedCategory, collectionFilter, dietaryFilter, searchQuery]);

  const activeCategoryObj = categories.find((c) => c.id === selectedCategory);

  const scrollCategories = (dir: -1 | 1) => {
    catScrollRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  // Split filtered dishes into visual hierarchy tiers
  const featuredLead = filtered.find((d) => d.chefSpecial && d.image);
  const signatureRow = filtered.filter((d) => d.id !== featuredLead?.id && (d.chefSpecial || d.featured)).slice(0, 3);
  const usedIds = new Set([featuredLead?.id, ...signatureRow.map((d) => d.id)].filter(Boolean));
  const compactList = filtered.filter((d) => !usedIds.has(d.id));

  return (
    <section id="menu" className="py-20 sm:py-28">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 space-y-10">
        {/* Heading + Search/Dietary Capsule Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs text-[var(--ql-muted)] mb-2">03. Seasonal Repertoire</p>
            <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-tight leading-[1.05] text-balance">
              Circular Category & Menu Explorer
            </h2>
            <p className="text-sm text-[var(--ql-muted)] mt-3 leading-relaxed">
              {activeCategoryObj
                ? `${activeCategoryObj.chineseName} · ${activeCategoryObj.description}`
                : 'Select a circular category below to explore handcrafted starters, soups, dumplings, hearth roasts, and single-origin teas.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ql-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes or ingredients..."
                className="w-full sm:w-64 h-11 pl-10 pr-4 rounded-full text-xs bg-[var(--ql-surface)] border border-[var(--ql-border)] text-[var(--ql-ink)] placeholder:text-[var(--ql-muted)]"
              />
            </div>
            <select
              aria-label="Filter by dietary preference"
              value={dietaryFilter}
              onChange={(e) => setDietaryFilter(e.target.value)}
              className="h-11 px-4 rounded-full text-xs bg-[var(--ql-surface)] border border-[var(--ql-border)] text-[var(--ql-ink)] cursor-pointer"
            >
              <option value="all">All Dietary</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="gluten-free">Gluten-Free</option>
              <option value="spicy">Spicy</option>
            </select>
          </div>
        </div>

        {/* Rich Circular Category Experience with Varying Rhythm & Scroll Controls */}
        <div className="relative">
          <div className="flex items-center justify-end gap-2 mb-3">
            <button
              type="button"
              onClick={() => scrollCategories(-1)}
              aria-label="Scroll categories left"
              className="w-9 h-9 rounded-full border border-[var(--ql-border)] flex items-center justify-center hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] hover:border-[var(--ql-accent)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollCategories(1)}
              aria-label="Scroll categories right"
              className="w-9 h-9 rounded-full border border-[var(--ql-border)] flex items-center justify-center hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] hover:border-[var(--ql-accent)] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div
            ref={catScrollRef}
            className="flex items-start gap-5 overflow-x-auto no-scrollbar pb-4 pt-1"
          >
            <button
              type="button"
              onClick={() => onChangeCategory('all')}
              className="flex flex-col items-center gap-2.5 shrink-0 w-28 text-center group cursor-pointer"
            >
              <span
                className={`relative w-24 h-24 rounded-full p-1.5 border transition-all ${
                  selectedCategory === 'all'
                    ? 'border-[var(--ql-accent)] scale-105'
                    : 'border-[var(--ql-border)] group-hover:border-[var(--ql-accent)]'
                }`}
              >
                <span
                  className={`w-full h-full rounded-full flex flex-col items-center justify-center transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-[var(--ql-accent)] text-[var(--ql-accent-ink)]'
                      : 'bg-[var(--ql-surface)] text-[var(--ql-ink)]'
                  }`}
                >
                  <span className="font-display text-2xl leading-none">全</span>
                  <span className="font-mono-num text-[10px] mt-1 opacity-80">{dishes.length} dishes</span>
                </span>
              </span>
              <span className={`text-xs font-medium leading-tight ${selectedCategory === 'all' ? 'text-[var(--ql-ink)]' : 'text-[var(--ql-muted)]'}`}>
                All Menu
              </span>
            </button>

            {categories.map((cat, idx) => {
              const active = selectedCategory === cat.id;
              const count = countByCategory.get(cat.id) || 0;
              const larger = idx % 3 === 0 || Boolean(cat.featuredImage);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onChangeCategory(cat.id)}
                  className="flex flex-col items-center gap-2.5 shrink-0 w-28 text-center group cursor-pointer"
                >
                  <span
                    className={`relative rounded-full p-1.5 border transition-all ${
                      larger ? 'w-24 h-24' : 'w-20 h-20 mt-2'
                    } ${
                      active
                        ? 'border-[var(--ql-accent)] scale-105'
                        : 'border-[var(--ql-border)] group-hover:border-[var(--ql-accent)]'
                    }`}
                  >
                    <span
                      className={`w-full h-full rounded-full overflow-hidden flex flex-col items-center justify-center transition-colors ${
                        active && !cat.featuredImage
                          ? 'bg-[var(--ql-accent)] text-[var(--ql-accent-ink)]'
                          : 'bg-[var(--ql-surface)] text-[var(--ql-ink)]'
                      }`}
                    >
                      {cat.featuredImage ? (
                        <img
                          src={cat.featuredImage}
                          alt={cat.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover ql-photo group-hover:scale-110"
                        />
                      ) : (
                        <>
                          <span className="font-display text-lg font-medium leading-none">{cat.chineseName.slice(0, 2)}</span>
                          <span className="font-mono-num text-[9px] mt-1 opacity-70">{count}</span>
                        </>
                      )}
                    </span>
                    <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[var(--ql-elevated)] border border-[var(--ql-border)] text-[9px] font-mono-num flex items-center justify-center text-[var(--ql-ink)] shadow-sm">
                      {count}
                    </span>
                  </span>
                  <span className={`text-xs font-medium leading-tight line-clamp-2 ${active ? 'text-[var(--ql-ink)]' : 'text-[var(--ql-muted)]'}`}>
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Capsule Collection Filter Strip */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--ql-border-subtle)]">
          {[
            { id: 'all' as const, label: 'All Plates' },
            { id: 'chef' as const, label: "Chef's Specials" },
            { id: 'popular' as const, label: 'Most Ordered' },
            { id: 'seasonal' as const, label: 'Winter Seasonal' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCollectionFilter(item.id)}
              className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                collectionFilter === item.id
                  ? 'bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] border-[var(--ql-accent)]'
                  : 'bg-[var(--ql-surface)]/70 border-[var(--ql-border)] text-[var(--ql-muted)] hover:text-[var(--ql-ink)]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <span className="ml-auto text-xs text-[var(--ql-muted)] tabular-nums">
            {filtered.length} plate{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Multi-Tier Informative Card Showcase */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center rounded-[36px] border border-[var(--ql-border-subtle)] bg-[var(--ql-surface)]/45">
            <p className="font-display text-2xl">No dishes match your current filter</p>
            <button
              type="button"
              onClick={() => {
                onChangeCategory('all');
                setCollectionFilter('all');
                setDietaryFilter('all');
                setSearchQuery('');
              }}
              className="mt-4 px-5 py-2.5 rounded-full text-xs font-medium border border-[var(--ql-border)] hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] transition-colors cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Editorial Featured Dish (Expandable Ingredients & Technique) */}
            {featuredLead && (
              <EditorialFeaturedCard
                dish={featuredLead}
                category={categories.find((c) => c.id === featuredLead.categoryId)}
                currencySymbol={currencySymbol}
                isFavorite={favoriteIds.includes(featuredLead.id)}
                onToggleFavorite={onToggleFavorite}
                onSelectDish={onSelectDish}
                onQuickAdd={onQuickAdd}
              />
            )}

            {/* Signature Circular Dish Cards */}
            {signatureRow.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {signatureRow.map((dish) => (
                  <SignatureDishCard
                    key={dish.id}
                    dish={dish}
                    category={categories.find((c) => c.id === dish.categoryId)}
                    currencySymbol={currencySymbol}
                    isFavorite={favoriteIds.includes(dish.id)}
                    onToggleFavorite={onToggleFavorite}
                    onSelectDish={onSelectDish}
                    onQuickAdd={onQuickAdd}
                  />
                ))}
              </div>
            )}

            {/* Compact Informative Menu Cards */}
            {compactList.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {compactList.map((dish) => (
                  <CompactMenuCard
                    key={dish.id}
                    dish={dish}
                    category={categories.find((c) => c.id === dish.categoryId)}
                    currencySymbol={currencySymbol}
                    isFavorite={favoriteIds.includes(dish.id)}
                    onToggleFavorite={onToggleFavorite}
                    onSelectDish={onSelectDish}
                    onQuickAdd={onQuickAdd}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
