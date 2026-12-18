import { useEffect, useState } from 'react';
import { Calendar, Check, Users, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { apiRequest } from '../lib/api';
import type { ReservationRecord, UserProfile } from '../types';

interface AvailabilitySlot {
  time: string;
  available: boolean;
  remainingTables: number;
  zones: string[];
}

interface ReservationModalProps {
  open: boolean;
  zones: string[];
  user: UserProfile | null;
  onClose: () => void;
  onReserved: (record: ReservationRecord) => void;
}

export function ReservationModal({ open, zones, user, onClose, onReserved }: ReservationModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [guests, setGuests] = useState(2);
  const [zone, setZone] = useState('Any');
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState('');

  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestEmail, setGuestEmail] = useState(user?.email || '');
  const [guestPhone, setGuestPhone] = useState(user?.phone || '');
  const [occasion, setOccasion] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<ReservationRecord | null>(null);

  useEffect(() => {
    if (!open) return;
    if (user) {
      if (!guestName) setGuestName(user.name);
      if (!guestEmail) setGuestEmail(user.email);
      if (!guestPhone) setGuestPhone(user.phone);
    }
  }, [open, user, guestName, guestEmail, guestPhone]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadingSlots(true);
    setError('');
    apiRequest<{ slots: AvailabilitySlot[] }>(
      `/api/availability?date=${encodeURIComponent(date)}&guests=${guests}&zone=${encodeURIComponent(zone)}`
    )
      .then((res) => {
        if (!active) return;
        setSlots(res.slots);
        setSelectedTime((prev) => {
          const match = res.slots.find((s) => s.time === prev && s.available);
          if (match) return prev;
          return res.slots.find((s) => s.available)?.time || '';
        });
      })
      .catch(() => {
        if (active) setError('Unable to fetch live table availability.');
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [open, date, guests, zone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTime) {
      setError('Please select an available seating time.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<{ reservation: ReservationRecord }>('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          guestName,
          guestEmail,
          guestPhone,
          date,
          time: selectedTime,
          guests,
          zone,
          occasion: occasion || undefined,
          specialRequests: specialRequests || undefined,
        }),
      });
      setConfirmed(res.reservation);
      onReserved(res.reservation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book table.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmed(null);
    setError('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[36px] bg-[var(--ql-elevated)] text-[var(--ql-ink)] border border-[var(--ql-border)] p-6 sm:p-8"
            style={{ boxShadow: 'var(--ql-card-shadow)' }}
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--ql-border-subtle)]">
              <div>
                <p className="text-xs text-[var(--ql-muted)]">48 Mercer Courtyard · West SoHo</p>
                <h2 className="font-display text-3xl sm:text-4xl font-medium mt-1">
                  {confirmed ? 'Table Reserved' : 'Reserve a Table'}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close reservation dialog"
                className="w-10 h-10 rounded-full flex items-center justify-center border border-[var(--ql-border)] hover:bg-[var(--ql-surface)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {confirmed ? (
              <div className="py-6 space-y-6">
                <div className="w-12 h-12 rounded-full flex items-center justify-center bg-[var(--ql-soft-wash)] text-[var(--ql-accent)] border border-[var(--ql-accent)]/30">
                  <Check className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-[var(--ql-muted)] font-mono-num">
                    Confirmation {confirmed.confirmationCode}
                  </p>
                  <p className="font-display text-2xl">
                    We look forward to welcoming {confirmed.guestName}.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[var(--ql-border-subtle)] text-xs">
                  <div>
                    <p className="text-[var(--ql-muted)]">Date</p>
                    <p className="font-medium mt-0.5 tabular-nums">{confirmed.date}</p>
                  </div>
                  <div>
                    <p className="text-[var(--ql-muted)]">Time</p>
                    <p className="font-medium mt-0.5 tabular-nums">{confirmed.time}</p>
                  </div>
                  <div>
                    <p className="text-[var(--ql-muted)]">Party</p>
                    <p className="font-medium mt-0.5 tabular-nums">{confirmed.guests} Guests</p>
                  </div>
                  <div>
                    <p className="text-[var(--ql-muted)]">Seating</p>
                    <p className="font-medium mt-0.5">{confirmed.zone} ({confirmed.tableLabel})</p>
                  </div>
                </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full h-11 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] text-xs font-semibold hover:bg-[var(--ql-accent-hover)] transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="pt-5 space-y-5">
                  {error && (
                    <div className="p-3 rounded-[20px] text-xs border border-rose-500/40 bg-rose-500/10 text-rose-500">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="res-date" className="flex items-center gap-1.5 text-xs font-medium text-[var(--ql-muted)] mb-1.5">
                        <Calendar className="w-3.5 h-3.5" /> Date
                      </label>
                      <input
                        id="res-date"
                        type="date"
                        min={today}
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)] tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="res-guests" className="flex items-center gap-1.5 text-xs font-medium text-[var(--ql-muted)] mb-1.5">
                        <Users className="w-3.5 h-3.5" /> Guests
                      </label>
                      <select
                        id="res-guests"
                        value={guests}
                        onChange={(e) => setGuests(Number(e.target.value))}
                        className="w-full px-4 py-2.5 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                      >
                        {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'Guest' : 'Guests'}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="res-zone" className="block text-xs font-medium text-[var(--ql-muted)] mb-1.5">
                        Dining Room
                      </label>
                      <select
                        id="res-zone"
                        value={zone}
                        onChange={(e) => setZone(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                      >
                        <option value="Any">Any Available Room</option>
                        {zones.map((z) => (
                          <option key={z} value={z}>{z}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[var(--ql-ink)]">Available Seatings</span>
                      {loadingSlots && <span className="text-[11px] text-[var(--ql-muted)]">Checking tables...</span>}
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                      {slots.map((slot) => {
                        const active = selectedTime === slot.time;
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => setSelectedTime(slot.time)}
                            className={`py-2 rounded-full text-xs font-mono-num border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                              active
                                ? 'border-[var(--ql-accent)] bg-[var(--ql-accent)] text-[var(--ql-accent-ink)]'
                                : 'border-[var(--ql-border)] text-[var(--ql-ink)] hover:bg-[var(--ql-surface)]'
                            }`}
                          >
                            {slot.time}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <input
                      required
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Guest full name"
                      className="w-full px-4 py-2.5 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                    />
                    <input
                      required
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="Email address"
                      className="w-full px-4 py-2.5 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                    />
                    <input
                      required
                      type="tel"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="Phone number"
                      className="w-full px-4 py-2.5 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                    />
                    <select
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-full text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                    >
                      <option value="">Occasion (optional)</option>
                      <option value="Anniversary">Anniversary</option>
                      <option value="Birthday">Birthday</option>
                      <option value="Business Dinner">Business Dinner</option>
                      <option value="Chef Tasting">Chef Tasting</option>
                      <option value="Celebration">Celebration</option>
                    </select>
                  </div>

                  <textarea
                    rows={2}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Dietary preferences, pre-ordered Peking duck, or courtyard seating notes..."
                    className="w-full px-4 py-3 rounded-[22px] text-xs bg-[var(--ql-bg)] border border-[var(--ql-border)] text-[var(--ql-ink)]"
                  />

                  <button
                    type="submit"
                    disabled={submitting || !selectedTime}
                    className="w-full h-11 rounded-full bg-[var(--ql-accent)] text-[var(--ql-accent-ink)] text-xs font-semibold tracking-wide hover:bg-[var(--ql-accent-hover)] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Confirming Table...' : 'Confirm Reservation'}
                  </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
