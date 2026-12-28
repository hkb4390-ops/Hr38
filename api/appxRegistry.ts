import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { AsyncLocalStorage } from 'async_hooks';

export type AppxCatalogMode = 'v2' | 'v1' | 'empty' | 'down' | 'other';

export interface AppxAppRecord {
  id: string;
  name: string;
  host: string;
  courseCount: number;
  mode: AppxCatalogMode;
}

export interface PublicAppxAppItem {
  id: string;
  name: string;
  courseCount: number;
  isActive: boolean;
  subtitle?: string;
  isFeatured?: boolean;
}

export interface ActiveAppContext {
  isCustomApp: boolean;
  appId: string;
  appName: string;
  apiOrigin: string;
  host: string;
  catalogMode: AppxCatalogMode;
}

const ALLOWED_APPX_HOST_SUFFIXES = [
  '.classx.co.in',
  '.appx.co.in',
  '.akamai.net.in',
  '.teachx.in',
  '.cloudfront.net',
];

export const DEFAULT_DISHA_HOST = 'dishaonlineclassesapi.classx.co.in';
export const DEFAULT_DISHA_ORIGIN = `https://${DEFAULT_DISHA_HOST}`;

export const DEFAULT_APP_CONTEXT: ActiveAppContext = Object.freeze({
  isCustomApp: false,
  appId: 'default',
  appName: 'Disha Online Classes',
  apiOrigin: DEFAULT_DISHA_ORIGIN,
  host: DEFAULT_DISHA_HOST,
  catalogMode: 'v2',
});

function isAllowedAppxApiHost(rawHost: string): boolean {
  const host = String(rawHost || '').trim().toLowerCase();
  if (!host || /[\r\n\0/\\:@?#\s]/.test(host)) return false;
  if (
    host === 'localhost' ||
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === '0.0.0.0' ||
    host.includes('[') ||
    host.includes('::')
  ) {
    return false;
  }
  return ALLOWED_APPX_HOST_SUFFIXES.some(
    (suffix) => host !== suffix.slice(1) && host.endsWith(suffix)
  );
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const APPX_APPS: AppxAppRecord[] = [];
const APPX_BY_ID = new Map<string, AppxAppRecord>();

try {
  const dataPath = path.join(__dirname, 'appxData.json');
  const raw = fs.readFileSync(dataPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) {
    for (const entry of parsed) {
      const id = String(entry?.id || '').trim();
      const name = String(entry?.name || '').trim();
      const host = String(entry?.host || '').trim().toLowerCase();
      if (!id || !name || !host) continue;
      // Extra guard: never allow Disha Online Classes inside the multi-app registry
      if (host === DEFAULT_DISHA_HOST || name.toLowerCase() === 'disha online classes') {
        continue;
      }
      if (!isAllowedAppxApiHost(host)) continue;
      const courseCount = Math.max(0, Number(entry?.courseCount || 0) || 0);
      const rawMode = String(entry?.mode || 'v2');
      const mode: AppxCatalogMode =
        rawMode === 'v1' || rawMode === 'v2' || rawMode === 'empty' || rawMode === 'down' || rawMode === 'other'
          ? rawMode
          : 'v2';
      const record: AppxAppRecord = { id, name, host, courseCount, mode };
      APPX_APPS.push(record);
      APPX_BY_ID.set(id, record);
    }
  }
  // Sort live apps with courses first (highest count first), then alphabetical
  APPX_APPS.sort((a, b) => {
    const aActive = a.courseCount > 0 ? 1 : 0;
    const bActive = b.courseCount > 0 ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;
    if (aActive && b.courseCount !== a.courseCount) return b.courseCount - a.courseCount;
    return a.name.localeCompare(b.name);
  });
} catch (err) {
  console.error('Failed to load server-side app registry:', err instanceof Error ? err.message : 'unknown');
}

const FEATURED_DISHA_APP: AppxAppRecord = Object.freeze({
  id: 'default',
  name: 'Disha Online Classes',
  host: DEFAULT_DISHA_HOST,
  courseCount: 0,
  mode: 'v2',
});

const FEATURED_PRIORITY_NAMES = [
  'disha online classes',
  'vidyagram',
  'rojgar with ankit',
  'target board',
  'parmar academy',
  'eduteria',
  'science magnet',
  'gyan bindu gs academy',
  'khan global studies',
  'utkarsh classes',
  'md classes',
  'infotrade',
];

export const TOTAL_APPX_APPS = APPX_APPS.length + 1;
export const ACTIVE_APPX_APPS = APPX_APPS.filter((a) => a.courseCount > 0).length + 1;

export function getAppById(rawAppId: string | undefined | null): AppxAppRecord | null {
  const id = String(rawAppId || '').trim();
  if (id === 'default') return FEATURED_DISHA_APP;
  if (!id || !/^a_[a-f0-9]{10,20}$/.test(id)) return null;
  return APPX_BY_ID.get(id) || null;
}

export function buildActiveAppContext(rawAppId: string | undefined | null): ActiveAppContext | null {
  const id = String(rawAppId || '').trim();
  if (!id || id === 'default') return DEFAULT_APP_CONTEXT;
  const found = getAppById(id);
  if (!found) return null;
  if (!isAllowedAppxApiHost(found.host)) return null;
  return {
    isCustomApp: true,
    appId: found.id,
    appName: found.name,
    apiOrigin: `https://${found.host}`,
    host: found.host,
    catalogMode: found.mode,
  };
}

function getPriorityRank(name: string): number {
  const lower = name.trim().toLowerCase();
  const idx = FEATURED_PRIORITY_NAMES.indexOf(lower);
  if (idx >= 0) return idx;
  if (lower.includes('disha online class')) return 0;
  return 999;
}

export function searchAppxApps(
  query: string,
  offset = 0,
  limit = 60,
  activeOnly = false
): {
  items: PublicAppxAppItem[];
  total: number;
  allCount: number;
  activeCount: number;
  hasMore: boolean;
} {
  const q = String(query || '').trim().toLowerCase();
  const safeOffset = Math.max(0, Number.isFinite(offset) ? Math.floor(offset) : 0);
  const safeLimit = Math.min(120, Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 60));

  const basePool = activeOnly ? APPX_APPS.filter((a) => a.courseCount > 0) : APPX_APPS;
  const combinedPool: AppxAppRecord[] = [FEATURED_DISHA_APP, ...basePool];

  let matched: AppxAppRecord[];
  if (!q) {
    matched = [...combinedPool].sort((a, b) => {
      const pa = getPriorityRank(a.name);
      const pb = getPriorityRank(b.name);
      if (pa !== pb) return pa - pb;
      const aActive = a.id === 'default' || a.courseCount > 0 ? 1 : 0;
      const bActive = b.id === 'default' || b.courseCount > 0 ? 1 : 0;
      if (aActive !== bActive) return bActive - aActive;
      if (aActive && b.courseCount !== a.courseCount) return b.courseCount - a.courseCount;
      return a.name.localeCompare(b.name);
    });
  } else {
    const startsWith: AppxAppRecord[] = [];
    const contains: AppxAppRecord[] = [];
    for (const app of combinedPool) {
      const lower = app.name.toLowerCase();
      if (lower.startsWith(q)) {
        startsWith.push(app);
      } else if (lower.includes(q)) {
        contains.push(app);
      }
    }
    startsWith.sort((a, b) => getPriorityRank(a.name) - getPriorityRank(b.name));
    contains.sort((a, b) => getPriorityRank(a.name) - getPriorityRank(b.name));
    matched = [...startsWith, ...contains];
  }

  const sliced = matched.slice(safeOffset, safeOffset + safeLimit).map((a) => {
    const isDisha = a.id === 'default';
    return {
      id: a.id,
      name: a.name,
      courseCount: a.courseCount,
      isActive: isDisha || a.courseCount > 0,
      ...(isDisha
        ? { subtitle: 'Class 9th – 12th Board', isFeatured: true }
        : getPriorityRank(a.name) < 999
          ? { isFeatured: true }
          : {}),
    };
  });

  return {
    items: sliced,
    total: matched.length,
    allCount: TOTAL_APPX_APPS,
    activeCount: ACTIVE_APPX_APPS,
    hasMore: safeOffset + sliced.length < matched.length,
  };
}

/**
 * Strips any upstream API URL, domain, or hostname so API endpoints are never leaked to the browser.
 */
export function sanitizePublicErrorMessage(message: unknown, fallback = 'Request failed. Please try again.'): string {
  let str = typeof message === 'string' ? message.trim() : '';
  if (!str) return fallback;
  const ctx = getActiveAppContext();
  if (ctx.host) {
    const escapedHost = ctx.host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    str = str.replace(new RegExp(`https?://[^\\s"']*${escapedHost}[^\\s"']*`, 'gi'), '[server]');
    str = str.replace(new RegExp(escapedHost, 'gi'), '[server]');
  }
  str = str.replace(
    /https?:\/\/[a-z0-9.-]*(?:classx\.co\.in|appx\.co\.in|akamai\.net\.in|teachx\.in|cloudfront\.net)[^\s"']*/gi,
    '[server]'
  );
  str = str.replace(
    /\b[a-z0-9.-]*(?:api\.classx\.co\.in|api\.appx\.co\.in|api\.akamai\.net\.in|api\.teachx\.in|apinew\.teachx\.in)\b/gi,
    '[server]'
  );
  return str || fallback;
}

export function deriveUpstreamOrigin(apiOrigin?: string): string {
  const origin = apiOrigin || getActiveAppContext().apiOrigin || DEFAULT_DISHA_ORIGIN;
  try {
    const parsed = new URL(origin);
    let host = parsed.hostname.toLowerCase();
    // Convert e.g. dishaonlineclassesapi.classx.co.in -> dishaonlineclasses.classx.co.in
    host = host.replace(/^([^.]+?)api\.(classx\.co\.in|appx\.co\.in|akamai\.net\.in|teachx\.in)$/i, '$1.$2');
    host = host.replace(/^apinew\.(teachx\.in)$/i, '$1');
    return `https://${host}`;
  } catch {
    return 'https://dishaonlineclasses.classx.co.in';
  }
}

export function deriveUpstreamReferer(apiOrigin?: string): string {
  return `${deriveUpstreamOrigin(apiOrigin)}/`;
}

export const appContextStorage = new AsyncLocalStorage<ActiveAppContext>();

export function getActiveAppContext(): ActiveAppContext {
  return appContextStorage.getStore() || DEFAULT_APP_CONTEXT;
}

export function getActiveApiBase(): string {
  return getActiveAppContext().apiOrigin || DEFAULT_DISHA_ORIGIN;
}

export function isCustomAppRequest(): boolean {
  return Boolean(getActiveAppContext().isCustomApp);
}
