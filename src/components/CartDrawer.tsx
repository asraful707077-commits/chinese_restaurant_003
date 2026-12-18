import { useState } from 'react';
import { Check, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { apiRequest, formatMoney } from '../lib/api';
import { DishVisual } from './DishVisual';
import type { CartEntry, OrderRecord, RestaurantSettings, UserProfile } from '../types';

interface CartDrawerProps {
  open: boolean;
  items: CartEntry[];
  settings: RestaurantSettings;
  user: UserProfile | null;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  onOrderCreated: (order: OrderRecord) => void;
}

export function CartDrawer({
  open,
  items,
  settings,
  user,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
  onOrderCreated,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'done'>('bag');
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>('delivery');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number; description: string } | null>(null);
  const [couponError, setCouponError] = useState('');

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [street, setStreet] = useState(user?.addresses?.[0]?.street || '');
  const [unit, setUnit] = useState(user?.addresses?.[0]?.unit || '');
  const [city, setCity] = useState(user?.addresses?.[0]?.city || 'New York');
  const [postalCode, setPostalCode] = useState(user?.addresses?.[0]?.postalCode || '10012');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'apple_pay' | 'cod'>('card');
  const [instructions, setInstructions] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const subtotal = items.reduce((s, item) => s + item.unitPrice * item.quantity, 0);
  const discount = appliedCoupon ? Math.min(appliedCoupon.discountAmount, subtotal) : 0;
  const taxable = Math.max(0, subtotal - discount);
  const deliveryFee =
    fulfillment === 'delivery' && subtotal > 0 && subtotal < settings.freeDeliveryThreshold
      ? settings.deliveryFee
      : 0;
  const tax = taxable * settings.taxRate;
  const total = taxable + deliveryFee + tax;

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const res = await apiRequest<{ coupon: { code: string; discountAmount: number; description: string } }>(
        '/api/coupons/validate',
        {
          method: 'POST',
          body: JSON.stringify({ code: couponInput.trim(), subtotal }),
        }
      );
      setAppliedCoupon(res.coupon);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Unable to apply code.');
    }
  };

  const handleOpenCheckout = () => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!customerEmail) setCustomerEmail(user.email);
      if (!customerPhone) setCustomerPhone(user.phone);
      if (!street && user.addresses[0]) {
        setStreet(user.addresses[0].street);
        setUnit(user.addresses[0].unit || '');
        setCity(user.addresses[0].city);
        setPostalCode(user.addresses[0].postalCode);
      }
    }
    setError('');
    setStep('checkout');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: OrderRecord }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          fulfillment,
          address: fulfillment === 'delivery' ? { street, unit: unit || undefined, city, postalCode } : undefined,
          items: items.map((entry) => ({
            dishId: entry.dish.id,
            quantity: entry.quantity,
            selectedOptionIds: entry.selectedOptionIds,
            notes: entry.notes,
          })),
          couponCode: appliedCoupon?.code || undefined,
          paymentMethod,
          specialInstructions: instructions.trim() || undefined,
        }),
      });
      setConfirmedOrder(res.order);
      onOrderCreated(res.order);
      onClear();
      setAppliedCoupon(null);
      setCouponInput('');
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (step === 'done') setStep('bag');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex justify-end"
          onClick={handleClose}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-[var(--ql-elevated)] text-[var(--ql-ink)] border-l border-[var(--ql-border)] md:rounded-l-[36px] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--ql-border-subtle)]">
              <div>
                <h2 className="font-display text-2xl font-medium">
                  {step === 'bag' ? 'Your Order' : step === 'checkout' ? 'Checkout' : 'Order Confirmed'}
                </h2>
                {step === 'bag' && items.length > 0 && (
                  <p className="text-xs text-[var(--ql-muted)] mt-0.5 tabular-nums">
                    {items.reduce((s, i) => s + i.quantity, 0)} item(s) selected
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close order drawer"
                className="w-9 h-9 rounded-full flex items-center justify-center border border-[var(--ql-border)] text-[var(--ql-ink)] hover:bg-[var(--ql-surface)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {step === 'bag' && (
              <>
                <div className="flex-1 overflow-y-auto px-6 py-5">
                  {items.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12">
                      <ShoppingBag className="w-8 h-8 text-[var(--ql-muted)] mb-3 stroke-[1.5]" />
                      <p className="font-display text-2xl text-[var(--ql-ink)]">Your bag is empty</p>
                      <p className="text-xs text-[var(--ql-muted)] mt-1 max-w-xs leading-relaxed">
                        Explore our seasonal menu to add dumplings, wok-fired noodles, or lacquered hearth signatures.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      <div className="grid grid-cols-2 rounded-full border border-[var(--ql-border)] p-1 bg-[var(--ql-bg)]">
                        {(['delivery', 'pickup'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setFulfillment(mode)}
                            className={`py-2 rounded-full text-xs font-medium capitalize transition-colors cursor-pointer ${
                              fulfillment === mode
                                ? 'bg-[var(--ql-accent)] text-[var(--ql-accent-ink)]'
                                : 'text-[var(--ql-muted)] hover:text-[var(--ql-ink)]'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>

                      {fulfillment === 'delivery' && subtotal < settings.freeDeliveryThreshold && (
                        <p className="text-xs text-[var(--ql-muted)] border-b border-[var(--ql-border-subtle)] pb-3">
                          Add {formatMoney(settings.freeDeliveryThreshold - subtotal, settings.currencySymbol)} more for complimentary courier delivery.
                        </p>
                      )}

                      <div className="divide-y divide-[var(--ql-border-subtle)]">
                        {items.map((entry) => (
                          <div key={entry.key} className="py-4 flex gap-3.5">
                            <div className="w-18 h-18 rounded-full shrink-0 overflow-hidden border border-[var(--ql-border-subtle)]">
                              <DishVisual dish={entry.dish} aspectClass="w-full h-full" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-medium text-[var(--ql-ink)] leading-snug">{entry.dish.name}</p>
                                <button
                                  type="button"
                                  onClick={() => onRemove(entry.key)}
                                  aria-label={`Remove ${entry.dish.name}`}
                                  className="text-[var(--ql-muted)] hover:text-[var(--ql-secondary)] cursor-pointer p-0.5"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {entry.selectedLabels.length > 0 && (
                                <p className="text-[11px] text-[var(--ql-muted)] mt-0.5">
                                  {entry.selectedLabels.map((l) => l.label).join(' · ')}
                                </p>
                              )}
                              {entry.notes && (
                                <p className="text-[11px] italic text-[var(--ql-muted)] mt-0.5">“{entry.notes}”</p>
                              )}
                              <div className="flex items-center justify-between mt-3">
                                <div className="flex items-center rounded-full border border-[var(--ql-border)] overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(entry.key, -1)}
                                    className="w-7 h-7 flex items-center justify-center hover:bg-[var(--ql-surface)] cursor-pointer"
                                    aria-label="Decrease"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-7 text-center font-mono-num text-xs">{entry.quantity}</span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(entry.key, 1)}
                                    className="w-7 h-7 flex items-center justify-center hover:bg-[var(--ql-surface)] cursor-pointer"
                                    aria-label="Increase"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                                <span className="font-mono-num text-sm">
                                  {formatMoney(entry.unitPrice * entry.quantity, settings.currencySymbol)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value)}
                            placeholder="Promo code (e.g. LANTERN15)"
                            className="flex-1 px-4 py-2 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)] placeholder:text-[var(--ql-muted)] uppercase"
                          />
                          <button
                            type="button"
                            onClick={handleApplyCoupon}
                            className="px-4 py-2 rounded-full text-xs font-medium border border-[var(--ql-border)] text-[var(--ql-ink)] hover:bg-[var(--ql-surface)] transition-colors cursor-pointer"
                          >
                            Apply
                          </button>
                        </div>
                        {couponError && <p className="text-[11px] text-rose-500 mt-1.5">{couponError}</p>}
                        {appliedCoupon && (
                          <div className="flex items-center justify-between text-[11px] text-[var(--ql-accent)] mt-1.5">
                            <span>{appliedCoupon.code} applied (−{formatMoney(discount, settings.currencySymbol)})</span>
                            <button
                              type="button"
                              onClick={() => setAppliedCoupon(null)}
                              className="underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {items.length > 0 && (
                  <div className="px-6 py-5 border-t border-[var(--ql-border-subtle)] bg-[var(--ql-bg)] space-y-2">
                    <div className="flex justify-between text-xs text-[var(--ql-muted)]">
                      <span>Subtotal</span>
                      <span className="font-mono-num">{formatMoney(subtotal, settings.currencySymbol)}</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-xs text-[var(--ql-accent)]">
                        <span>Discount ({appliedCoupon?.code})</span>
                        <span className="font-mono-num">−{formatMoney(discount, settings.currencySymbol)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs text-[var(--ql-muted)]">
                      <span>{fulfillment === 'delivery' ? 'Courier Delivery' : 'Pickup'}</span>
                      <span className="font-mono-num">
                        {deliveryFee === 0 ? 'Complimentary' : formatMoney(deliveryFee, settings.currencySymbol)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-[var(--ql-muted)]">
                      <span>Estimated Tax</span>
                      <span className="font-mono-num">{formatMoney(tax, settings.currencySymbol)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-semibold text-[var(--ql-ink)] pt-2 border-t border-[var(--ql-border-subtle)]">
                      <span>Total</span>
                      <span className="font-mono-num">{formatMoney(total, settings.currencySymbol)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenCheckout}
                      className="w-full mt-3 h-11 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] text-xs font-semibold tracking-wide hover:bg-[var(--ql-accent-hover)] transition-colors cursor-pointer"
                    >
                      Proceed to Checkout
                    </button>
                  </div>
                )}
              </>
            )}

            {step === 'checkout' && (
              <form onSubmit={handleSubmitOrder} className="flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                  <button
                    type="button"
                    onClick={() => setStep('bag')}
                    className="text-xs text-[var(--ql-muted)] hover:text-[var(--ql-ink)] underline cursor-pointer"
                  >
                    ← Back to bag
                  </button>

                  {error && (
                    <div className="p-3 text-xs border border-rose-500/40 bg-rose-500/10 text-rose-500">
                      {error}
                    </div>
                  )}

                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold text-[var(--ql-ink)]">Guest Contact</h3>
                    <input
                      required
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                    />
                    <input
                      required
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="Email address"
                      className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                    />
                    <input
                      required
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Phone number"
                      className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                    />
                  </div>

                  {fulfillment === 'delivery' && (
                    <div className="space-y-3 pt-2">
                      <h3 className="text-xs font-semibold text-[var(--ql-ink)]">Delivery Address</h3>
                      <input
                        required
                        type="text"
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        placeholder="Street address"
                        className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={unit}
                          onChange={(e) => setUnit(e.target.value)}
                          placeholder="Apt / Suite"
                          className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                        />
                        <input
                          required
                          type="text"
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value)}
                          placeholder="Postal code"
                          className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                        />
                      </div>
                      <input
                        required
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="City"
                        className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                      />
                    </div>
                  )}

                  <div className="space-y-2.5 pt-2">
                    <h3 className="text-xs font-semibold text-[var(--ql-ink)]">Payment Method</h3>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'card' as const, label: 'Card' },
                        { id: 'apple_pay' as const, label: 'Express Pay' },
                        { id: 'cod' as const, label: 'On Delivery' },
                      ].map((pm) => (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPaymentMethod(pm.id)}
                          className={`py-2.5 text-xs font-medium border transition-colors cursor-pointer ${
                            paymentMethod === pm.id
                              ? 'border-[var(--ql-accent)] bg-[var(--ql-soft-wash)] text-[var(--ql-ink)]'
                              : 'border-[var(--ql-border)] text-[var(--ql-muted)]'
                          }`}
                        >
                          {pm.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-[var(--ql-muted)]">
                      {paymentMethod === 'cod'
                        ? 'Settle your receipt directly with our courier or pickup desk upon handoff.'
                        : 'Demo payment authorization — no real card is charged.'}
                    </p>
                  </div>

                  <div className="pt-2">
                    <label htmlFor="order-inst" className="block text-xs font-semibold text-[var(--ql-ink)] mb-1.5">
                      Courier or Kitchen Instructions
                    </label>
                    <textarea
                      id="order-inst"
                      rows={2}
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Gate code, cutlery request, or arrival note..."
                      className="w-full px-3 py-2 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                    />
                  </div>
                </div>

                <div className="px-6 py-5 border-t border-[var(--ql-border-subtle)] bg-[var(--ql-bg)]">
                  <div className="flex justify-between text-sm font-semibold mb-3">
                    <span>Amount Due</span>
                    <span className="font-mono-num">{formatMoney(total, settings.currencySymbol)}</span>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-11 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] text-xs font-semibold tracking-wide hover:bg-[var(--ql-accent-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Confirming with Kitchen...' : `Place Order · ${formatMoney(total, settings.currencySymbol)}`}
                  </button>
                </div>
              </form>
            )}

            {step === 'done' && confirmedOrder && (
              <div className="flex-1 overflow-y-auto px-6 py-10 flex flex-col justify-between">
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center bg-[var(--ql-soft-wash)] text-[var(--ql-accent)] border border-[var(--ql-accent)]/30">
                    <Check className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-[var(--ql-muted)]">Order {confirmedOrder.orderNumber} · {confirmedOrder.paymentRef}</p>
                    <h3 className="font-display text-3xl font-medium mt-1">Thank you, {confirmedOrder.customerName}</h3>
                    <p className="text-xs text-[var(--ql-muted)] leading-relaxed mt-2">
                      Your order has been sent to our hearth kitchen and saved to our live order desk.
                      {confirmedOrder.fulfillment === 'delivery'
                        ? ' Estimated courier arrival is 35–45 minutes.'
                        : ' Pickup will be ready at the Mercer Courtyard desk in 20–25 minutes.'}
                    </p>
                  </div>

                  <div className="border-t border-b border-[var(--ql-border-subtle)] py-4 space-y-2">
                    {confirmedOrder.items.map((item, idx) => (
                      <div key={`${item.dishId}-${idx}`} className="flex justify-between text-xs">
                        <span>{item.quantity}× {item.name}</span>
                        <span className="font-mono-num">{formatMoney(item.lineTotal, settings.currencySymbol)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm font-semibold pt-2 border-t border-[var(--ql-border-subtle)]">
                      <span>Total</span>
                      <span className="font-mono-num">{formatMoney(confirmedOrder.total, settings.currencySymbol)}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full h-11 border border-[var(--ql-border)] text-xs font-medium hover:bg-[var(--ql-surface)] transition-colors cursor-pointer mt-6"
                >
                  Return to Qinglan
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
