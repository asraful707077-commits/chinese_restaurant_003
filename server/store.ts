import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { DatabaseSchema } from './types.ts';
import { createInitialDatabase } from './seedData.ts';
import { ensureDatabaseUpgraded } from './cmsDefaults.ts';

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const SEED_DB_FILE = path.resolve(process.cwd(), 'data', 'qinglan-store.json');
const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'qinglan-data')
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'qinglan-store.json');

let memoryDb: DatabaseSchema | null = null;
let cachedPublishedConfig: DatabaseSchema['websiteConfig']['published'] | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDb(): DatabaseSchema {
  if (memoryDb) return memoryDb;
  const sourceFile = fs.existsSync(DB_FILE)
    ? DB_FILE
    : IS_VERCEL && fs.existsSync(SEED_DB_FILE)
      ? SEED_DB_FILE
      : null;

  if (sourceFile) {
    try {
      const raw = fs.readFileSync(sourceFile, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (parsed && Array.isArray(parsed.dishes) && parsed.settings) {
        const migrated = ensureDatabaseUpgraded(parsed);
        memoryDb = parsed;
        if (migrated || sourceFile !== DB_FILE) saveDb(parsed);
        return memoryDb;
      }
    } catch (err) {
      console.error('Failed to read existing store file; initializing fresh store.', err);
    }
  }
  const initial = createInitialDatabase() as DatabaseSchema;
  ensureDatabaseUpgraded(initial);
  saveDb(initial);
  return initial;
}

export function saveDb(next: DatabaseSchema): void {
  memoryDb = next;
  cachedPublishedConfig = null;
  try {
    ensureDataDir();
    const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to persist store file:', err);
  }
}

export function mutateDb<T>(updater: (db: DatabaseSchema) => T): T {
  const db = loadDb();
  const result = updater(db);
  saveDb(db);
  return result;
}

export function getPublishedConfigCached(): DatabaseSchema['websiteConfig']['published'] {
  if (!cachedPublishedConfig) {
    cachedPublishedConfig = loadDb().websiteConfig.published;
  }
  return cachedPublishedConfig;
}

export function invalidatePublishedConfigCache(): void {
  cachedPublishedConfig = null;
}
