import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import {
  extractBearerToken,
  hashPassword,
  safeCompareStrings,
  signAuthToken,
  toPublicUser,
  verifyAuthToken,
  verifyPassword,
} from './server/auth.ts';
import type { TokenPayload } from './server/auth.ts';
import { getPublishedConfigCached, loadDb, mutateDb } from './server/store.ts';
import { registerEnterpriseAdminRoutes } from './server/adminRoutes.ts';
import { ROLE_PERMISSIONS } from './server/cmsDefaults.ts';
import type {
  CouponRecord,
  DishRecord,
  OrderItem,
  OrderRecord,
  OrderStatus,
  ReservationStatus,
} from './server/types.ts';

declare global {
  namespace Express {
    interface Request {
      authUser?: TokenPayload;
    }
  }
}

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'qinglan-uploads')
  : path.resolve(process.cwd(), 'uploads');
try {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
} catch (err) {
  console.error('Could not initialize uploads directory:', err);
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '5mb' }));

// Static safe serving for uploaded images
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d', dotfiles: 'ignore' }));

function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  if (token) {
    const payload = verifyAuthToken(token);
    if (payload) req.authUser = payload;
  }
  next();
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === payload.sub);
  if (payload.sub !== 'env-admin' && (!user || !user.active)) {
    res.status(401).json({ error: 'Account unavailable.' });
    return;
  }
  req.authUser = payload;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.authUser?.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  });
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function csvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function computeCouponDiscount(
  coupon: CouponRecord,
  subtotal: number
): { valid: boolean; discount: number; reason?: string } {
  if (!coupon.active) return { valid: false, discount: 0, reason: 'This code is no longer active.' };
  if (coupon.usedCount >= coupon.maxUses) return { valid: false, discount: 0, reason: 'Usage limit reached.' };
  if (new Date(coupon.expiresAt).getTime() < Date.now() - 86400000) {
    return { valid: false, discount: 0, reason: 'This code has expired.' };
  }
  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      discount: 0,
      reason: `Minimum order of $${coupon.minOrder.toFixed(0)} required for ${coupon.code}.`,
    };
  }
  const raw = coupon.discountType === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
  return { valid: true, discount: roundMoney(Math.min(raw, subtotal)) };
}

function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

// ============================================================
// PUBLIC ROUTES
// ============================================================

app.get('/api/bootstrap', (_req, res) => {
  const db = loadDb();
  const sortedCategories = [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder);
  res.json({
    settings: db.settings,
    categories: sortedCategories,
    dishes: db.dishes,
    reviews: db.reviews.filter((r) => r.approved !== false),
    tablesCount: db.tables.filter((t) => t.active).length,
    zones: Array.from(new Set(db.tables.filter((t) => t.active).map((t) => t.zone))),
    websiteConfig: getPublishedConfigCached(),
  });
});

app.get('/api/menu', (req, res) => {
  const db = loadDb();
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const dietary = typeof req.query.dietary === 'string' ? req.query.dietary.trim().toLowerCase() : '';
  const filter = typeof req.query.filter === 'string' ? req.query.filter.trim().toLowerCase() : '';

  let items = db.dishes;
  if (category && category !== 'all') {
    items = items.filter((d) => d.categoryId === category);
  }
  if (q) {
    items = items.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.chineseName.includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.ingredients.some((i) => i.toLowerCase().includes(q))
    );
  }
  if (dietary && dietary !== 'all') {
    items = items.filter((d) => d.dietary.some((tag) => tag.toLowerCase().includes(dietary)));
  }
  if (filter === 'popular') items = items.filter((d) => d.popular);
  if (filter === 'chef') items = items.filter((d) => d.chefSpecial);
  if (filter === 'seasonal') items = items.filter((d) => d.seasonal);

  res.json({ dishes: items });
});

const TIME_SLOTS = [
  '11:30',
  '12:00',
  '12:30',
  '13:00',
  '13:30',
  '17:30',
  '18:00',
  '18:30',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '21:00',
  '21:30',
];

app.get('/api/availability', (req, res) => {
  const db = loadDb();
  const date = typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
    ? req.query.date
    : new Date().toISOString().slice(0, 10);
  const guests = Math.min(12, Math.max(1, Number(req.query.guests) || 2));
  const preferredZone = typeof req.query.zone === 'string' ? req.query.zone : '';

  const eligibleTables = db.tables.filter(
    (t) => t.active && t.capacity >= guests && (!preferredZone || preferredZone === 'Any' || t.zone === preferredZone)
  );

  const slots = TIME_SLOTS.map((time) => {
    const reservedTableIds = new Set(
      db.reservations
        .filter((r) => r.date === date && r.time === time && r.status !== 'cancelled' && r.status !== 'no_show')
        .map((r) => r.tableId)
    );
    const openTables = eligibleTables.filter((t) => !reservedTableIds.has(t.id));
    return {
      time,
      available: openTables.length > 0,
      remainingTables: openTables.length,
      zones: Array.from(new Set(openTables.map((t) => t.zone))),
    };
  });

  res.json({ date, guests, slots });
});

app.post('/api/coupons/validate', (req, res) => {
  const parsed = z
    .object({
      code: z.string().trim().min(1).max(32),
      subtotal: z.number().finite().min(0),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid promo code and order subtotal.' });
    return;
  }
  const db = loadDb();
  const normalized = parsed.data.code.toUpperCase();
  const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized);
  if (!coupon) {
    res.status(404).json({ error: 'Promo code not found.' });
    return;
  }
  const check = computeCouponDiscount(coupon, parsed.data.subtotal);
  if (!check.valid) {
    res.status(400).json({ error: check.reason });
    return;
  }
  res.json({
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      value: coupon.value,
      discountAmount: check.discount,
    },
  });
});

const orderSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  customerEmail: z.string().trim().email(),
  customerPhone: z.string().trim().min(7).max(24),
  fulfillment: z.enum(['delivery', 'pickup']),
  address: z
    .object({
      street: z.string().trim().min(3).max(140),
      unit: z.string().trim().max(32).optional(),
      city: z.string().trim().min(2).max(60),
      postalCode: z.string().trim().min(3).max(20),
    })
    .optional(),
  items: z
    .array(
      z.object({
        dishId: z.string().min(1),
        quantity: z.number().int().min(1).max(25),
        selectedOptionIds: z.array(z.string()).default([]),
        notes: z.string().trim().max(240).optional(),
      })
    )
    .min(1)
    .max(40),
  couponCode: z.string().trim().max(32).optional(),
  paymentMethod: z.enum(['card', 'apple_pay', 'cod']),
  specialInstructions: z.string().trim().max(400).optional(),
});

app.post('/api/orders', optionalAuth, (req, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required order details.', details: parsed.error.flatten() });
    return;
  }
  const input = parsed.data;
  if (input.fulfillment === 'delivery' && !input.address) {
    res.status(400).json({ error: 'Delivery address is required.' });
    return;
  }

  try {
    const order = mutateDb((db) => {
      if (!db.settings.acceptingOrders) {
        throw Object.assign(new Error('Online ordering is temporarily paused.'), { status: 409 });
      }
      const lineItems: OrderItem[] = [];
      for (const reqItem of input.items) {
        const dish = db.dishes.find((d) => d.id === reqItem.dishId);
        if (!dish || !dish.available) {
          throw Object.assign(new Error('One of your selected dishes is currently unavailable.'), { status: 400 });
        }
        let extra = 0;
        const selectedOptions: OrderItem['selectedOptions'] = [];
        for (const optId of reqItem.selectedOptionIds) {
          for (const group of dish.customizations) {
            const match = group.options.find((o) => o.id === optId);
            if (match) {
              extra += match.priceDelta;
              selectedOptions.push({ groupName: group.name, label: match.label, priceDelta: match.priceDelta });
            }
          }
        }
        const unitPrice = roundMoney(dish.price + extra);
        lineItems.push({
          dishId: dish.id,
          name: dish.name,
          unitPrice,
          quantity: reqItem.quantity,
          selectedOptions,
          notes: reqItem.notes,
          lineTotal: roundMoney(unitPrice * reqItem.quantity),
        });
      }

      const subtotal = roundMoney(lineItems.reduce((sum, item) => sum + item.lineTotal, 0));
      let discount = 0;
      let appliedCouponCode: string | undefined;

      if (input.couponCode) {
        const normalized = input.couponCode.toUpperCase();
        const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized);
        if (coupon) {
          const check = computeCouponDiscount(coupon, subtotal);
          if (check.valid) {
            discount = check.discount;
            appliedCouponCode = coupon.code;
            coupon.usedCount += 1;
          } else {
            throw Object.assign(new Error(check.reason || 'Invalid coupon.'), { status: 400 });
          }
        } else {
          throw Object.assign(new Error('Promo code not found.'), { status: 400 });
        }
      }

      const taxable = Math.max(0, subtotal - discount);
      const deliveryFee =
        input.fulfillment === 'delivery' && subtotal < db.settings.freeDeliveryThreshold
          ? db.settings.deliveryFee
          : 0;
      const tax = roundMoney(taxable * db.settings.taxRate);
      const total = roundMoney(taxable + deliveryFee + tax);
      const now = new Date().toISOString();
      const orderNumber = `QL-${4801 + db.orders.length + Math.floor(Math.random() * 9)}`;

      const created: OrderRecord = {
        id: `ord-${crypto.randomUUID().slice(0, 8)}`,
        orderNumber,
        userId: req.authUser?.sub,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        fulfillment: input.fulfillment,
        address: input.fulfillment === 'delivery' ? input.address : undefined,
        items: lineItems,
        subtotal,
        discount,
        couponCode: appliedCouponCode,
        deliveryFee,
        tax,
        total,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentMethod === 'cod' ? 'pending_cod' : 'paid',
        paymentRef: `PAY-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        status: 'confirmed',
        specialInstructions: input.specialInstructions,
        createdAt: now,
        updatedAt: now,
      };
      db.orders.unshift(created);
      return created;
    });

    res.status(201).json({ order });
  } catch (err) {
    const status = (err as { status?: number }).status || 500;
    const message = err instanceof Error ? err.message : 'Unable to place order.';
    res.status(status).json({ error: message });
  }
});

const reservationSchema = z.object({
  guestName: z.string().trim().min(2).max(80),
  guestEmail: z.string().trim().email(),
  guestPhone: z.string().trim().min(7).max(24),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  guests: z.number().int().min(1).max(10),
  zone: z.string().optional(),
  occasion: z.string().trim().max(60).optional(),
  specialRequests: z.string().trim().max(400).optional(),
});

app.post('/api/reservations', optionalAuth, (req, res) => {
  const parsed = reservationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all reservation fields.' });
    return;
  }
  const input = parsed.data;
  try {
    const reservation = mutateDb((db) => {
      if (!db.settings.acceptingReservations) {
        throw Object.assign(new Error('Reservations are temporarily closed.'), { status: 409 });
      }
      const bookedIds = new Set(
        db.reservations
          .filter((r) => r.date === input.date && r.time === input.time && r.status !== 'cancelled' && r.status !== 'no_show')
          .map((r) => r.tableId)
      );
      const candidates = db.tables
        .filter((t) => t.active && t.capacity >= input.guests && !bookedIds.has(t.id))
        .filter((t) => !input.zone || input.zone === 'Any' || t.zone === input.zone)
        .sort((a, b) => a.capacity - b.capacity);

      const fallbackCandidates = db.tables
        .filter((t) => t.active && t.capacity >= input.guests && !bookedIds.has(t.id))
        .sort((a, b) => a.capacity - b.capacity);

      const chosen = candidates[0] || fallbackCandidates[0];
      if (!chosen) {
        throw Object.assign(new Error('No tables available for that time and party size. Please select another slot.'), { status: 409 });
      }

      const record = {
        id: `res-${crypto.randomUUID().slice(0, 8)}`,
        confirmationCode: `QLT-${Math.floor(1000 + Math.random() * 8999)}`,
        userId: req.authUser?.sub,
        guestName: input.guestName,
        guestEmail: input.guestEmail,
        guestPhone: input.guestPhone,
        date: input.date,
        time: input.time,
        guests: input.guests,
        tableId: chosen.id,
        tableLabel: chosen.label,
        zone: chosen.zone,
        occasion: input.occasion || undefined,
        specialRequests: input.specialRequests || undefined,
        status: 'confirmed' as ReservationStatus,
        createdAt: new Date().toISOString(),
      };
      db.reservations.unshift(record);
      return record;
    });
    res.status(201).json({ reservation });
  } catch (err) {
    const status = (err as { status?: number }).status || 500;
    const message = err instanceof Error ? err.message : 'Could not complete reservation.';
    res.status(status).json({ error: message });
  }
});

app.post('/api/contact', (req, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().email(),
      subject: z.string().trim().min(2).max(120),
      message: z.string().trim().min(10).max(1500),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all fields (message must be at least 10 characters).' });
    return;
  }
  const inquiry = mutateDb((db) => {
    const rec = {
      id: `inq-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      status: 'new' as const,
      createdAt: new Date().toISOString(),
    };
    db.inquiries.unshift(rec);
    return rec;
  });
  res.status(201).json({ inquiry });
});

// ============================================================
// AUTHENTICATION & FIRST-RUN ADMIN CLAIM
// ============================================================

app.get('/api/admin/bootstrap-status', (_req, res) => {
  const db = loadDb();
  const hasAdminInDb = db.users.some((u) => u.role === 'admin');
  const envConfigured = isEnvAdminConfigured();
  res.json({
    envConfigured,
    needsSetup: !envConfigured && !hasAdminInDb && !db.adminClaimed,
    defaultAdminEmail: process.env.ADMIN_EMAIL || '',
  });
});

app.post('/api/admin/bootstrap-claim', (req, res) => {
  if (isEnvAdminConfigured()) {
    res.status(403).json({ error: 'Admin access is managed by server environment configuration.' });
    return;
  }
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().email(),
      password: z.string().min(8).max(128),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid name, email, and password (minimum 8 characters).' });
    return;
  }

  try {
    const result = mutateDb((db) => {
      if (db.adminClaimed || db.users.some((u) => u.role === 'admin')) {
        throw Object.assign(new Error('Administrator account has already been claimed.'), { status: 409 });
      }
      const emailLower = parsed.data.email.toLowerCase();
      const existing = db.users.find((u) => u.email.toLowerCase() === emailLower);
      if (existing) {
        existing.role = 'admin';
        existing.passwordHash = hashPassword(parsed.data.password);
        existing.name = parsed.data.name;
        db.adminClaimed = true;
        return existing;
      }
      const admin = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        email: emailLower,
        name: parsed.data.name,
        phone: '',
        role: 'admin' as const,
        adminRole: 'super_admin' as const,
        passwordHash: hashPassword(parsed.data.password),
        addresses: [],
        favoriteDishIds: [],
        active: true,
        createdAt: new Date().toISOString(),
      };
      db.users.push(admin);
      db.adminClaimed = true;
      return admin;
    });
    const token = signAuthToken({ id: result.id, email: result.email, role: result.role, adminRole: result.adminRole || 'super_admin' });
    res.status(201).json({ token, user: toPublicUser(result) });
  } catch (err) {
    const status = (err as { status?: number }).status || 500;
    const message = err instanceof Error ? err.message : 'Unable to initialize administrator.';
    res.status(status).json({ error: message });
  }
});

app.post('/api/auth/register', (req, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().email(),
      phone: z.string().trim().max(24).default(''),
      password: z.string().min(8).max(128),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a name, valid email, and password (8+ characters).' });
    return;
  }
  const emailLower = parsed.data.email.toLowerCase();
  const db = loadDb();
  if (db.users.some((u) => u.email.toLowerCase() === emailLower)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const user = mutateDb((state) => {
    const created = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      email: emailLower,
      name: parsed.data.name,
      phone: parsed.data.phone,
      role: 'customer' as const,
      passwordHash: hashPassword(parsed.data.password),
      addresses: [],
      favoriteDishIds: [],
      active: true,
      createdAt: new Date().toISOString(),
    };
    state.users.push(created);
    return created;
  });
  const token = signAuthToken({ id: user.id, email: user.email, role: user.role });
  res.status(201).json({ token, user: toPublicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const parsed = z
    .object({
      email: z.string().trim().email(),
      password: z.string().min(1).max(128),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter your email and password.' });
    return;
  }
  const emailLower = parsed.data.email.toLowerCase();
  const envAdminPass = process.env.ADMIN_PASSWORD?.trim();
  const envAdminEmail = (process.env.ADMIN_EMAIL?.trim() || 'admin@qinglan-dining.com').toLowerCase();

  if (envAdminPass && emailLower === envAdminEmail && safeCompareStrings(parsed.data.password, envAdminPass)) {
    const token = signAuthToken({ id: 'env-admin', email: envAdminEmail, role: 'admin', adminRole: 'super_admin' });
    res.json({
      token,
      user: {
        id: 'env-admin',
        email: envAdminEmail,
        name: 'Qinglan Director',
        phone: '',
        role: 'admin',
        adminRole: 'super_admin',
        permissions: ROLE_PERMISSIONS.super_admin,
        addresses: [],
        favoriteDishIds: [],
        active: true,
        createdAt: new Date().toISOString(),
      },
    });
    return;
  }

  const db = loadDb();
  const user = db.users.find((u) => u.email.toLowerCase() === emailLower);
  if (!user || !user.active || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signAuthToken({ id: user.id, email: user.email, role: user.role, adminRole: user.adminRole });
  res.json({ token, user: toPublicUser(user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  if (req.authUser?.sub === 'env-admin') {
    res.json({
      user: {
        id: 'env-admin',
        email: req.authUser.email,
        name: 'Qinglan Director',
        phone: '',
        role: 'admin',
        adminRole: 'super_admin',
        permissions: ROLE_PERMISSIONS.super_admin,
        addresses: [],
        favoriteDishIds: [],
        active: true,
        createdAt: new Date().toISOString(),
      },
    });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.authUser?.sub);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ user: toPublicUser(user) });
});

// ============================================================
// CUSTOMER ACCOUNT ROUTES
// ============================================================

app.patch('/api/account/profile', requireAuth, (req, res) => {
  if (req.authUser?.sub === 'env-admin') {
    res.status(400).json({ error: 'Environment admin profile cannot be modified here.' });
    return;
  }
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      phone: z.string().trim().max(24).optional(),
      favoriteDishIds: z.array(z.string()).max(100).optional(),
      addresses: z
        .array(
          z.object({
            id: z.string().min(1),
            label: z.string().trim().min(1).max(40),
            street: z.string().trim().min(3).max(140),
            unit: z.string().trim().max(32).optional(),
            city: z.string().trim().min(2).max(60),
            postalCode: z.string().trim().min(3).max(20),
            isDefault: z.boolean().optional(),
          })
        )
        .max(10)
        .optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile update.' });
    return;
  }
  const updated = mutateDb((db) => {
    const user = db.users.find((u) => u.id === req.authUser?.sub);
    if (!user) return null;
    if (parsed.data.name !== undefined) user.name = parsed.data.name;
    if (parsed.data.phone !== undefined) user.phone = parsed.data.phone;
    if (parsed.data.favoriteDishIds !== undefined) user.favoriteDishIds = parsed.data.favoriteDishIds;
    if (parsed.data.addresses !== undefined) user.addresses = parsed.data.addresses;
    return user;
  });
  if (!updated) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  res.json({ user: toPublicUser(updated) });
});

app.get('/api/account/orders', requireAuth, (req, res) => {
  const db = loadDb();
  const orders = db.orders.filter(
    (o) =>
      o.userId === req.authUser?.sub ||
      o.customerEmail.toLowerCase() === req.authUser?.email.toLowerCase()
  );
  res.json({ orders });
});

app.get('/api/account/reservations', requireAuth, (req, res) => {
  const db = loadDb();
  const reservations = db.reservations.filter(
    (r) =>
      r.userId === req.authUser?.sub ||
      r.guestEmail.toLowerCase() === req.authUser?.email.toLowerCase()
  );
  res.json({ reservations });
});

// ============================================================
// ADMIN ROUTES (requireAdmin)
// ============================================================

app.get('/api/admin/analytics', requireAdmin, (req, res) => {
  const db = loadDb();
  const days = Math.min(90, Math.max(7, Number(req.query.days) || 7));
  const cutoff = Date.now() - days * 86400000;

  const validOrders = db.orders.filter((o) => o.status !== 'cancelled');
  const rangeOrders = validOrders.filter((o) => new Date(o.createdAt).getTime() >= cutoff);

  const revenue = roundMoney(validOrders.reduce((s, o) => s + o.total, 0));
  const rangeRevenue = roundMoney(rangeOrders.reduce((s, o) => s + o.total, 0));
  const totalOrders = db.orders.length;
  const pendingOrders = db.orders.filter((o) => ['pending', 'confirmed', 'preparing'].includes(o.status)).length;
  const completedOrders = db.orders.filter((o) => o.status === 'completed').length;
  const avgOrderValue = validOrders.length > 0 ? roundMoney(revenue / validOrders.length) : 0;
  const activeReservations = db.reservations.filter((r) => r.status === 'confirmed' || r.status === 'seated').length;

  const uniqueCustomers = new Set([
    ...db.users.filter((u) => u.role === 'customer').map((u) => u.email.toLowerCase()),
    ...db.orders.map((o) => o.customerEmail.toLowerCase()),
  ]);

  // Daily revenue series
  const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, {
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      revenue: 0,
      orders: 0,
    });
  }
  for (const order of validOrders) {
    const key = order.createdAt.slice(0, 10);
    const bucket = dailyMap.get(key);
    if (bucket) {
      bucket.revenue = roundMoney(bucket.revenue + order.total);
      bucket.orders += 1;
    }
  }

  // Best-selling dishes & category breakdown
  const dishSales = new Map<string, { dishId: string; name: string; quantity: number; revenue: number }>();
  const categorySales = new Map<string, { name: string; revenue: number; orders: number }>();

  for (const order of validOrders) {
    for (const item of order.items) {
      const existingDish = dishSales.get(item.dishId) || {
        dishId: item.dishId,
        name: item.name,
        quantity: 0,
        revenue: 0,
      };
      existingDish.quantity += item.quantity;
      existingDish.revenue = roundMoney(existingDish.revenue + item.lineTotal);
      dishSales.set(item.dishId, existingDish);

      const dishRec = db.dishes.find((d) => d.id === item.dishId);
      const catRec = db.categories.find((c) => c.id === dishRec?.categoryId);
      const catName = catRec?.name || 'Other';
      const existingCat = categorySales.get(catName) || { name: catName, revenue: 0, orders: 0 };
      existingCat.revenue = roundMoney(existingCat.revenue + item.lineTotal);
      existingCat.orders += item.quantity;
      categorySales.set(catName, existingCat);
    }
  }

  res.json({
    kpis: {
      revenue,
      rangeRevenue,
      totalOrders,
      pendingOrders,
      completedOrders,
      activeCustomers: uniqueCustomers.size,
      reservations: activeReservations,
      totalReservations: db.reservations.length,
      avgOrderValue,
      newInquiries: db.inquiries.filter((i) => i.status === 'new').length,
    },
    revenueSeries: Array.from(dailyMap.values()),
    topDishes: Array.from(dishSales.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
    categoryPerformance: Array.from(categorySales.values()).sort((a, b) => b.revenue - a.revenue),
    recentOrders: db.orders.slice(0, 8),
    upcomingReservations: db.reservations.slice(0, 6),
  });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  res.json({ orders: loadDb().orders });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const parsed = z
    .object({
      status: z.enum(['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled']).optional(),
      paymentStatus: z.enum(['paid', 'pending_cod', 'refunded']).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status update.' });
    return;
  }
  const updated = mutateDb((db) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) return null;
    if (parsed.data.status) order.status = parsed.data.status as OrderStatus;
    if (parsed.data.paymentStatus) order.paymentStatus = parsed.data.paymentStatus;
    order.updatedAt = new Date().toISOString();
    return order;
  });
  if (!updated) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order: updated });
});

const dishInputSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(2).max(100),
  chineseName: z.string().trim().max(30).default(''),
  description: z.string().trim().min(5).max(800),
  price: z.number().finite().positive().max(2000),
  compareAtPrice: z.number().finite().positive().max(2500).optional(),
  costPrice: z.number().finite().min(0).max(2000).optional(),
  image: z.string().trim().max(400).optional(),
  ingredients: z.array(z.string().trim().min(1)).default([]),
  dietary: z.array(z.string().trim().min(1)).default([]),
  spiceLevel: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).default(0),
  available: z.boolean().default(true),
  popular: z.boolean().default(false),
  chefSpecial: z.boolean().default(false),
  seasonal: z.boolean().default(false),
  featured: z.boolean().default(false),
  prepMinutes: z.number().int().min(1).max(180).default(15),
  visualTone: z.enum(['jade', 'copper', 'obsidian', 'sandstone', 'plum']).default('jade'),
});

function isSafeImagePath(url?: string): boolean {
  if (!url) return true;
  if (url.startsWith('/uploads/') || url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

app.post('/api/admin/dishes', requireAdmin, (req, res) => {
  const parsed = dishInputSchema.safeParse(req.body);
  if (!parsed.success || !isSafeImagePath(parsed.data.image)) {
    res.status(400).json({ error: 'Invalid dish payload or image URL.' });
    return;
  }
  const dish = mutateDb((db) => {
    const created: DishRecord = {
      id: `dish-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      customizations: [],
      createdAt: new Date().toISOString(),
    };
    db.dishes.unshift(created);
    return created;
  });
  res.status(201).json({ dish });
});

app.patch('/api/admin/dishes/:id', requireAdmin, (req, res) => {
  const parsed = dishInputSchema.partial().safeParse(req.body);
  if (!parsed.success || !isSafeImagePath(parsed.data.image)) {
    res.status(400).json({ error: 'Invalid dish update payload.' });
    return;
  }
  const updated = mutateDb((db) => {
    const dish = db.dishes.find((d) => d.id === req.params.id);
    if (!dish) return null;
    Object.assign(dish, parsed.data);
    return dish;
  });
  if (!updated) {
    res.status(404).json({ error: 'Dish not found.' });
    return;
  }
  res.json({ dish: updated });
});

app.delete('/api/admin/dishes/:id', requireAdmin, (req, res) => {
  const removed = mutateDb((db) => {
    const idx = db.dishes.findIndex((d) => d.id === req.params.id);
    if (idx === -1) return false;
    db.dishes.splice(idx, 1);
    return true;
  });
  if (!removed) {
    res.status(404).json({ error: 'Dish not found.' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(60),
      chineseName: z.string().trim().max(20).default(''),
      description: z.string().trim().max(240).default(''),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid category data.' });
    return;
  }
  const category = mutateDb((db) => {
    const created = {
      id: `cat-${crypto.randomUUID().slice(0, 6)}`,
      slug: parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: parsed.data.name,
      chineseName: parsed.data.chineseName,
      description: parsed.data.description,
      sortOrder: db.categories.length + 1,
    };
    db.categories.push(created);
    return created;
  });
  res.status(201).json({ category });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const result = mutateDb((db) => {
    if (db.dishes.some((d) => d.categoryId === req.params.id)) {
      return { error: 'Reassign or delete dishes in this category first.' };
    }
    const idx = db.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) return { notFound: true };
    db.categories.splice(idx, 1);
    return { ok: true };
  });
  if (result.error) {
    res.status(409).json({ error: result.error });
    return;
  }
  if (result.notFound) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const db = loadDb();
  const byEmail = new Map<
    string,
    {
      id: string;
      name: string;
      email: string;
      phone: string;
      registered: boolean;
      active: boolean;
      ordersCount: number;
      totalSpent: number;
      reservationsCount: number;
      lastActivity: string;
    }
  >();

  for (const user of db.users.filter((u) => u.role === 'customer')) {
    byEmail.set(user.email.toLowerCase(), {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      registered: true,
      active: user.active,
      ordersCount: 0,
      totalSpent: 0,
      reservationsCount: 0,
      lastActivity: user.createdAt,
    });
  }

  for (const order of db.orders) {
    const key = order.customerEmail.toLowerCase();
    const rec = byEmail.get(key) || {
      id: `guest-${key}`,
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone,
      registered: false,
      active: true,
      ordersCount: 0,
      totalSpent: 0,
      reservationsCount: 0,
      lastActivity: order.createdAt,
    };
    rec.ordersCount += 1;
    if (order.status !== 'cancelled') rec.totalSpent = roundMoney(rec.totalSpent + order.total);
    if (order.createdAt > rec.lastActivity) rec.lastActivity = order.createdAt;
    byEmail.set(key, rec);
  }

  for (const resv of db.reservations) {
    const key = resv.guestEmail.toLowerCase();
    const rec = byEmail.get(key);
    if (rec) {
      rec.reservationsCount += 1;
      if (resv.createdAt > rec.lastActivity) rec.lastActivity = resv.createdAt;
    }
  }

  res.json({
    customers: Array.from(byEmail.values()).sort((a, b) => b.totalSpent - a.totalSpent),
  });
});

app.patch('/api/admin/customers/:id', requireAdmin, (req, res) => {
  const parsed = z.object({ active: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update.' });
    return;
  }
  const updated = mutateDb((db) => {
    const user = db.users.find((u) => u.id === req.params.id && u.role === 'customer');
    if (!user) return null;
    user.active = parsed.data.active;
    return toPublicUser(user);
  });
  if (!updated) {
    res.status(404).json({ error: 'Registered customer not found.' });
    return;
  }
  res.json({ customer: updated });
});

app.get('/api/admin/reservations', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ reservations: db.reservations, tables: db.tables });
});

app.patch('/api/admin/reservations/:id', requireAdmin, (req, res) => {
  const parsed = z
    .object({
      status: z.enum(['confirmed', 'seated', 'completed', 'cancelled', 'no_show']).optional(),
      tableId: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reservation update.' });
    return;
  }
  const updated = mutateDb((db) => {
    const resv = db.reservations.find((r) => r.id === req.params.id);
    if (!resv) return null;
    if (parsed.data.status) resv.status = parsed.data.status;
    if (parsed.data.tableId) {
      const tbl = db.tables.find((t) => t.id === parsed.data.tableId);
      if (tbl) {
        resv.tableId = tbl.id;
        resv.tableLabel = tbl.label;
        resv.zone = tbl.zone;
      }
    }
    return resv;
  });
  if (!updated) {
    res.status(404).json({ error: 'Reservation not found.' });
    return;
  }
  res.json({ reservation: updated });
});

app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
  res.json({ coupons: loadDb().coupons });
});

const couponSchema = z.object({
  code: z.string().trim().min(3).max(24).transform((s) => s.toUpperCase()),
  description: z.string().trim().min(3).max(160),
  discountType: z.enum(['percent', 'fixed']),
  value: z.number().finite().positive().max(500),
  minOrder: z.number().finite().min(0).max(2000),
  maxUses: z.number().int().min(1).max(100000),
  active: z.boolean().default(true),
  expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

app.post('/api/admin/coupons', requireAdmin, (req, res) => {
  const parsed = couponSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coupon details.' });
    return;
  }
  try {
    const coupon = mutateDb((db) => {
      if (db.coupons.some((c) => c.code === parsed.data.code)) {
        throw Object.assign(new Error('Coupon code already exists.'), { status: 409 });
      }
      const created: CouponRecord = {
        id: `cpn-${crypto.randomUUID().slice(0, 6)}`,
        ...parsed.data,
        usedCount: 0,
      };
      db.coupons.unshift(created);
      return created;
    });
    res.status(201).json({ coupon });
  } catch (err) {
    const status = (err as { status?: number }).status || 500;
    res.status(status).json({ error: err instanceof Error ? err.message : 'Unable to create coupon.' });
  }
});

app.patch('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const parsed = couponSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coupon update.' });
    return;
  }
  const updated = mutateDb((db) => {
    const coupon = db.coupons.find((c) => c.id === req.params.id);
    if (!coupon) return null;
    Object.assign(coupon, parsed.data);
    return coupon;
  });
  if (!updated) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  res.json({ coupon: updated });
});

app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const ok = mutateDb((db) => {
    const idx = db.coupons.findIndex((c) => c.id === req.params.id);
    if (idx === -1) return false;
    db.coupons.splice(idx, 1);
    return true;
  });
  if (!ok) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
  res.json({ inquiries: loadDb().inquiries });
});

app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
  const parsed = z.object({ status: z.enum(['new', 'replied', 'archived']) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid inquiry status.' });
    return;
  }
  const updated = mutateDb((db) => {
    const inq = db.inquiries.find((i) => i.id === req.params.id);
    if (!inq) return null;
    inq.status = parsed.data.status;
    return inq;
  });
  if (!updated) {
    res.status(404).json({ error: 'Inquiry not found.' });
    return;
  }
  res.json({ inquiry: updated });
});

app.patch('/api/admin/settings', requireAdmin, (req, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(60).optional(),
      chineseMark: z.string().trim().max(12).optional(),
      tagline: z.string().trim().max(120).optional(),
      address: z.string().trim().max(160).optional(),
      city: z.string().trim().max(80).optional(),
      phone: z.string().trim().max(32).optional(),
      email: z.string().trim().email().optional(),
      currency: z.string().trim().max(8).optional(),
      currencySymbol: z.string().trim().max(4).optional(),
      taxRate: z.number().finite().min(0).max(0.3).optional(),
      deliveryFee: z.number().finite().min(0).max(100).optional(),
      freeDeliveryThreshold: z.number().finite().min(0).max(1000).optional(),
      acceptingOrders: z.boolean().optional(),
      acceptingReservations: z.boolean().optional(),
      heroHeadline: z.string().trim().max(100).optional(),
      heroSubheadline: z.string().trim().max(260).optional(),
      promoBanner: z
        .object({
          enabled: z.boolean(),
          text: z.string().trim().max(180),
          couponCode: z.string().trim().max(24),
        })
        .optional(),
      hours: z
        .array(
          z.object({
            dayLabel: z.string().trim().max(40),
            lunch: z.string().trim().max(60),
            dinner: z.string().trim().max(60),
          })
        )
        .optional(),
      notifications: z
        .object({
          newOrders: z.boolean(),
          lowStock: z.boolean(),
          reservations: z.boolean(),
          reviews: z.boolean(),
          refunds: z.boolean(),
        })
        .optional(),
      paymentMethods: z
        .object({
          card: z.boolean(),
          applePay: z.boolean(),
          cod: z.boolean(),
        })
        .optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings update.' });
    return;
  }
  const settings = mutateDb((db) => {
    db.settings = { ...db.settings, ...parsed.data };
    return db.settings;
  });
  res.json({ settings });
});

app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
  const parsed = z.object({ dataUrl: z.string().min(32).max(4_500_000) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid base64 image (max ~3MB).' });
    return;
  }
  const match = parsed.data.dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'Only PNG, JPEG, and WebP images are supported.' });
    return;
  }
  const ext = match[1] === 'jpg' ? 'jpeg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 3 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be 3MB or smaller.' });
    return;
  }
  const filename = `dish-${crypto.randomUUID()}.${ext}`;
  const target = path.resolve(UPLOADS_DIR, filename);
  if (!target.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path.' });
    return;
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  fs.writeFileSync(target, buffer);
  res.status(201).json({ url: `/uploads/${filename}` });
});

app.get('/api/admin/export/:type', requireAdmin, (req, res) => {
  const db = loadDb();
  const type = req.params.type;
  let rows: string[] = [];

  if (type === 'orders') {
    rows = [
      ['Order Number', 'Date', 'Customer', 'Email', 'Fulfillment', 'Status', 'Payment', 'Subtotal', 'Discount', 'Tax', 'Total'].map(csvCell).join(','),
      ...db.orders.map((o) =>
        [o.orderNumber, o.createdAt, o.customerName, o.customerEmail, o.fulfillment, o.status, o.paymentStatus, o.subtotal, o.discount, o.tax, o.total].map(csvCell).join(',')
      ),
    ];
  } else if (type === 'reservations') {
    rows = [
      ['Code', 'Date', 'Time', 'Guests', 'Table', 'Zone', 'Guest', 'Email', 'Status', 'Occasion'].map(csvCell).join(','),
      ...db.reservations.map((r) =>
        [r.confirmationCode, r.date, r.time, r.guests, r.tableLabel, r.zone, r.guestName, r.guestEmail, r.status, r.occasion || ''].map(csvCell).join(',')
      ),
    ];
  } else if (type === 'menu') {
    rows = [
      ['ID', 'Name', 'Chinese Name', 'Category', 'Price', 'Available', 'Chef Special', 'Popular', 'Seasonal'].map(csvCell).join(','),
      ...db.dishes.map((d) =>
        [d.id, d.name, d.chineseName, d.categoryId, d.price, d.available, d.chefSpecial, d.popular, d.seasonal].map(csvCell).join(',')
      ),
    ];
  } else if (type === 'customers') {
    const emails = Array.from(new Set([...db.users.filter((u) => u.role === 'customer').map((u) => u.email), ...db.orders.map((o) => o.customerEmail)]));
    rows = [
      ['Email', 'Orders', 'Total Spent'].map(csvCell).join(','),
      ...emails.map((email) => {
        const custOrders = db.orders.filter((o) => o.customerEmail.toLowerCase() === email.toLowerCase() && o.status !== 'cancelled');
        const total = roundMoney(custOrders.reduce((s, o) => s + o.total, 0));
        return [email, custOrders.length, total].map(csvCell).join(',');
      }),
    ];
  } else {
    res.status(400).json({ error: 'Unknown export type.' });
    return;
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="qinglan-${type}.csv"`);
  res.send(rows.join('\n'));
});

registerEnterpriseAdminRoutes(app, requireAuth, UPLOADS_DIR);

// ============================================================
// VITE MIDDLEWARE (DEV) OR STATIC DIST (PROD)
// ============================================================

async function start(): Promise<void> {
  loadDb();
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QINGLAN server listening on http://localhost:${PORT}`);
  });
}

const isMainModule =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  (process.argv[1].endsWith('server.ts') || process.argv[1].endsWith('server.js'));

if (!IS_VERCEL && isMainModule) {
  start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export { app, start };
export default app;
