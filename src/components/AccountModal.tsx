import { useEffect, useState } from 'react';
import { LogOut, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { apiRequest, formatMoney } from '../lib/api';
import type { DishItem, OrderRecord, ReservationRecord, SavedAddress, UserProfile } from '../types';

interface AccountModalProps {
  open: boolean;
  user: UserProfile | null;
  dishes: DishItem[];
  currencySymbol: string;
  onClose: () => void;
  onAuthSuccess: (token: string, user: UserProfile) => void;
  onLogout: () => void;
  onUserUpdated: (user: UserProfile) => void;
  onOpenAdmin: () => void;
  onSelectDish: (dish: DishItem) => void;
}

export function AccountModal({
  open,
  user,
  dishes,
  currencySymbol,
  onClose,
  onAuthSuccess,
  onLogout,
  onUserUpdated,
  onOpenAdmin,
  onSelectDish,
}: AccountModalProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [panelTab, setPanelTab] = useState<'orders' | 'reservations' | 'favorites' | 'profile'>('orders');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);

  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [newAddressLabel, setNewAddressLabel] = useState('Home');
  const [newStreet, setNewStreet] = useState('');
  const [newCity, setNewCity] = useState('New York');
  const [newPostal, setNewPostal] = useState('');
  const [profileMsg, setProfileMsg] = useState('');

  useEffect(() => {
    if (!open || !user) return;
    setProfileName(user.name);
    setProfilePhone(user.phone);
    setProfileMsg('');
    apiRequest<{ orders: OrderRecord[] }>('/api/account/orders').then((r) => setOrders(r.orders)).catch(() => {});
    apiRequest<{ reservations: ReservationRecord[] }>('/api/account/reservations').then((r) => setReservations(r.reservations)).catch(() => {});
  }, [open, user]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setBusy(true);
    try {
      if (authTab === 'login') {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        onAuthSuccess(res.token, res.user);
      } else {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, phone, password }),
        });
        onAuthSuccess(res.token, res.user);
      }
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileMsg('');
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/account/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name: profileName, phone: profilePhone }),
      });
      onUserUpdated(res.user);
      setProfileMsg('Profile saved.');
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Failed to save.');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newStreet.trim() || !newPostal.trim()) return;
    const nextAddr: SavedAddress = {
      id: `addr-${Date.now()}`,
      label: newAddressLabel.trim() || 'Saved Address',
      street: newStreet.trim(),
      city: newCity.trim() || 'New York',
      postalCode: newPostal.trim(),
    };
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/account/profile', {
        method: 'PATCH',
        body: JSON.stringify({ addresses: [...user.addresses, nextAddr] }),
      });
      onUserUpdated(res.user);
      setNewStreet('');
      setNewPostal('');
    } catch {
      // ignore inline
    }
  };

  const handleRemoveAddress = async (id: string) => {
    if (!user) return;
    const res = await apiRequest<{ user: UserProfile }>('/api/account/profile', {
      method: 'PATCH',
      body: JSON.stringify({ addresses: user.addresses.filter((a) => a.id !== id) }),
    });
    onUserUpdated(res.user);
  };

  const favoriteDishes = user ? dishes.filter((d) => user.favoriteDishIds.includes(d.id)) : [];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg h-full bg-[var(--ql-elevated)] text-[var(--ql-ink)] border-l border-[var(--ql-border)] md:rounded-l-[36px] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--ql-border-subtle)]">
              <div>
                <h2 className="font-display text-2xl font-medium">
                  {user ? user.name : 'Guest Account'}
                </h2>
                <p className="text-xs text-[var(--ql-muted)] mt-0.5">
                  {user ? `${user.email} · ${user.role === 'admin' ? 'Administrator' : 'Member'}` : 'Orders, reservations & favorites'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close account panel"
                className="w-9 h-9 rounded-full flex items-center justify-center border border-[var(--ql-border)] hover:bg-[var(--ql-surface)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!user ? (
              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
                <div className="grid grid-cols-2 rounded-full border border-[var(--ql-border)] p-1 bg-[var(--ql-bg)]">
                  {(['login', 'register'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => { setAuthTab(tab); setAuthError(''); }}
                      className={`py-2 rounded-full text-xs font-medium capitalize transition-colors cursor-pointer ${
                        authTab === tab
                          ? 'bg-[var(--ql-accent)] text-[var(--ql-accent-ink)]'
                          : 'text-[var(--ql-muted)] hover:text-[var(--ql-ink)]'
                      }`}
                    >
                      {tab === 'login' ? 'Sign In' : 'Create Account'}
                    </button>
                  ))}
                </div>

                {authError && (
                  <div className="p-3 text-xs border border-rose-500/40 bg-rose-500/10 text-rose-500">
                    {authError}
                  </div>
                )}

                <form onSubmit={handleAuth} className="space-y-3.5">
                  {authTab === 'register' && (
                    <>
                      <input
                        required
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full name"
                        className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                      />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Phone number (optional)"
                        className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                      />
                    </>
                  )}
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                  />
                  <input
                    required
                    type="password"
                    minLength={authTab === 'register' ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authTab === 'register' ? 'Password (8+ characters)' : 'Password'}
                    className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full h-11 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] text-xs font-semibold hover:bg-[var(--ql-accent-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {busy ? 'Please wait...' : authTab === 'login' ? 'Sign In' : 'Create Account'}
                  </button>
                </form>

                <div className="pt-6 border-t border-[var(--ql-border-subtle)] flex items-center justify-between text-xs">
                  <span className="text-[var(--ql-muted)]">Restaurant team member?</span>
                  <button
                    type="button"
                    onClick={() => { onClose(); onOpenAdmin(); }}
                    className="text-[var(--ql-accent)] font-medium hover:underline cursor-pointer"
                  >
                    Open Management Studio →
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-5 px-6 border-b border-[var(--ql-border-subtle)] overflow-x-auto no-scrollbar">
                  {[
                    { id: 'orders' as const, label: 'Orders' },
                    { id: 'reservations' as const, label: 'Reservations' },
                    { id: 'favorites' as const, label: 'Favorites' },
                    { id: 'profile' as const, label: 'Profile' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPanelTab(tab.id)}
                      className={`py-3 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                        panelTab === tab.id
                          ? 'border-[var(--ql-accent)] text-[var(--ql-ink)]'
                          : 'border-transparent text-[var(--ql-muted)] hover:text-[var(--ql-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                  {panelTab === 'orders' && (
                    orders.length === 0 ? (
                      <p className="text-xs text-[var(--ql-muted)] py-8">No orders yet. Your placed orders will appear here.</p>
                    ) : (
                      <div className="divide-y divide-[var(--ql-border-subtle)]">
                        {orders.map((ord) => (
                          <div key={ord.id} className="py-4 space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono-num font-medium">{ord.orderNumber}</span>
                              <span className="capitalize text-[var(--ql-muted)]">{ord.status.replace(/_/g, ' ')}</span>
                            </div>
                            <p className="text-xs text-[var(--ql-muted)]">
                              {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(' · ')}
                            </p>
                            <div className="flex items-center justify-between text-xs pt-1">
                              <span className="text-[var(--ql-muted)]">{new Date(ord.createdAt).toLocaleDateString()}</span>
                              <span className="font-mono-num font-medium">{formatMoney(ord.total, currencySymbol)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  )}

                  {panelTab === 'reservations' && (
                    reservations.length === 0 ? (
                      <p className="text-xs text-[var(--ql-muted)] py-8">No upcoming or past reservations found.</p>
                    ) : (
                      <div className="divide-y divide-[var(--ql-border-subtle)]">
                        {reservations.map((r) => (
                          <div key={r.id} className="py-4 space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span className="font-mono-num font-medium">{r.confirmationCode}</span>
                              <span className="capitalize text-[var(--ql-muted)]">{r.status}</span>
                            </div>
                            <p className="text-[var(--ql-ink)]">{r.date} at {r.time} · {r.guests} Guests</p>
                            <p className="text-[var(--ql-muted)]">{r.zone} (Table {r.tableLabel})</p>
                          </div>
                        ))}
                      </div>
                    )
                  )}

                  {panelTab === 'favorites' && (
                    favoriteDishes.length === 0 ? (
                      <p className="text-xs text-[var(--ql-muted)] py-8">Save dishes from the menu using the heart icon.</p>
                    ) : (
                      <div className="divide-y divide-[var(--ql-border-subtle)]">
                        {favoriteDishes.map((dish) => (
                          <button
                            key={dish.id}
                            type="button"
                            onClick={() => { onClose(); onSelectDish(dish); }}
                            className="w-full py-3.5 flex items-center justify-between text-left hover:bg-[var(--ql-surface)] px-2 -mx-2 transition-colors cursor-pointer"
                          >
                            <div>
                              <p className="text-sm font-medium">{dish.name}</p>
                              <p className="text-xs text-[var(--ql-muted)]">{dish.chineseName}</p>
                            </div>
                            <span className="font-mono-num text-xs">{formatMoney(dish.price, currencySymbol)}</span>
                          </button>
                        ))}
                      </div>
                    )
                  )}

                  {panelTab === 'profile' && (
                    <div className="space-y-6">
                      <form onSubmit={handleSaveProfile} className="space-y-3">
                        <h3 className="text-xs font-semibold">Contact Details</h3>
                        <input
                          type="text"
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          placeholder="Name"
                          className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)]"
                        />
                        <input
                          type="tel"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          placeholder="Phone"
                          className="w-full px-3 py-2.5 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)]"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 text-xs font-medium bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] cursor-pointer"
                        >
                          Save Changes
                        </button>
                        {profileMsg && <p className="text-xs text-[var(--ql-accent)]">{profileMsg}</p>}
                      </form>

                      {user.role !== 'admin' && (
                        <div className="space-y-3 pt-4 border-t border-[var(--ql-border-subtle)]">
                          <h3 className="text-xs font-semibold">Saved Addresses</h3>
                          {user.addresses.map((addr) => (
                            <div key={addr.id} className="flex items-start justify-between text-xs border border-[var(--ql-border)] p-3">
                              <div>
                                <p className="font-medium">{addr.label}</p>
                                <p className="text-[var(--ql-muted)] mt-0.5">{addr.street}, {addr.city} {addr.postalCode}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveAddress(addr.id)}
                                className="text-[var(--ql-muted)] hover:text-rose-500 cursor-pointer"
                                aria-label="Remove address"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <form onSubmit={handleAddAddress} className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={newAddressLabel}
                                onChange={(e) => setNewAddressLabel(e.target.value)}
                                placeholder="Label (Home, Office)"
                                className="px-3 py-2 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)]"
                              />
                              <input
                                type="text"
                                value={newPostal}
                                onChange={(e) => setNewPostal(e.target.value)}
                                placeholder="Postal code"
                                className="px-3 py-2 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)]"
                              />
                            </div>
                            <input
                              type="text"
                              value={newStreet}
                              onChange={(e) => setNewStreet(e.target.value)}
                              placeholder="Street address"
                              className="w-full px-3 py-2 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)]"
                            />
                            <input
                              type="text"
                              value={newCity}
                              onChange={(e) => setNewCity(e.target.value)}
                              placeholder="City"
                              className="w-full px-3 py-2 text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)]"
                            />
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[var(--ql-border)] hover:bg-[var(--ql-surface)] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" /> Add Address
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="px-6 py-4 border-t border-[var(--ql-border-subtle)] flex items-center justify-between">
                  {user.role === 'admin' ? (
                    <button
                      type="button"
                      onClick={() => { onClose(); onOpenAdmin(); }}
                      className="text-xs font-medium text-[var(--ql-accent)] hover:underline cursor-pointer"
                    >
                      Open Admin Studio →
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--ql-muted)] hover:text-[var(--ql-ink)] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
