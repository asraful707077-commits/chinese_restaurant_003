import { useEffect, useState } from 'react';
import { Flame, Heart, Minus, Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { DishVisual } from './DishVisual';
import { formatMoney } from '../lib/api';
import type { DishItem } from '../types';

interface DishDetailModalProps {
  dish: DishItem | null;
  currencySymbol: string;
  isFavorite: boolean;
  onToggleFavorite: (dishId: string) => void;
  onClose: () => void;
  onAddToCart: (
    dish: DishItem,
    quantity: number,
    selectedOptionIds: string[],
    selectedLabels: { groupName: string; label: string; priceDelta: number }[],
    unitPrice: number,
    notes: string
  ) => void;
}

export function DishDetailModal({
  dish,
  currencySymbol,
  isFavorite,
  onToggleFavorite,
  onClose,
  onAddToCart,
}: DishDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>({});
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!dish) return;
    setQuantity(1);
    setNotes('');
    const defaults: Record<string, string[]> = {};
    for (const group of dish.customizations) {
      if (group.required && group.options.length > 0) {
        defaults[group.id] = [group.options[0].id];
      } else {
        defaults[group.id] = [];
      }
    }
    setSelectedByGroup(defaults);
  }, [dish]);

  useEffect(() => {
    if (!dish) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dish, onClose]);

  const toggleOption = (groupId: string, optionId: string, multi: boolean) => {
    setSelectedByGroup((prev) => {
      const current = prev[groupId] || [];
      if (multi) {
        return {
          ...prev,
          [groupId]: current.includes(optionId)
            ? current.filter((id) => id !== optionId)
            : [...current, optionId],
        };
      }
      return { ...prev, [groupId]: current.includes(optionId) ? [] : [optionId] };
    });
  };

  let unitPrice = dish?.price || 0;
  const selectedIds: string[] = [];
  const selectedLabels: { groupName: string; label: string; priceDelta: number }[] = [];

  if (dish) {
    for (const group of dish.customizations) {
      const picked = selectedByGroup[group.id] || [];
      for (const optId of picked) {
        const opt = group.options.find((o) => o.id === optId);
        if (opt) {
          unitPrice += opt.priceDelta;
          selectedIds.push(opt.id);
          selectedLabels.push({ groupName: group.name, label: opt.label, priceDelta: opt.priceDelta });
        }
      }
    }
  }

  return (
    <AnimatePresence>
      {dish && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[36px] bg-[var(--ql-elevated)] text-[var(--ql-ink)] border border-[var(--ql-border)] grid grid-cols-1 md:grid-cols-12"
            style={{ boxShadow: 'var(--ql-card-shadow)' }}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dish details"
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full flex items-center justify-center bg-[var(--ql-bg)]/90 text-[var(--ql-ink)] border border-[var(--ql-border)] hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="md:col-span-5 bg-[var(--ql-surface)]">
              <DishVisual dish={dish} aspectClass="aspect-[4/3] md:aspect-auto md:h-full" />
            </div>

            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col gap-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ql-muted)] mb-2">
                  <span>{dish.chineseName}</span>
                  {dish.chefSpecial && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Chef's Signature</span>
                    </>
                  )}
                  {dish.seasonal && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Seasonal</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{dish.prepMinutes} min</span>
                </div>
                <div className="flex items-start justify-between gap-4 pr-8">
                  <h2 className="font-display text-3xl sm:text-4xl font-medium leading-[1.08] text-[var(--ql-ink)]">
                    {dish.name}
                  </h2>
                </div>
                <div className="flex items-baseline gap-3 mt-2">
                  <span className="font-mono-num text-xl font-medium text-[var(--ql-ink)]">
                    {formatMoney(dish.price, currencySymbol)}
                  </span>
                  {dish.compareAtPrice && (
                    <span className="font-mono-num text-sm line-through text-[var(--ql-muted)]">
                      {formatMoney(dish.compareAtPrice, currencySymbol)}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[var(--ql-muted)]">{dish.description}</p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--ql-muted)] border-y border-[var(--ql-border-subtle)] py-3">
                {dish.spiceLevel > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[var(--ql-secondary)] font-medium">
                    <Flame className="w-3.5 h-3.5" />
                    Heat {dish.spiceLevel}/3
                  </span>
                ) : (
                  <span>Gentle · Non-spicy</span>
                )}
                {dish.dietary.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{dish.dietary.join(' · ')}</span>
                  </>
                )}
                {dish.calories && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{dish.calories} kcal</span>
                  </>
                )}
              </div>

              {dish.ingredients.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[var(--ql-ink)] mb-1.5">Key Ingredients</h3>
                  <p className="text-xs text-[var(--ql-muted)] leading-relaxed">{dish.ingredients.join(' · ')}</p>
                </div>
              )}

              {dish.customizations.map((group) => (
                <div key={group.id} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--ql-ink)]">{group.name}</span>
                    <span className="text-[var(--ql-muted)]">
                      {group.required ? 'Required' : group.multiSelect ? 'Select any' : 'Optional'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {group.options.map((opt) => {
                      const active = (selectedByGroup[group.id] || []).includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleOption(group.id, opt.id, group.multiSelect)}
                          className={`flex items-center justify-between px-4 py-2.5 rounded-full text-left text-xs border transition-colors cursor-pointer ${
                            active
                              ? 'border-[var(--ql-accent)] bg-[var(--ql-soft-wash)] text-[var(--ql-ink)] font-medium'
                              : 'border-[var(--ql-border)] text-[var(--ql-muted)] hover:text-[var(--ql-ink)]'
                          }`}
                        >
                          <span className="truncate">{opt.label}</span>
                          <span className="font-mono-num shrink-0 ml-2">
                            {opt.priceDelta > 0 ? `+${formatMoney(opt.priceDelta, currencySymbol)}` : 'Incl.'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div>
                <label htmlFor="dish-notes" className="block text-xs font-semibold text-[var(--ql-ink)] mb-1.5">
                  Kitchen Notes
                </label>
                <input
                  id="dish-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Allergies, sauce on the side, or plating request..."
                  className="w-full px-4 py-2.5 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)] placeholder:text-[var(--ql-muted)]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 mt-auto">
                <div className="flex items-center rounded-full border border-[var(--ql-border)] bg-[var(--ql-bg)] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-11 flex items-center justify-center text-[var(--ql-ink)] hover:bg-[var(--ql-surface)] transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-9 text-center font-mono-num text-sm">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    aria-label="Increase quantity"
                    className="w-10 h-11 flex items-center justify-center text-[var(--ql-ink)] hover:bg-[var(--ql-surface)] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!dish.available}
                  onClick={() => {
                    onAddToCart(dish, quantity, selectedIds, selectedLabels, unitPrice, notes.trim());
                    onClose();
                  }}
                  className="flex-1 min-w-[180px] h-11 px-6 rounded-full text-xs font-semibold tracking-wide bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] hover:bg-[var(--ql-accent-hover)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {dish.available
                    ? `Add to Bag · ${formatMoney(unitPrice * quantity, currencySymbol)}`
                    : 'Currently Unavailable'}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(dish.id)}
                  aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                  className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                    isFavorite
                      ? 'border-[var(--ql-accent)] text-[var(--ql-accent)] bg-[var(--ql-soft-wash)]'
                      : 'border-[var(--ql-border)] text-[var(--ql-muted)] hover:text-[var(--ql-ink)]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
