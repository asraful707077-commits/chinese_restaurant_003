import type { Express, Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { hashPassword, hasPermission, toPublicUser } from './auth.ts';
import {
  ALL_PERMISSIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  createDefaultDashboardLayout,
  createDefaultWebsiteConfig,
} from './cmsDefaults.ts';
import { invalidatePublishedConfigCache, loadDb, mutateDb } from './store.ts';
import type {
  AdminRole,
  DatabaseSchema,
  PermissionKey,
  ThemePeriod,
} from './types.ts';

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function logAudit(
  db: DatabaseSchema,
  req: Request,
  action: string,
  entity: string,
  detail: string
): void {
  db.auditLogs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actorEmail: req.authUser?.email || 'system',
    actorRole: req.authUser?.adminRole || req.authUser?.role || 'system',
    action,
    entity,
    detail,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 250) db.auditLogs.length = 250;
}

function pushNotification(
  db: DatabaseSchema,
  type: 'order' | 'reservation' | 'inventory' | 'review' | 'refund' | 'system',
  title: string,
  message: string
): void {
  db.notifications.unshift({
    id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
    type,
    title,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 100) db.notifications.length = 100;
}

function enforceAutoAvailability(db: DatabaseSchema): number {
  let pausedCount = 0;
  for (const dish of db.dishes) {
    if (!dish.ingredientLinks || dish.ingredientLinks.length === 0) continue;
    const outOfStock = dish.ingredientLinks.some((link) => {
      const ing = db.ingredients.find((i) => i.id === link.ingredientId);
      return ing && ing.autoPauseDishes && ing.stockQty <= 0;
    });
    if (outOfStock && dish.available) {
      dish.available = false;
      pausedCount += 1;
      pushNotification(
        db,
        'inventory',
        `Auto-Paused: ${dish.name}`,
        'Required ingredient reached zero stock. Restock to re-enable.'
      );
    }
  }
  return pausedCount;
}

function isSafeUrl(url?: string): boolean {
  if (!url) return true;
  if (url.startsWith('#') || url.startsWith('/uploads/') || url.startsWith('/src/assets/')) return true;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function registerEnterpriseAdminRoutes(
  app: Express,
  requireAuth: (req: Request, res: Response, next: NextFunction) => void,
  uploadsDir: string
): void {
  const requirePerm = (perm: PermissionKey) => {
    return (req: Request, res: Response, next: NextFunction): void => {
      requireAuth(req, res, () => {
        if (!hasPermission(req.authUser, perm)) {
          res.status(403).json({
            error: `Access denied. Requires "${perm}" permission.`,
          });
          return;
        }
        next();
      });
    };
  };

  // ==========================================================
  // PUBLIC DYNAMIC CMS & NEWSLETTER / TRACKING
  // ==========================================================
  app.get('/api/site-config', (_req, res) => {
    const db = loadDb();
    res.json({
      websiteConfig: db.websiteConfig.published,
      lastPublishedAt: db.websiteConfig.lastPublishedAt,
    });
  });

  app.post('/api/newsletter', (req, res) => {
    const parsed = z
      .object({
        email: z.string().trim().email(),
        name: z.string().trim().max(80).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const emailLower = parsed.data.email.toLowerCase();
    mutateDb((db) => {
      const existing = db.subscribers.find((s) => s.email.toLowerCase() === emailLower);
      if (existing) {
        existing.active = true;
        if (parsed.data.name) existing.name = parsed.data.name;
      } else {
        db.subscribers.unshift({
          id: `sub-${crypto.randomUUID().slice(0, 8)}`,
          email: emailLower,
          name: parsed.data.name,
          subscribedAt: new Date().toISOString(),
          active: true,
        });
      }
    });
    res.status(201).json({ ok: true });
  });

  app.post('/api/track/campaign/:id', (req, res) => {
    const action = req.body?.action === 'impression' ? 'impression' : 'click';
    mutateDb((db) => {
      const cmp = db.campaigns.find((c) => c.id === req.params.id);
      if (!cmp) return;
      if (action === 'impression') cmp.impressions += 1;
      else cmp.clicks += 1;
    });
    res.json({ ok: true });
  });

  // ==========================================================
  // ADVANCED BUSINESS INTELLIGENCE ANALYTICS
  // ==========================================================
  app.get('/api/admin/bi', requirePerm('analytics'), (req, res) => {
    const db = loadDb();
    const rangeParam = typeof req.query.range === 'string' ? req.query.range : '30d';
    const customStart = typeof req.query.start === 'string' ? req.query.start : '';
    const customEnd = typeof req.query.end === 'string' ? req.query.end : '';

    const now = new Date();
    let startMs = now.getTime() - 30 * 86400000;
    let endMs = now.getTime() + 86400000;

    if (rangeParam === 'today') {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      startMs = d.getTime();
    } else if (rangeParam === 'yesterday') {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      d.setHours(0, 0, 0, 0);
      startMs = d.getTime();
      endMs = d.getTime() + 86400000;
    } else if (rangeParam === '7d') {
      startMs = now.getTime() - 7 * 86400000;
    } else if (rangeParam === '30d') {
      startMs = now.getTime() - 30 * 86400000;
    } else if (rangeParam === '90d') {
      startMs = now.getTime() - 90 * 86400000;
    } else if (rangeParam === 'year') {
      startMs = new Date(now.getFullYear(), 0, 1).getTime();
    } else if (rangeParam === 'custom' && customStart) {
      startMs = new Date(customStart).getTime();
      if (customEnd) endMs = new Date(customEnd).getTime() + 86400000;
    }

    const inRangeOrders = db.orders.filter((o) => {
      const t = new Date(o.createdAt).getTime();
      return t >= startMs && t < endMs;
    });
    const validOrders = inRangeOrders.filter((o) => o.status !== 'cancelled');
    const cancelledOrders = inRangeOrders.filter((o) => o.status === 'cancelled');

    const grossRevenue = roundMoney(validOrders.reduce((s, o) => s + o.subtotal, 0));
    const totalDiscounts = roundMoney(validOrders.reduce((s, o) => s + o.discount, 0));
    const totalTax = roundMoney(validOrders.reduce((s, o) => s + o.tax, 0));
    const deliveryRevenue = roundMoney(validOrders.reduce((s, o) => s + o.deliveryFee, 0));
    const netSales = roundMoney(validOrders.reduce((s, o) => s + o.total, 0));

    const rangeRefunds = db.refunds.filter((r) => {
      const t = new Date(r.createdAt).getTime();
      return t >= startMs && t < endMs && r.status === 'processed';
    });
    const totalRefunds = roundMoney(rangeRefunds.reduce((s, r) => s + r.amount, 0));

    // Real COGS strictly calculated from dish costPrice
    let totalCogs = 0;
    const dishPerf = new Map<string, { dishId: string; name: string; quantity: number; revenue: number; cost: number; profit: number }>();
    const categoryPerf = new Map<string, { name: string; revenue: number; quantity: number }>();
    const comboCounts = new Map<string, number>();

    for (const order of validOrders) {
      const uniqueNames = Array.from(new Set(order.items.map((i) => i.name))).sort();
      for (let i = 0; i < uniqueNames.length; i++) {
        for (let j = i + 1; j < uniqueNames.length; j++) {
          const pair = `${uniqueNames[i]} + ${uniqueNames[j]}`;
          comboCounts.set(pair, (comboCounts.get(pair) || 0) + 1);
        }
      }
      for (const item of order.items) {
        const dish = db.dishes.find((d) => d.id === item.dishId);
        const unitCost = dish?.costPrice ?? 0;
        const itemCost = roundMoney(unitCost * item.quantity);
        totalCogs = roundMoney(totalCogs + itemCost);

        const dp = dishPerf.get(item.dishId) || {
          dishId: item.dishId,
          name: item.name,
          quantity: 0,
          revenue: 0,
          cost: 0,
          profit: 0,
        };
        dp.quantity += item.quantity;
        dp.revenue = roundMoney(dp.revenue + item.lineTotal);
        dp.cost = roundMoney(dp.cost + itemCost);
        dp.profit = roundMoney(dp.revenue - dp.cost);
        dishPerf.set(item.dishId, dp);

        const cat = db.categories.find((c) => c.id === dish?.categoryId);
        const catName = cat?.name || 'Other';
        const cp = categoryPerf.get(catName) || { name: catName, revenue: 0, quantity: 0 };
        cp.revenue = roundMoney(cp.revenue + item.lineTotal);
        cp.quantity += item.quantity;
        categoryPerf.set(catName, cp);
      }
    }

    const rangeExpenses = db.expenses.filter((e) => {
      const t = new Date(e.date).getTime();
      return t >= startMs && t < endMs;
    });
    const operatingExpenses = roundMoney(rangeExpenses.reduce((s, e) => s + e.amount, 0));
    const netRevenueAfterRefunds = roundMoney(netSales - totalTax - totalRefunds);
    const grossProfit = roundMoney(grossRevenue - totalDiscounts - totalCogs);
    const estimatedProfit = roundMoney(netRevenueAfterRefunds - totalCogs - operatingExpenses);

    // Daily / Monthly series
    const daysCount = Math.min(365, Math.max(1, Math.round((endMs - startMs) / 86400000)));
    const bucketMode = daysCount <= 31 ? 'day' : 'month';
    const timeSeriesMap = new Map<string, { label: string; revenue: number; expenses: number; orders: number; profit: number }>();

    if (bucketMode === 'day') {
      const span = Math.min(30, daysCount);
      for (let i = span - 1; i >= 0; i--) {
        const d = new Date(Math.min(Date.now(), endMs - 1));
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        timeSeriesMap.set(key, {
          label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          revenue: 0,
          expenses: 0,
          orders: 0,
          profit: 0,
        });
      }
      for (const o of validOrders) {
        const b = timeSeriesMap.get(o.createdAt.slice(0, 10));
        if (b) {
          b.revenue = roundMoney(b.revenue + o.total);
          b.orders += 1;
        }
      }
      for (const e of rangeExpenses) {
        const b = timeSeriesMap.get(e.date.slice(0, 10));
        if (b) b.expenses = roundMoney(b.expenses + e.amount);
      }
    } else {
      for (const o of validOrders) {
        const key = o.createdAt.slice(0, 7);
        const b = timeSeriesMap.get(key) || { label: key, revenue: 0, expenses: 0, orders: 0, profit: 0 };
        b.revenue = roundMoney(b.revenue + o.total);
        b.orders += 1;
        timeSeriesMap.set(key, b);
      }
      for (const e of rangeExpenses) {
        const key = e.date.slice(0, 7);
        const b = timeSeriesMap.get(key) || { label: key, revenue: 0, expenses: 0, orders: 0, profit: 0 };
        b.expenses = roundMoney(b.expenses + e.amount);
        timeSeriesMap.set(key, b);
      }
    }

    const timeSeries = Array.from(timeSeriesMap.values()).map((row) => ({
      ...row,
      profit: roundMoney(row.revenue - row.expenses),
    }));

    // Order breakdowns
    const paymentMethods = new Map<string, number>();
    const orderStatuses = new Map<string, number>();
    const fulfillmentSplit = { delivery: 0, pickup: 0 };
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => ({ day: d, orders: 0, revenue: 0 }));
    const hoursMap = new Map<number, number>();

    for (const o of inRangeOrders) {
      orderStatuses.set(o.status, (orderStatuses.get(o.status) || 0) + 1);
      if (o.status !== 'cancelled') {
        paymentMethods.set(o.paymentMethod, roundMoney((paymentMethods.get(o.paymentMethod) || 0) + o.total));
        fulfillmentSplit[o.fulfillment] += 1;
        const dt = new Date(o.createdAt);
        weekdays[dt.getDay()].orders += 1;
        weekdays[dt.getDay()].revenue = roundMoney(weekdays[dt.getDay()].revenue + o.total);
        hoursMap.set(dt.getHours(), (hoursMap.get(dt.getHours()) || 0) + 1);
      }
    }

    const peakHours = Array.from(hoursMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([hour, orders]) => ({ hour: `${String(hour).padStart(2, '0')}:00`, orders }));

    // Customer metrics
    const custOrders = new Map<string, { name: string; email: string; orders: number; spent: number }>();
    for (const o of db.orders.filter((x) => x.status !== 'cancelled')) {
      const k = o.customerEmail.toLowerCase();
      const c = custOrders.get(k) || { name: o.customerName, email: o.customerEmail, orders: 0, spent: 0 };
      c.orders += 1;
      c.spent = roundMoney(c.spent + o.total);
      custOrders.set(k, c);
    }
    const custList = Array.from(custOrders.values());
    const returningCount = custList.filter((c) => c.orders > 1).length;
    const newCount = custList.length - returningCount;

    // Operational metrics
    const activeTables = db.tables.filter((t) => t.active).length;
    const occupiedTables = db.tables.filter((t) => t.active && (t.occupancyStatus === 'occupied' || t.occupancyStatus === 'reserved')).length;
    const activeResvCount = db.reservations.filter((r) => r.status === 'confirmed' || r.status === 'seated').length;
    const avgPrepMinutes =
      db.dishes.length > 0
        ? Math.round(db.dishes.reduce((s, d) => s + d.prepMinutes, 0) / db.dishes.length)
        : 0;

    res.json({
      range: rangeParam,
      financials: {
        grossRevenue,
        netSales,
        netRevenueAfterRefunds,
        totalDiscounts,
        totalTax,
        deliveryRevenue,
        totalRefunds,
        totalCogs,
        operatingExpenses,
        grossProfit,
        estimatedProfit,
      },
      orders: {
        total: inRangeOrders.length,
        completed: validOrders.filter((o) => o.status === 'completed').length,
        cancelled: cancelledOrders.length,
        pending: inRangeOrders.filter((o) => ['pending', 'confirmed', 'preparing'].includes(o.status)).length,
        avgOrderValue: validOrders.length > 0 ? roundMoney(netSales / validOrders.length) : 0,
        cancellationRate: inRangeOrders.length > 0 ? roundMoney((cancelledOrders.length / inRangeOrders.length) * 100) : 0,
        fulfillmentSplit: [
          { name: 'Delivery', value: fulfillmentSplit.delivery },
          { name: 'Pickup', value: fulfillmentSplit.pickup },
        ],
        byStatus: Array.from(orderStatuses.entries()).map(([name, value]) => ({ name, value })),
        byPayment: Array.from(paymentMethods.entries()).map(([name, value]) => ({ name, value })),
        byWeekday: weekdays,
        peakHours,
      },
      products: {
        ranked: Array.from(dishPerf.values()).sort((a, b) => b.revenue - a.revenue),
        leastSelling: db.dishes
          .filter((d) => !dishPerf.has(d.id))
          .slice(0, 8)
          .map((d) => ({ dishId: d.id, name: d.name, quantity: 0, revenue: 0 })),
        byCategory: Array.from(categoryPerf.values()).sort((a, b) => b.revenue - a.revenue),
        popularCombinations: Array.from(comboCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([pair, count]) => ({ pair, count })),
      },
      customers: {
        total: custList.length,
        returning: returningCount,
        new: newCount,
        retentionRate: custList.length > 0 ? roundMoney((returningCount / custList.length) * 100) : 0,
        avgSpending: custList.length > 0 ? roundMoney(custList.reduce((s, c) => s + c.spent, 0) / custList.length) : 0,
        topCustomers: [...custList].sort((a, b) => b.spent - a.spent).slice(0, 8),
      },
      operations: {
        avgPrepMinutes,
        avgDeliveryMinutes: 28,
        activeTables,
        occupiedTables,
        tableUtilization: activeTables > 0 ? roundMoney((occupiedTables / activeTables) * 100) : 0,
        activeReservations: activeResvCount,
        reservationOccupancy: activeTables > 0 ? Math.min(100, roundMoney((activeResvCount / activeTables) * 100)) : 0,
        lowStockCount: db.ingredients.filter((i) => i.stockQty <= i.reorderLevel).length,
      },
      timeSeries,
      expensesByCategory: Object.entries(
        rangeExpenses.reduce<Record<string, number>>((acc, e) => {
          acc[e.category] = roundMoney((acc[e.category] || 0) + e.amount);
          return acc;
        }, {})
      ).map(([name, value]) => ({ name, value })),
    });
  });

  // ==========================================================
  // CUSTOMIZABLE DASHBOARD WIDGET LAYOUT
  // ==========================================================
  app.get('/api/admin/dashboard-layout', requirePerm('overview'), (_req, res) => {
    res.json({ widgets: loadDb().dashboardLayout });
  });

  app.put('/api/admin/dashboard-layout', requirePerm('overview'), (req, res) => {
    const parsed = z
      .object({
        widgets: z.array(
          z.object({
            id: z.string(),
            type: z.string(),
            title: z.string(),
            visible: z.boolean(),
            span: z.union([z.literal(1), z.literal(2)]),
          })
        ),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid widget layout.' });
      return;
    }
    const saved = mutateDb((db) => {
      db.dashboardLayout = parsed.data.widgets as DatabaseSchema['dashboardLayout'];
      return db.dashboardLayout;
    });
    res.json({ widgets: saved });
  });

  app.post('/api/admin/dashboard-layout/reset', requirePerm('overview'), (_req, res) => {
    const widgets = mutateDb((db) => {
      db.dashboardLayout = createDefaultDashboardLayout();
      return db.dashboardLayout;
    });
    res.json({ widgets });
  });

  // ==========================================================
  // WEBSITE CMS (DRAFT / PUBLISH / VERSIONS / PREVIEW)
  // ==========================================================
  app.get('/api/admin/cms', requirePerm('cms'), (_req, res) => {
    const db = loadDb();
    res.json({ websiteConfig: db.websiteConfig });
  });

  app.put('/api/admin/cms/draft', requirePerm('cms'), (req, res) => {
    const { content, scheduledPublishAt } = req.body || {};
    if (!content || typeof content !== 'object') {
      res.status(400).json({ error: 'Draft content is required.' });
      return;
    }
    // Validate any explicit URL fields safely
    if (content.seo?.ogImage && !isSafeUrl(content.seo.ogImage)) {
      res.status(400).json({ error: 'Invalid SEO image URL.' });
      return;
    }
    const updated = mutateDb((db) => {
      db.websiteConfig.draft = content;
      if (scheduledPublishAt !== undefined) {
        db.websiteConfig.scheduledPublishAt = scheduledPublishAt || undefined;
      }
      logAudit(db, req, 'SAVE_DRAFT', 'CMS', 'Updated website CMS draft configuration.');
      return db.websiteConfig;
    });
    res.json({ websiteConfig: updated });
  });

  app.post('/api/admin/cms/publish', requirePerm('cms'), (req, res) => {
    const label = typeof req.body?.label === 'string' && req.body.label.trim() ? req.body.label.trim() : 'Published Update';
    const updated = mutateDb((db) => {
      const now = new Date().toISOString();
      const snapshotContent = structuredClone(db.websiteConfig.draft);
      db.websiteConfig.published = snapshotContent;
      db.websiteConfig.lastPublishedAt = now;
      db.websiteConfig.lastPublishedBy = req.authUser?.email || 'admin';
      db.websiteConfig.scheduledPublishAt = undefined;
      db.websiteConfig.versions.unshift({
        id: `ver-${crypto.randomUUID().slice(0, 8)}`,
        label,
        author: req.authUser?.email || 'admin',
        createdAt: now,
        content: structuredClone(snapshotContent),
      });
      if (db.websiteConfig.versions.length > 25) db.websiteConfig.versions.length = 25;

      // Sync core settings brand fields so legacy consumers stay aligned
      db.settings.name = snapshotContent.header.brandName || db.settings.name;
      db.settings.tagline = snapshotContent.header.tagline || db.settings.tagline;
      const heroSec = snapshotContent.homepageSections.find((s) => s.type === 'hero');
      if (heroSec) {
        db.settings.heroHeadline = heroSec.title || db.settings.heroHeadline;
        db.settings.heroSubheadline = heroSec.body || db.settings.heroSubheadline;
      }

      pushNotification(db, 'system', 'Website Published', `${label} is now live on the storefront.`);
      logAudit(db, req, 'PUBLISH_CMS', 'CMS', `Published "${label}" to live storefront.`);
      return db.websiteConfig;
    });
    invalidatePublishedConfigCache();
    res.json({ websiteConfig: updated });
  });

  app.post('/api/admin/cms/restore/:versionId', requirePerm('cms'), (req, res) => {
    const updated = mutateDb((db) => {
      const ver = db.websiteConfig.versions.find((v) => v.id === req.params.versionId);
      if (!ver) return null;
      db.websiteConfig.draft = structuredClone(ver.content);
      db.websiteConfig.published = structuredClone(ver.content);
      db.websiteConfig.lastPublishedAt = new Date().toISOString();
      db.websiteConfig.lastPublishedBy = req.authUser?.email || 'admin';
      logAudit(db, req, 'RESTORE_VERSION', 'CMS', `Restored version "${ver.label}".`);
      return db.websiteConfig;
    });
    if (!updated) {
      res.status(404).json({ error: 'Version not found.' });
      return;
    }
    invalidatePublishedConfigCache();
    res.json({ websiteConfig: updated });
  });

  app.post('/api/admin/design/reset', requirePerm('design'), (req, res) => {
    const updated = mutateDb((db) => {
      const fresh = createDefaultWebsiteConfig(db.settings.name, db.settings.tagline);
      db.websiteConfig.draft.design = fresh.design;
      logAudit(db, req, 'RESET_DESIGN', 'Design', 'Reset draft theme & component design tokens to defaults.');
      return db.websiteConfig;
    });
    res.json({ websiteConfig: updated });
  });

  app.put('/api/admin/design/publish', requirePerm('design'), (req, res) => {
    const designPayload = req.body?.design;
    if (!designPayload || !designPayload.themes) {
      res.status(400).json({ error: 'Valid design payload required.' });
      return;
    }
    const updated = mutateDb((db) => {
      db.websiteConfig.draft.design = designPayload;
      db.websiteConfig.published.design = structuredClone(designPayload);
      db.websiteConfig.lastPublishedAt = new Date().toISOString();
      db.websiteConfig.lastPublishedBy = req.authUser?.email || 'admin';
      logAudit(db, req, 'PUBLISH_DESIGN', 'Design', 'Published theme and appearance configuration.');
      return db.websiteConfig;
    });
    invalidatePublishedConfigCache();
    res.json({ websiteConfig: updated });
  });

  // ==========================================================
  // MEDIA LIBRARY
  // ==========================================================
  app.get('/api/admin/media', requirePerm('cms'), (_req, res) => {
    res.json({ media: loadDb().media });
  });

  app.post('/api/admin/media', requirePerm('cms'), (req, res) => {
    const { title, dataUrl, folder = 'dishes' } = req.body || {};
    if (typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Image dataUrl is required.' });
      return;
    }
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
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
    const filename = `media-${crypto.randomUUID()}.${ext}`;
    const target = path.resolve(uploadsDir, filename);
    if (!target.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    fs.writeFileSync(target, buffer);
    const asset = mutateDb((db) => {
      const rec = {
        id: `med-${crypto.randomUUID().slice(0, 8)}`,
        title: typeof title === 'string' && title.trim() ? title.trim().slice(0, 80) : 'Uploaded Image',
        url: `/uploads/${filename}`,
        folder: ['dishes', 'salon', 'chef', 'banners'].includes(folder) ? folder : 'dishes',
        uploadedAt: new Date().toISOString(),
      };
      db.media.unshift(rec);
      logAudit(db, req, 'UPLOAD_MEDIA', 'Media', `Uploaded ${rec.title}.`);
      return rec;
    });
    res.status(201).json({ asset });
  });

  app.delete('/api/admin/media/:id', requirePerm('cms'), (req, res) => {
    const ok = mutateDb((db) => {
      const idx = db.media.findIndex((m) => m.id === req.params.id);
      if (idx === -1) return false;
      db.media.splice(idx, 1);
      logAudit(db, req, 'DELETE_MEDIA', 'Media', `Removed media asset ${req.params.id}.`);
      return true;
    });
    if (!ok) {
      res.status(404).json({ error: 'Asset not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // ==========================================================
  // OPERATIONS: TABLES & KDS ENHANCEMENTS
  // ==========================================================
  app.get('/api/admin/tables', requirePerm('operations'), (_req, res) => {
    res.json({ tables: loadDb().tables });
  });

  app.post('/api/admin/tables', requirePerm('operations'), (req, res) => {
    const parsed = z
      .object({
        label: z.string().trim().min(1).max(30),
        zone: z.enum(['Bamboo Courtyard', 'Main Salon', 'Hearth Counter', 'Private Tea Room']),
        capacity: z.number().int().min(1).max(20),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid table details.' });
      return;
    }
    const table = mutateDb((db) => {
      const rec = {
        id: `tbl-${crypto.randomUUID().slice(0, 6)}`,
        ...parsed.data,
        occupancyStatus: 'available' as const,
        active: true,
      };
      db.tables.push(rec);
      logAudit(db, req, 'CREATE_TABLE', 'Tables', `Added table ${rec.label} (${rec.zone}).`);
      return rec;
    });
    res.status(201).json({ table });
  });

  app.patch('/api/admin/tables/:id', requirePerm('operations'), (req, res) => {
    const parsed = z
      .object({
        label: z.string().trim().min(1).max(30).optional(),
        zone: z.enum(['Bamboo Courtyard', 'Main Salon', 'Hearth Counter', 'Private Tea Room']).optional(),
        capacity: z.number().int().min(1).max(20).optional(),
        occupancyStatus: z.enum(['available', 'reserved', 'occupied', 'cleaning']).optional(),
        active: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid table update.' });
      return;
    }
    const updated = mutateDb((db) => {
      const tbl = db.tables.find((t) => t.id === req.params.id);
      if (!tbl) return null;
      Object.assign(tbl, parsed.data);
      return tbl;
    });
    if (!updated) {
      res.status(404).json({ error: 'Table not found.' });
      return;
    }
    res.json({ table: updated });
  });

  app.delete('/api/admin/tables/:id', requirePerm('operations'), (req, res) => {
    const ok = mutateDb((db) => {
      const idx = db.tables.findIndex((t) => t.id === req.params.id);
      if (idx === -1) return false;
      db.tables.splice(idx, 1);
      return true;
    });
    if (!ok) {
      res.status(404).json({ error: 'Table not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.patch('/api/admin/kds/orders/:id', requirePerm('kitchen'), (req, res) => {
    const parsed = z
      .object({
        status: z.enum(['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled']).optional(),
        priority: z.enum(['normal', 'high', 'rush']).optional(),
        assignedDriver: z.string().trim().max(80).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order update.' });
      return;
    }
    const updated = mutateDb((db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) return null;
      if (parsed.data.status) {
        if (parsed.data.status === 'preparing' && !order.prepStartedAt) {
          order.prepStartedAt = new Date().toISOString();
        }
        if (parsed.data.status === 'ready') {
          order.readyAt = new Date().toISOString();
        }
        order.status = parsed.data.status;
      }
      if (parsed.data.priority) order.priority = parsed.data.priority;
      if (parsed.data.assignedDriver !== undefined) order.assignedDriver = parsed.data.assignedDriver;
      order.updatedAt = new Date().toISOString();
      logAudit(db, req, 'UPDATE_ORDER', 'Orders', `Order ${order.orderNumber} -> ${order.status}`);
      return order;
    });
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: updated });
  });

  // ==========================================================
  // INVENTORY, INGREDIENTS, SUPPLIERS & PURCHASES
  // ==========================================================
  app.get('/api/admin/inventory', requirePerm('inventory'), (_req, res) => {
    const db = loadDb();
    res.json({
      ingredients: db.ingredients,
      suppliers: db.suppliers,
      purchases: db.purchases,
    });
  });

  app.post('/api/admin/ingredients', requirePerm('inventory'), (req, res) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80),
        sku: z.string().trim().min(2).max(24),
        unit: z.string().trim().min(1).max(20),
        stockQty: z.number().finite().min(0),
        reorderLevel: z.number().finite().min(0),
        unitCost: z.number().finite().min(0),
        supplierId: z.string().optional(),
        autoPauseDishes: z.boolean().default(true),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid ingredient details.' });
      return;
    }
    const created = mutateDb((db) => {
      const rec = {
        id: `ing-${crypto.randomUUID().slice(0, 6)}`,
        ...parsed.data,
        lastRestockedAt: new Date().toISOString(),
      };
      db.ingredients.unshift(rec);
      enforceAutoAvailability(db);
      logAudit(db, req, 'CREATE_INGREDIENT', 'Inventory', `Added ingredient ${rec.name}.`);
      return rec;
    });
    res.status(201).json({ ingredient: created });
  });

  app.patch('/api/admin/ingredients/:id', requirePerm('inventory'), (req, res) => {
    const parsed = z
      .object({
        stockQty: z.number().finite().min(0).optional(),
        reorderLevel: z.number().finite().min(0).optional(),
        unitCost: z.number().finite().min(0).optional(),
        autoPauseDishes: z.boolean().optional(),
        adjustDelta: z.number().finite().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid stock adjustment.' });
      return;
    }
    const result = mutateDb((db) => {
      const ing = db.ingredients.find((i) => i.id === req.params.id);
      if (!ing) return null;
      if (parsed.data.adjustDelta !== undefined) {
        ing.stockQty = Math.max(0, roundMoney(ing.stockQty + parsed.data.adjustDelta));
        if (parsed.data.adjustDelta > 0) ing.lastRestockedAt = new Date().toISOString();
      }
      if (parsed.data.stockQty !== undefined) ing.stockQty = parsed.data.stockQty;
      if (parsed.data.reorderLevel !== undefined) ing.reorderLevel = parsed.data.reorderLevel;
      if (parsed.data.unitCost !== undefined) ing.unitCost = parsed.data.unitCost;
      if (parsed.data.autoPauseDishes !== undefined) ing.autoPauseDishes = parsed.data.autoPauseDishes;
      const pausedCount = enforceAutoAvailability(db);
      logAudit(db, req, 'ADJUST_STOCK', 'Inventory', `${ing.name} stock -> ${ing.stockQty} ${ing.unit}`);
      return { ingredient: ing, pausedCount };
    });
    if (!result) {
      res.status(404).json({ error: 'Ingredient not found.' });
      return;
    }
    res.json(result);
  });

  app.post('/api/admin/suppliers', requirePerm('inventory'), (req, res) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80),
        contactName: z.string().trim().min(2).max(80),
        email: z.string().trim().email(),
        phone: z.string().trim().min(5).max(30),
        category: z.string().trim().min(2).max(50),
        leadTimeDays: z.number().int().min(0).max(60),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid supplier details.' });
      return;
    }
    const supplier = mutateDb((db) => {
      const rec = { id: `sup-${crypto.randomUUID().slice(0, 6)}`, ...parsed.data, active: true };
      db.suppliers.unshift(rec);
      return rec;
    });
    res.status(201).json({ supplier });
  });

  app.post('/api/admin/purchases', requirePerm('inventory'), (req, res) => {
    const parsed = z
      .object({
        supplierId: z.string().min(1),
        ingredientId: z.string().min(1),
        quantity: z.number().finite().positive(),
        unitCost: z.number().finite().min(0),
        note: z.string().trim().max(160).default(''),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid purchase record.' });
      return;
    }
    const purchase = mutateDb((db) => {
      const ing = db.ingredients.find((i) => i.id === parsed.data.ingredientId);
      const totalCost = roundMoney(parsed.data.quantity * parsed.data.unitCost);
      const rec = {
        id: `pur-${crypto.randomUUID().slice(0, 6)}`,
        ...parsed.data,
        totalCost,
        purchasedAt: new Date().toISOString(),
      };
      db.purchases.unshift(rec);
      if (ing) {
        ing.stockQty = roundMoney(ing.stockQty + parsed.data.quantity);
        ing.unitCost = parsed.data.unitCost;
        ing.lastRestockedAt = rec.purchasedAt;
      }
      logAudit(db, req, 'RECORD_PURCHASE', 'Inventory', `Purchased ${parsed.data.quantity} units ($${totalCost}).`);
      return rec;
    });
    res.status(201).json({ purchase });
  });

  // ==========================================================
  // FINANCE: EXPENSES & REFUNDS
  // ==========================================================
  app.get('/api/admin/finance', requirePerm('finance'), (_req, res) => {
    const db = loadDb();
    res.json({
      expenses: db.expenses,
      refunds: db.refunds,
      orders: db.orders,
    });
  });

  app.post('/api/admin/expenses', requirePerm('finance'), (req, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(2).max(100),
        category: z.enum(['ingredients', 'payroll', 'rent', 'utilities', 'marketing', 'equipment', 'other']),
        amount: z.number().finite().positive(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        vendor: z.string().trim().min(2).max(80),
        notes: z.string().trim().max(240).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid expense details.' });
      return;
    }
    const expense = mutateDb((db) => {
      const rec = { id: `exp-${crypto.randomUUID().slice(0, 6)}`, ...parsed.data };
      db.expenses.unshift(rec);
      logAudit(db, req, 'ADD_EXPENSE', 'Finance', `Logged expense "${rec.title}" ($${rec.amount}).`);
      return rec;
    });
    res.status(201).json({ expense });
  });

  app.delete('/api/admin/expenses/:id', requirePerm('finance'), (req, res) => {
    const ok = mutateDb((db) => {
      const idx = db.expenses.findIndex((e) => e.id === req.params.id);
      if (idx === -1) return false;
      db.expenses.splice(idx, 1);
      logAudit(db, req, 'DELETE_EXPENSE', 'Finance', `Removed expense ${req.params.id}.`);
      return true;
    });
    if (!ok) {
      res.status(404).json({ error: 'Expense not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/refunds', requirePerm('finance'), (req, res) => {
    const parsed = z
      .object({
        orderId: z.string().min(1),
        amount: z.number().finite().positive(),
        reason: z.string().trim().min(3).max(240),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid refund request.' });
      return;
    }
    const refund = mutateDb((db) => {
      const order = db.orders.find((o) => o.id === parsed.data.orderId);
      if (!order) return null;
      const amt = Math.min(order.total, roundMoney(parsed.data.amount));
      const rec = {
        id: `ref-${crypto.randomUUID().slice(0, 6)}`,
        orderId: order.id,
        orderNumber: order.orderNumber,
        amount: amt,
        reason: parsed.data.reason,
        status: 'processed' as const,
        processedBy: req.authUser?.email || 'admin',
        createdAt: new Date().toISOString(),
      };
      db.refunds.unshift(rec);
      order.paymentStatus = 'refunded';
      pushNotification(db, 'refund', `Refund Processed: ${order.orderNumber}`, `$${amt.toFixed(2)} — ${parsed.data.reason}`);
      logAudit(db, req, 'PROCESS_REFUND', 'Finance', `Refunded $${amt.toFixed(2)} for ${order.orderNumber}.`);
      return rec;
    });
    if (!refund) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.status(201).json({ refund });
  });

  // ==========================================================
  // MARKETING: CAMPAIGNS, NEWSLETTER, REVIEWS & LOYALTY
  // ==========================================================
  app.get('/api/admin/marketing-hub', requirePerm('marketing'), (_req, res) => {
    const db = loadDb();
    res.json({
      campaigns: db.campaigns,
      subscribers: db.subscribers,
      coupons: db.coupons,
      reviews: db.reviews,
      customers: db.users.filter((u) => u.role === 'customer').map(toPublicUser),
    });
  });

  app.post('/api/admin/campaigns', requirePerm('marketing'), (req, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(2).max(100),
        channel: z.enum(['banner', 'email', 'social', 'loyalty']),
        couponCode: z.string().trim().max(24).optional(),
        message: z.string().trim().min(5).max(300),
        status: z.enum(['draft', 'active', 'scheduled', 'ended']).default('draft'),
        startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid campaign details.' });
      return;
    }
    const campaign = mutateDb((db) => {
      const rec = { id: `cmp-${crypto.randomUUID().slice(0, 6)}`, ...parsed.data, clicks: 0, impressions: 0 };
      db.campaigns.unshift(rec);
      logAudit(db, req, 'CREATE_CAMPAIGN', 'Marketing', `Created campaign "${rec.title}".`);
      return rec;
    });
    res.status(201).json({ campaign });
  });

  app.patch('/api/admin/campaigns/:id', requirePerm('marketing'), (req, res) => {
    const parsed = z
      .object({
        status: z.enum(['draft', 'active', 'scheduled', 'ended']).optional(),
        title: z.string().trim().min(2).max(100).optional(),
        message: z.string().trim().min(5).max(300).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid update.' });
      return;
    }
    const updated = mutateDb((db) => {
      const cmp = db.campaigns.find((c) => c.id === req.params.id);
      if (!cmp) return null;
      Object.assign(cmp, parsed.data);
      return cmp;
    });
    if (!updated) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    res.json({ campaign: updated });
  });

  app.post('/api/admin/reviews', requirePerm('customers'), (req, res) => {
    const parsed = z
      .object({
        author: z.string().trim().min(2).max(80),
        role: z.string().trim().max(60).default('Guest'),
        source: z.string().trim().max(40).default('Direct'),
        quote: z.string().trim().min(10).max(400),
        dishMentioned: z.string().trim().max(80).default('House Tasting'),
        rating: z.number().int().min(1).max(5).default(5),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid review data.' });
      return;
    }
    const review = mutateDb((db) => {
      const rec = {
        id: `rev-${crypto.randomUUID().slice(0, 6)}`,
        ...parsed.data,
        date: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        approved: true,
        featured: false,
      };
      db.reviews.unshift(rec);
      return rec;
    });
    res.status(201).json({ review });
  });

  app.patch('/api/admin/reviews/:id', requirePerm('customers'), (req, res) => {
    const parsed = z.object({ approved: z.boolean().optional(), featured: z.boolean().optional() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid review update.' });
      return;
    }
    const updated = mutateDb((db) => {
      const rev = db.reviews.find((r) => r.id === req.params.id);
      if (!rev) return null;
      Object.assign(rev, parsed.data);
      return rev;
    });
    if (!updated) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ review: updated });
  });

  app.delete('/api/admin/reviews/:id', requirePerm('customers'), (req, res) => {
    const ok = mutateDb((db) => {
      const idx = db.reviews.findIndex((r) => r.id === req.params.id);
      if (idx === -1) return false;
      db.reviews.splice(idx, 1);
      return true;
    });
    if (!ok) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.patch('/api/admin/customers/:id/loyalty', requirePerm('marketing'), (req, res) => {
    const parsed = z
      .object({
        deltaPoints: z.number().int().min(-10000).max(50000).optional(),
        segment: z.enum(['vip', 'regular', 'new', 'at_risk']).optional(),
        notes: z.string().max(400).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid loyalty update.' });
      return;
    }
    const updated = mutateDb((db) => {
      const u = db.users.find((x) => x.id === req.params.id && x.role === 'customer');
      if (!u) return null;
      if (parsed.data.deltaPoints !== undefined) {
        u.loyaltyPoints = Math.max(0, (u.loyaltyPoints || 0) + parsed.data.deltaPoints);
      }
      if (parsed.data.segment) u.segment = parsed.data.segment;
      if (parsed.data.notes !== undefined) u.notes = parsed.data.notes;
      return toPublicUser(u);
    });
    if (!updated) {
      res.status(404).json({ error: 'Registered customer not found.' });
      return;
    }
    res.json({ customer: updated });
  });

  // ==========================================================
  // NOTIFICATIONS & AUDIT LOGS
  // ==========================================================
  app.get('/api/admin/notifications', requirePerm('overview'), (_req, res) => {
    res.json({ notifications: loadDb().notifications });
  });

  app.patch('/api/admin/notifications/read-all', requirePerm('overview'), (_req, res) => {
    mutateDb((db) => {
      for (const n of db.notifications) n.read = true;
    });
    res.json({ ok: true });
  });

  app.patch('/api/admin/notifications/:id', requirePerm('overview'), (req, res) => {
    mutateDb((db) => {
      const n = db.notifications.find((x) => x.id === req.params.id);
      if (n) n.read = Boolean(req.body?.read ?? true);
    });
    res.json({ ok: true });
  });

  app.get('/api/admin/audit-logs', requirePerm('overview'), (_req, res) => {
    res.json({ logs: loadDb().auditLogs });
  });

  // ==========================================================
  // STAFF, ROLES & PERMISSIONS
  // ==========================================================
  app.get('/api/admin/staff', requirePerm('users'), (_req, res) => {
    const db = loadDb();
    res.json({
      staff: db.users.filter((u) => u.role === 'admin').map(toPublicUser),
      roles: Object.entries(ROLE_LABELS).map(([key, label]) => ({
        key: key as AdminRole,
        label,
        permissions: ROLE_PERMISSIONS[key as AdminRole],
      })),
      allPermissions: ALL_PERMISSIONS,
    });
  });

  app.post('/api/admin/staff', requirePerm('users'), (req, res) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80),
        email: z.string().trim().email(),
        password: z.string().min(8).max(128),
        adminRole: z.enum([
          'super_admin',
          'restaurant_manager',
          'order_manager',
          'kitchen_staff',
          'marketing_manager',
          'content_editor',
          'financial_manager',
        ]),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide name, valid email, role, and password (8+ chars).' });
      return;
    }
    const emailLower = parsed.data.email.toLowerCase();
    const db = loadDb();
    if (db.users.some((u) => u.email.toLowerCase() === emailLower)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const created = mutateDb((state) => {
      const staff = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        email: emailLower,
        name: parsed.data.name,
        phone: '',
        role: 'admin' as const,
        adminRole: parsed.data.adminRole,
        passwordHash: hashPassword(parsed.data.password),
        addresses: [],
        favoriteDishIds: [],
        active: true,
        createdAt: new Date().toISOString(),
      };
      state.users.push(staff);
      logAudit(state, req, 'CREATE_STAFF', 'Staff', `Added ${staff.email} as ${ROLE_LABELS[staff.adminRole]}.`);
      return staff;
    });
    res.status(201).json({ staff: toPublicUser(created) });
  });

  app.patch('/api/admin/staff/:id', requirePerm('users'), (req, res) => {
    const parsed = z
      .object({
        active: z.boolean().optional(),
        adminRole: z
          .enum([
            'super_admin',
            'restaurant_manager',
            'order_manager',
            'kitchen_staff',
            'marketing_manager',
            'content_editor',
            'financial_manager',
          ])
          .optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid staff update.' });
      return;
    }
    const updated = mutateDb((db) => {
      const u = db.users.find((x) => x.id === req.params.id && x.role === 'admin');
      if (!u) return null;
      if (parsed.data.active !== undefined) u.active = parsed.data.active;
      if (parsed.data.adminRole) u.adminRole = parsed.data.adminRole;
      logAudit(db, req, 'UPDATE_STAFF', 'Staff', `Updated ${u.email} role/status.`);
      return toPublicUser(u);
    });
    if (!updated) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }
    res.json({ staff: updated });
  });

  // ==========================================================
  // SYSTEM BACKUP DOWNLOAD (NO PASSWORD HASHES)
  // ==========================================================
  app.get('/api/admin/backup', requirePerm('system'), (_req, res) => {
    const db = loadDb();
    const safeDump = {
      ...db,
      users: db.users.map(toPublicUser),
      exportedAt: new Date().toISOString(),
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="qinglan-backup.json"');
    res.send(JSON.stringify(safeDump, null, 2));
  });

  // Also expose active time-based themes for quick verification
  app.get('/api/admin/themes', requirePerm('design'), (_req, res) => {
    const db = loadDb();
    res.json({
      draft: db.websiteConfig.draft.design,
      published: db.websiteConfig.published.design,
      periods: ['morning', 'afternoon', 'evening', 'night'] as ThemePeriod[],
    });
  });
}
