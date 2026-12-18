import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Search, X } from 'lucide-react';
import { DishVisual } from './DishVisual';
import { formatMoney } from '../lib/api';
import { COPY } from '../lib/i18n';
import type { Locale } from '../lib/i18n';
import type { CategoryItem, DishItem } from '../types';

interface SearchOverlayProps {
  open: boolean;
  dishes: DishItem[];
  categories: CategoryItem[];
  currencySymbol: string;
  locale: Locale;
  onClose: () => void;
  onSelectDish: (dish: DishItem) => void;
  onQuickAdd: (dish: DishItem) => void;
  onSelectCategory: (categoryId: string) => void;
}

const POPULAR_TERMS = ['Peking Duck', 'Soup Dumplings', 'Mapo Tofu', 'Noodles', 'Longjing', 'Crab'];

export function SearchOverlay({
  open,
  dishes,
  categories,
  currencySymbol,
  locale,
  onClose,
  onSelectDish,
  onQuickAdd,
  onSelectCategory,
}: SearchOverlayProps) {
  const t = COPY[locale];
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 120);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dishes.filter((d) => d.popular || d.chefSpecial).slice(0, 6);
    return dishes
      .filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.chineseName.includes(q) ||
          d.description.toLowerCase().includes(q) ||
          d.ingredients.some((i) => i.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [dishes, query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-start justify-center p-4 sm:pt-16"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[82vh] overflow-y-auto rounded-[36px] border border-[var(--ql-border)] bg-[var(--ql-elevated)] text-[var(--ql-ink)] p-6 sm:p-8 space-y-6"
            style={{ boxShadow: 'var(--ql-card-shadow)' }}
          >
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ql-muted)]" />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full h-12 pl-11 pr-5 rounded-full bg-[var(--ql-bg)] border border-[var(--ql-border)] text-sm text-[var(--ql-ink)] placeholder:text-[var(--ql-muted)]"
                />
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="w-12 h-12 rounded-full border border-[var(--ql-border)] flex items-center justify-center hover:bg-[var(--ql-surface)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[var(--ql-muted)]">{t.popularSearches}</p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_TERMS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className={`px-3.5 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
                      query.toLowerCase() === term.toLowerCase()
                        ? 'bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] border-[var(--ql-accent)]'
                        : 'border-[var(--ql-border)] text-[var(--ql-ink)] hover:bg-[var(--ql-surface)]'
                    }`}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-medium text-[var(--ql-muted)]">
                {query.trim() ? `${results.length} matching dish(es)` : t.featuredPlates}
              </p>
              {results.length === 0 ? (
                <p className="text-sm text-[var(--ql-muted)] py-6 text-center">No dishes matched “{query}”.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {results.map((dish) => (
                    <div
                      key={dish.id}
                      className="flex items-center gap-3.5 p-2.5 rounded-[24px] border border-[var(--ql-border-subtle)] bg-[var(--ql-bg)]/70 hover:bg-[var(--ql-surface)] transition-colors group"
                    >
                      <button
                        type="button"
                        onClick={() => { onClose(); onSelectDish(dish); }}
                        className="w-16 h-16 rounded-full overflow-hidden shrink-0 cursor-pointer"
                      >
                        <DishVisual dish={dish} aspectClass="w-full h-full" />
                      </button>
                      <button
                        type="button"
                        onClick={() => { onClose(); onSelectDish(dish); }}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="font-display text-lg font-medium leading-tight truncate group-hover:text-[var(--ql-accent)]">
                          {dish.name}
                        </p>
                        <p className="text-[11px] text-[var(--ql-muted)] mt-0.5 tabular-nums">
                          {dish.chineseName} · <span className="font-mono-num">{formatMoney(dish.price, currencySymbol)}</span>
                        </p>
                      </button>
                      <button
                        type="button"
                        disabled={!dish.available}
                        onClick={() => (dish.customizations.length > 0 ? (onClose(), onSelectDish(dish)) : onQuickAdd(dish))}
                        aria-label={`Add ${dish.name}`}
                        className="w-9 h-9 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[var(--ql-border-subtle)] space-y-2.5">
              <p className="text-xs font-medium text-[var(--ql-muted)]">{t.browseCategories}</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.id);
                      onClose();
                      document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-3 py-1.5 rounded-full text-[11px] bg-[var(--ql-surface)] text-[var(--ql-ink)] hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
