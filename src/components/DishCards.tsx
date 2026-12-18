import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Clock, Eye, Flame, Heart, Plus, Star } from 'lucide-react';
import { DishVisual } from './DishVisual';
import { formatMoney } from '../lib/api';
import { getDishMeta } from '../lib/dishMeta';
import type { CategoryItem, DishItem } from '../types';

interface CardProps {
  dish: DishItem;
  category?: CategoryItem;
  currencySymbol: string;
  isFavorite: boolean;
  onToggleFavorite: (dishId: string) => void;
  onSelectDish: (dish: DishItem) => void;
  onQuickAdd: (dish: DishItem) => void;
}

/**
 * 1. SignatureDishCard — Large circular photograph, overlapping circular price & discount seals,
 *    rating, review count, prep time, spice level, Veg/Non-Veg indicator, favorite, quick-view & add.
 */
export function SignatureDishCard({
  dish,
  category,
  currencySymbol,
  isFavorite,
  onToggleFavorite,
  onSelectDish,
  onQuickAdd,
}: CardProps) {
  const meta = getDishMeta(dish);

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5 }}
      className="group relative flex flex-col p-5 pt-7 rounded-[40px] border border-[var(--ql-border)] bg-[var(--ql-elevated)] hover:border-[var(--ql-accent)]/60 transition-all"
      style={{ boxShadow: 'var(--ql-card-shadow)' }}
    >
      {/* Top Action & Rating Row */}
      <div className="flex items-center justify-between text-[11px] mb-4">
        <span className="inline-flex items-center gap-1.5 text-[var(--ql-ink)] font-medium">
          <Star className="w-3.5 h-3.5 fill-current text-[var(--ql-secondary)]" />
          <span className="font-mono-num">{meta.rating}</span>
          <span className="text-[var(--ql-muted)]">({meta.reviewCount})</span>
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectDish(dish)}
            aria-label={`Quick view ${dish.name}`}
            className="w-8 h-8 rounded-full border border-[var(--ql-border)] flex items-center justify-center text-[var(--ql-muted)] hover:text-[var(--ql-ink)] hover:bg-[var(--ql-surface)] transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(dish.id)}
            aria-label={isFavorite ? 'Remove favorite' : 'Save favorite'}
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              isFavorite
                ? 'border-[var(--ql-accent)] bg-[var(--ql-soft-wash)] text-[var(--ql-accent)]'
                : 'border-[var(--ql-border)] text-[var(--ql-muted)] hover:text-[var(--ql-ink)]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Concentric Circular Dish Visual */}
      <div className="relative mx-auto my-1">
        <div className="w-52 h-52 sm:w-56 sm:h-56 rounded-full p-2 border border-dashed border-[var(--ql-accent)]/40 group-hover:border-[var(--ql-accent)] transition-colors">
          <button
            type="button"
            onClick={() => onSelectDish(dish)}
            className="block w-full h-full rounded-full overflow-hidden cursor-pointer"
          >
            <DishVisual dish={dish} aspectClass="w-full h-full" />
          </button>
        </div>

        {/* Discount Badge Circle */}
        {meta.discountPercent && (
          <span className="absolute -top-1 left-0 w-13 h-13 rounded-full bg-[var(--ql-secondary)] text-white flex flex-col items-center justify-center shadow-md font-mono-num text-[11px] font-semibold">
            -{meta.discountPercent}%
          </span>
        )}

        {/* Overlapping Circular Price Medallion */}
        <span className="absolute -bottom-2 -right-2 w-16 h-16 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] flex flex-col items-center justify-center shadow-lg border-4 border-[var(--ql-elevated)]">
          <span className="font-mono-num text-xs font-semibold leading-none">
            {formatMoney(dish.price, currencySymbol).replace('.00', '')}
          </span>
          {dish.compareAtPrice && (
            <span className="font-mono-num text-[9px] line-through opacity-75 mt-0.5">
              {formatMoney(dish.compareAtPrice, currencySymbol).replace('.00', '')}
            </span>
          )}
        </span>
      </div>

      {/* Rich Details */}
      <div className="text-center mt-6 space-y-2">
        <p className="text-[11px] text-[var(--ql-muted)]">
          {category?.name} · {dish.chineseName} · {meta.isVegetarian ? 'Vegetarian' : 'Non-Veg'}
        </p>
        <button type="button" onClick={() => onSelectDish(dish)} className="cursor-pointer">
          <h3 className="font-display text-2xl font-medium leading-snug text-[var(--ql-ink)] group-hover:text-[var(--ql-accent)] transition-colors">
            {dish.name}
          </h3>
        </button>
        <p className="text-xs text-[var(--ql-muted)] leading-relaxed line-clamp-2 max-w-xs mx-auto">
          {dish.description}
        </p>
      </div>

      {/* Prep / Spice / Action Footer */}
      <div className="mt-auto pt-5 flex items-center justify-between border-t border-[var(--ql-border-subtle)] text-[11px] text-[var(--ql-muted)]">
        <div className="flex items-center gap-3 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> {dish.prepMinutes}m
          </span>
          <span>
            {dish.spiceLevel > 0 ? (
              <span className="inline-flex items-center gap-0.5 text-[var(--ql-secondary)] font-medium">
                <Flame className="w-3 h-3" /> {dish.spiceLevel}/3
              </span>
            ) : (
              'Mild'
            )}
          </span>
          {dish.popular && <span className="text-[var(--ql-accent)] font-medium">Popular</span>}
        </div>

        <button
          type="button"
          disabled={!dish.available}
          onClick={() => (dish.customizations.length > 0 ? onSelectDish(dish) : onQuickAdd(dish))}
          className="inline-flex items-center gap-1 h-9 px-4 rounded-full bg-[var(--ql-ink)] text-[var(--ql-bg)] text-xs font-medium hover:bg-[var(--ql-accent)] hover:text-[var(--ql-accent-ink)] disabled:opacity-40 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {dish.customizations.length > 0 ? 'Customize' : 'Add'}
        </button>
      </div>
    </motion.article>
  );
}

/**
 * 2. EditorialFeaturedCard — Large asymmetric showcase with expandable ingredients, technique & flavor profile.
 */
export function EditorialFeaturedCard({
  dish,
  category,
  currencySymbol,
  isFavorite,
  onToggleFavorite,
  onSelectDish,
  onQuickAdd,
}: CardProps) {
  const [expanded, setExpanded] = useState(false);
  const meta = getDishMeta(dish);

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      className="group p-5 sm:p-6 ql-vessel border border-[var(--ql-border)] bg-[var(--ql-surface)]/55 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
      style={{ boxShadow: 'var(--ql-card-shadow)' }}
    >
      <div className="md:col-span-5 relative flex items-center justify-center">
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full p-2.5 border border-dashed border-[var(--ql-accent)]/40">
          <button
            type="button"
            onClick={() => onSelectDish(dish)}
            className="block w-full h-full rounded-full overflow-hidden border-4 border-[var(--ql-elevated)] shadow-xl cursor-pointer"
          >
            <DishVisual dish={dish} aspectClass="w-full h-full" />
          </button>
          <span className="absolute bottom-1 right-1 w-16 h-16 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] flex flex-col items-center justify-center shadow-lg border-4 border-[var(--ql-surface)] font-mono-num text-xs font-semibold">
            {formatMoney(dish.price, currencySymbol).replace('.00', '')}
          </span>
        </div>
      </div>

      <div className="md:col-span-7 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ql-muted)]">
          <span>Chef's Recommendation · {category?.name} · {dish.chineseName}</span>
          <span className="inline-flex items-center gap-1 text-[var(--ql-ink)] font-medium">
            <Star className="w-3.5 h-3.5 fill-current text-[var(--ql-secondary)]" /> {meta.rating} ({meta.reviewCount})
          </span>
        </div>

        <button type="button" onClick={() => onSelectDish(dish)} className="text-left cursor-pointer">
          <h3 className="font-display text-3xl sm:text-4xl font-medium leading-tight group-hover:text-[var(--ql-accent)] transition-colors">
            {dish.name}
          </h3>
        </button>

        <p className="text-xs sm:text-sm text-[var(--ql-muted)] leading-relaxed">{dish.description}</p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--ql-muted)] pt-1">
          <span>Flavor: <strong className="text-[var(--ql-ink)] font-medium">{meta.flavorProfile}</strong></span>
          <span>Prep: <strong className="text-[var(--ql-ink)] font-medium tabular-nums">{dish.prepMinutes} min</strong></span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ql-accent)] hover:underline cursor-pointer"
        >
          <span>{expanded ? 'Hide technique & ingredients' : 'Inspect technique & ingredients'}</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 rounded-[22px] bg-[var(--ql-elevated)] border border-[var(--ql-border-subtle)] text-xs space-y-1.5 mt-1">
                <p><span className="text-[var(--ql-muted)]">Technique:</span> {meta.technique}</p>
                <p><span className="text-[var(--ql-muted)]">Key Ingredients:</span> {dish.ingredients.join(' · ')}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={!dish.available}
            onClick={() => (dish.customizations.length > 0 ? onSelectDish(dish) : onQuickAdd(dish))}
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] text-xs font-semibold hover:bg-[var(--ql-accent-hover)] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {dish.customizations.length > 0 ? 'Customize Dish' : 'Add to Bag'}
          </button>
          <button
            type="button"
            onClick={() => onSelectDish(dish)}
            className="h-10 px-5 rounded-full border border-[var(--ql-border)] text-xs font-medium hover:bg-[var(--ql-elevated)] transition-colors cursor-pointer"
          >
            View Details
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(dish.id)}
            aria-label={isFavorite ? 'Remove favorite' : 'Save favorite'}
            className={`w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer ${
              isFavorite ? 'border-[var(--ql-accent)] text-[var(--ql-accent)]' : 'border-[var(--ql-border)] text-[var(--ql-muted)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>
    </motion.article>
  );
}

/**
 * 3. CompactMenuCard — Efficient informative horizontal card with circular/pebble dish image,
 *    Veg/Non-Veg indicator, prep time, spice heat, availability & circular Add button.
 */
export function CompactMenuCard({
  dish,
  category,
  currencySymbol,
  isFavorite,
  onToggleFavorite,
  onSelectDish,
  onQuickAdd,
}: CardProps) {
  const meta = getDishMeta(dish);

  return (
    <article className="group flex items-center gap-4 p-4 ql-petal border border-[var(--ql-border-subtle)] bg-[var(--ql-elevated)]/65 hover:bg-[var(--ql-elevated)] hover:border-[var(--ql-accent)]/50 transition-all">
      <button
        type="button"
        onClick={() => onSelectDish(dish)}
        className="w-22 h-22 rounded-full overflow-hidden shrink-0 border border-[var(--ql-border)] cursor-pointer"
      >
        <DishVisual dish={dish} aspectClass="w-full h-full" />
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--ql-muted)]">
          <span className="truncate">
            {dish.chineseName} · {meta.isVegetarian ? 'Veg' : 'Non-Veg'} · {dish.prepMinutes}m
            {dish.spiceLevel > 0 ? ` · Heat ${dish.spiceLevel}` : ''}
          </span>
          <button
            type="button"
            onClick={() => onToggleFavorite(dish.id)}
            aria-label={isFavorite ? 'Remove favorite' : 'Save favorite'}
            className={`cursor-pointer shrink-0 ${isFavorite ? 'text-[var(--ql-accent)]' : 'text-[var(--ql-muted)]'}`}
          >
            <Heart className={`w-3 h-3 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        <button type="button" onClick={() => onSelectDish(dish)} className="text-left block w-full mt-0.5 cursor-pointer">
          <h3 className="font-display text-xl font-medium leading-tight group-hover:text-[var(--ql-accent)] truncate">
            {dish.name}
          </h3>
          <p className="text-[11px] text-[var(--ql-muted)] line-clamp-2 mt-1 leading-relaxed">
            {dish.description}
          </p>
        </button>

        <div className="flex items-center justify-between mt-2.5">
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-xs font-semibold">{formatMoney(dish.price, currencySymbol)}</span>
            <span className="text-[10px] text-[var(--ql-muted)]">
              {dish.available ? (category?.name || 'Available') : 'Unavailable'}
            </span>
          </div>
          <button
            type="button"
            disabled={!dish.available}
            onClick={() => (dish.customizations.length > 0 ? onSelectDish(dish) : onQuickAdd(dish))}
            aria-label={`Add ${dish.name}`}
            className="w-8 h-8 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
