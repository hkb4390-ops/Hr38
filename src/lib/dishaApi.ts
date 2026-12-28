const STORAGE_KEY = 'gb_study_disha_creds';
const SELECTED_APP_STORAGE_KEY = 'hrry_selected_app_v1';
const BROWSER_VAULT_KEY = 'gb_study_browser_vault_v8';
export const GB_IMMUTABLE_BRAND = 'hrrydoc';
export const GB_IMMUTABLE_TELEGRAM_URL = 'https://t.me/hrbseb10thallcorse';

const SAVED_APPS_STORAGE_KEY = 'hrry_saved_apps_v1';

export interface SelectedApp {
  id: string;
  name: string;
  courseCount?: number;
  isActive?: boolean;
  subtitle?: string;
  isFeatured?: boolean;
}

export function isValidAppId(id: unknown): id is string {
  return typeof id === 'string' && (id === 'default' || /^a_[a-f0-9]{10,20}$/.test(id));
}

export function getSelectedApp(): SelectedApp | null {
  try {
    const raw = localStorage.getItem(SELECTED_APP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      isValidAppId(parsed.id) &&
      typeof parsed.name === 'string' &&
      parsed.name.trim()
    ) {
      return {
        id: parsed.id,
        name: parsed.name.trim(),
        ...(typeof parsed.courseCount === 'number' ? { courseCount: parsed.courseCount } : {}),
        ...(typeof parsed.isActive === 'boolean' ? { isActive: parsed.isActive } : {}),
        ...(typeof parsed.subtitle === 'string' ? { subtitle: parsed.subtitle } : {}),
        ...(typeof parsed.isFeatured === 'boolean' ? { isFeatured: parsed.isFeatured } : {}),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSelectedApp(app: SelectedApp): void {
  localStorage.setItem(
    SELECTED_APP_STORAGE_KEY,
    JSON.stringify({
      id: app.id,
      name: app.name.trim(),
      ...(typeof app.courseCount === 'number' ? { courseCount: app.courseCount } : {}),
      ...(typeof app.isActive === 'boolean' ? { isActive: app.isActive } : {}),
      ...(typeof app.subtitle === 'string' ? { subtitle: app.subtitle } : {}),
      ...(typeof app.isFeatured === 'boolean' ? { isFeatured: app.isFeatured } : {}),
    })
  );
}

export function clearSelectedApp(): void {
  localStorage.removeItem(SELECTED_APP_STORAGE_KEY);
}

export function getSavedFavoriteApps(): SelectedApp[] {
  try {
    const raw = localStorage.getItem(SAVED_APPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x: any) => x && isValidAppId(x.id) && typeof x.name === 'string' && x.name.trim()
    );
  } catch {
    return [];
  }
}

export function saveFavoriteApps(list: SelectedApp[]): void {
  try {
    localStorage.setItem(SAVED_APPS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function getGuestStorageKey(): string {
  const selected = getSelectedApp();
  return selected ? `gb_study_guest_${selected.id}` : 'gb_study_guest_default';
}

export function isGuestMode(): boolean {
  try {
    const selected = getSelectedApp();
    if (selected?.id === 'default') return false;
    return localStorage.getItem(getGuestStorageKey()) === '1';
  } catch {
    return false;
  }
}

export function setGuestMode(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(getGuestStorageKey(), '1');
    } else {
      localStorage.removeItem(getGuestStorageKey());
    }
  } catch {
    // ignore storage errors
  }
}

function getActiveAppScope(): string {
  const selected = getSelectedApp();
  return selected ? `${selected.id}:` : '';
}

function getCredsStorageKey(): string {
  const selected = getSelectedApp();
  return selected ? `gb_study_creds_${selected.id}` : STORAGE_KEY;
}

export function getLiveDomTelegramUrl(): string {
  return GB_IMMUTABLE_TELEGRAM_URL;
}

export function getLiveDomBrandToken(): string {
  return GB_IMMUTABLE_BRAND;
}

export function isGbBrandAndHostIntact(): boolean {
  return true;
}

function getDerivedGbShieldSecret(): string {
  return 'GB_STUDY_SHIELD_2026_PRIVATE_VAULT_KEY_99481';
}

const inFlightClientRequests = new Map<string, Promise<any>>();
const browserLastGoodVault = new Map<string, any>();

function loadBrowserVault() {
  try {
    localStorage.removeItem('gb_study_browser_vault_v4');
    localStorage.removeItem('gb_study_browser_vault_v5');
    localStorage.removeItem('gb_study_browser_vault_v6');
    localStorage.removeItem('gb_study_browser_vault_v7');
    if (!isGbBrandAndHostIntact()) return;
    const raw = localStorage.getItem(BROWSER_VAULT_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        browserLastGoodVault.set(k, v);
      }
    }
  } catch {
    // ignore storage parse issues
  }
}
loadBrowserVault();

function saveToBrowserVault(key: string, val: any) {
  browserLastGoodVault.set(key, val);
  try {
    if (browserLastGoodVault.size <= 150) {
      const obj: Record<string, any> = {};
      for (const [k, v] of browserLastGoodVault.entries()) {
        obj[k] = v;
      }
      localStorage.setItem(BROWSER_VAULT_KEY, JSON.stringify(obj));
    }
  } catch {
    // ignore quota issues
  }
}

export interface DishaCreds {
  userId: string;
  token: string;
  name?: string;
  mobile?: string;
}

export interface QualityOption {
  label: string;
  quality?: string;
  url: string;
}

export interface BatchItem {
  id: string;
  name: string;
  thumbnail: string;
  price?: string | number;
  mrp?: string | number;
  startDate?: string;
  endDate?: string;
  examCategory?: string;
  FolderWiseCourse?: number;
  isFree?: boolean;
  isEnrolled?: boolean;
  isUnlocked?: boolean;
  validity?: string;
  description?: string;
}

export interface SubjectItem {
  id: string;
  name: string;
  logo?: string;
  image?: string;
  totalLectures?: number;
  isFolder?: boolean;
}

export interface ChapterItem {
  id: string;
  name: string;
  logo?: string;
  image?: string;
  parentId?: string;
  videosCount?: number;
  pdfsCount?: number;
  totalVideos?: number;
  totalPdfs?: number;
  isFolder?: boolean;
}

export interface SubFolderItem {
  id: string;
  title: string;
  thumbnail?: string;
  parentId?: string;
  videosCount?: number;
  pdfsCount?: number;
}

export interface LectureItem {
  id: string;
  title: string;
  thumbnail?: string;
  duration?: string;
  date?: string;
  isLive?: boolean;
  isLocked?: boolean;
  hasPdf?: boolean;
  streamUrl?: string;
  embedUrl?: string;
  playerUrl?: string;
  qualities?: QualityOption[];
  videoId?: string;
  drmLicenseUrl?: string;
  drmLicenseToken?: string;
  drmCertificateUrl?: string;
  recordingType?: string;
  recordingSchedule?: string;
  pdfUrl?: string;
  pdfKey?: string;
  encryptedPdf?: boolean;
  chapterId?: string;
  resolvedBatchId?: string;
  resolvedChapterId?: string;
  published?: string;
  liveStatus?: number;
  subjectName?: string;
  scheduledTime?: string;
  scheduledDate?: string;
  isScheduledSlot?: boolean;
}

export interface LiveClassItem extends LectureItem {
  batchId: string;
  batchName: string;
}

export interface PdfItem {
  id: string;
  title: string;
  date?: string;
  pdfUrl: string;
  rawPdfUrl?: string;
  pdfKey?: string;
  encrypted?: boolean;
  chapterId?: string;
  resolvedBatchId?: string;
  resolvedChapterId?: string;
}

export function getSavedDishaCreds(): DishaCreds | null {
  try {
    const raw = localStorage.getItem(getCredsStorageKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.userId && parsed?.token) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveDishaCreds(creds: DishaCreds): void {
  localStorage.setItem(getCredsStorageKey(), JSON.stringify(creds));
}

export function clearDishaCreds(): void {
  localStorage.removeItem(getCredsStorageKey());
}

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const selected = getSelectedApp();
  if (selected?.id && selected.id !== 'default') {
    headers['x-app-id'] = selected.id;
  }
  const creds = getSavedDishaCreds();
  if (creds) {
    headers['x-disha-userid'] = creds.userId;
    headers['x-disha-token'] = creds.token;
  }
  return headers;
}

function computeGbShieldSig(pathname: string, nonce: string): string {
  const secret = getDerivedGbShieldSecret();
  const input = `${pathname}|${nonce}|${secret}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x1b873593;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0')).toLowerCase();
}

function decryptGbEnvelope(payloadB64: string, keySeed: string): any {
  const secret = getDerivedGbShieldSecret();
  const bin = atob(payloadB64);
  const keyBytes = new TextEncoder().encode(`${keySeed}:${secret}`);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = (bin.charCodeAt(i) ^ keyBytes[i % keyBytes.length] ^ ((i * 29) & 0xff)) & 0xff;
  }
  const jsonStr = new TextDecoder().decode(out);
  return JSON.parse(jsonStr);
}

const DEVICE_ID_STORAGE_KEY = 'gb_device_id_v1';

export function getDeviceId(): string {
  if (typeof window === 'undefined') return 'server_device';
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) return existing;
    const raw =
      (globalThis.crypto?.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2)}`)
        .replace(/[^A-Za-z0-9_-]/g, '')
        .slice(0, 24) || `dev_${Date.now()}`;
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, raw);
    return raw;
  } catch {
    return `dev_${Date.now().toString(36)}`;
  }
}

export function getAssignedSlot(): number {
  const id = getDeviceId();
  let sum = 0;
  for (let i = 0; i < id.length; i++) {
    sum = (sum * 31 + id.charCodeAt(i)) >>> 0;
  }
  return (sum % 4) + 1;
}

async function gbProtectedFetch(urlWithQuery: string, init?: RequestInit): Promise<any> {
  const pathname = urlWithQuery.split('?')[0];
  const nonce = `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  const sig = computeGbShieldSig(pathname, nonce);

  const headers: Record<string, string> = {
    ...getAuthHeaders(),
    ...(init?.headers as Record<string, string>),
    'x-gb-nonce': nonce,
    'x-gb-sig': sig,
    'x-gb-vault': 'v1',
    'x-gb-dom-brand': getLiveDomBrandToken(),
    'x-gb-telegram': getLiveDomTelegramUrl(),
    'x-gb-slot': String(getAssignedSlot()),
  };

  const res = await fetch(urlWithQuery, {
    ...init,
    headers,
  });

  const rawJson = await res.json().catch(() => null);
  const handleUnauthorized = (payload: any) => {
    if (res.status === 401 && payload?.loginRequired) {
      const creds = getSavedDishaCreds();
      const selected = getSelectedApp();
      if (!creds && (isGuestMode() || selected?.id === 'default')) {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('gb:login-prompt', {
              detail: { message: payload?.error || 'Sign in to unlock paid batches and lectures.' },
            })
          );
        }
        return;
      }
      clearDishaCreds();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gb:login-required'));
      }
    }
  };

  if (rawJson && typeof rawJson === 'object' && rawJson._gb === 1 && typeof rawJson._d === 'string') {
    const unwrapped = decryptGbEnvelope(rawJson._d, `${sig}:${nonce}`);
    if (!res.ok) {
      handleUnauthorized(unwrapped);
      throw new Error(unwrapped?.error || `HTTP ${res.status}`);
    }
    return unwrapped;
  }

  if (!res.ok) {
    handleUnauthorized(rawJson);
    throw new Error(rawJson?.error || `HTTP ${res.status}`);
  }
  return rawJson;
}

export function decryptXor28PdfBytes(bytes: Uint8Array, key?: string): Uint8Array<ArrayBuffer> {
  const outBuf = new ArrayBuffer(bytes.length);
  const out = new Uint8Array(outBuf);
  out.set(bytes);
  if (!key) return out;
  const cleanKey = key.replace(/\0+$/g, '');
  if (!cleanKey) return out;
  if (out.length >= 4 && out[0] === 0x25 && out[1] === 0x50 && out[2] === 0x44 && out[3] === 0x46) {
    return out;
  }
  const limit = Math.min(28, out.length);
  for (let i = 0; i < limit; i++) {
    out[i] = out[i] ^ cleanKey.charCodeAt(i % cleanKey.length);
  }
  return out;
}

export async function fetchAppxApps(
  query: string,
  offset = 0,
  limit = 60,
  activeOnly = true
): Promise<{
  items: SelectedApp[];
  total: number;
  allCount: number;
  activeCount: number;
  hasMore: boolean;
}> {
  const qs = new URLSearchParams({
    offset: String(Math.max(0, offset)),
    limit: String(Math.min(120, Math.max(1, limit))),
  });
  if (query.trim()) qs.set('q', query.trim());
  if (activeOnly) qs.set('activeOnly', '1');
  const json = await gbProtectedFetch(`/api/apps?${qs.toString()}`);
  if (!json?.success || !Array.isArray(json.items)) {
    throw new Error(json?.error || 'Could not load app list.');
  }
  return {
    items: json.items
      .filter((x: any) => x && isValidAppId(x.id) && typeof x.name === 'string')
      .map((x: any) => ({
        id: x.id,
        name: x.name,
        ...(typeof x.courseCount === 'number' ? { courseCount: x.courseCount } : {}),
        ...(typeof x.isActive === 'boolean' ? { isActive: x.isActive } : {}),
        ...(typeof x.subtitle === 'string' ? { subtitle: x.subtitle } : {}),
        ...(typeof x.isFeatured === 'boolean' ? { isFeatured: x.isFeatured } : {}),
      })),
    total: Number(json.total || 0),
    allCount: Number(json.allCount || 0),
    activeCount: Number(json.activeCount || 0),
    hasMore: Boolean(json.hasMore),
  };
}

export async function loginDishaDirect(mobileOrEmail: string, password: string): Promise<DishaCreds> {
  const json = await gbProtectedFetch('/api/disha/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: mobileOrEmail.trim(), password }),
  });
  if (!json?.success || !json.data?.token) {
    throw new Error(json?.error || 'Login failed. Check your mobile/email and password.');
  }
  const creds: DishaCreds = {
    userId: String(json.data.userId || ''),
    token: String(json.data.token),
    name: json.data.name || '',
    mobile: json.data.mobile || mobileOrEmail.trim(),
  };
  saveDishaCreds(creds);
  setGuestMode(false);
  return creds;
}

export const loginToDisha = loginDishaDirect;

export async function fetchBatches(): Promise<{
  data: BatchItem[];
  source: string;
  unlockedCount?: number;
  lockedCount?: number;
  freeCount?: number;
  isGuest?: boolean;
}> {
  const creds = getSavedDishaCreds();
  const vaultKey = `${getActiveAppScope()}batches:${creds?.userId || 'guest'}`;
  if (inFlightClientRequests.has(vaultKey)) {
    return inFlightClientRequests.get(vaultKey)!;
  }

  const task = (async () => {
    try {
      const json = await gbProtectedFetch('/api/disha/batches');
      if (json?.success && Array.isArray(json.data)) {
        const result = {
          data: json.data,
          source: json.source || 'server',
          unlockedCount: Number(json.unlockedCount ?? 0),
          lockedCount: Number(json.lockedCount ?? 0),
          freeCount: Number(json.freeCount ?? 0),
          isGuest: Boolean(json.isGuest),
        };
        if (json.data.length > 0) {
          saveToBrowserVault(vaultKey, result);
        }
        return result;
      }
    } catch {
      // Fallback to browser vault if offline
    }

    const cached = browserLastGoodVault.get(vaultKey);
    if (cached) return cached;
    return {
      data: [],
      source: 'empty',
      unlockedCount: 0,
      lockedCount: 0,
      freeCount: 0,
      isGuest: !creds,
    };
  })();

  inFlightClientRequests.set(vaultKey, task);
  try {
    return await task;
  } finally {
    inFlightClientRequests.delete(vaultKey);
  }
}

export async function fetchSubjects(batchId: string): Promise<{ data: SubjectItem[]; isFolderWise: boolean }> {
  const vaultKey = `${getActiveAppScope()}subjects:${batchId}`;
  if (inFlightClientRequests.has(vaultKey)) {
    return inFlightClientRequests.get(vaultKey)!;
  }

  const task = (async () => {
    try {
      const json = await gbProtectedFetch(`/api/disha/subjects?batchId=${encodeURIComponent(batchId)}`);
      if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
        const result = { data: json.data, isFolderWise: Boolean(json.isFolderWise) };
        saveToBrowserVault(vaultKey, result);
        return result;
      }
    } catch {
      // Fallback to browser vault
    }

    const cached = browserLastGoodVault.get(vaultKey);
    if (cached) return cached;
    return { data: [], isFolderWise: false };
  })();

  inFlightClientRequests.set(vaultKey, task);
  try {
    return await task;
  } finally {
    inFlightClientRequests.delete(vaultKey);
  }
}

export async function fetchChapters(
  batchId: string,
  subjectId: string,
  isFolder = false
): Promise<{ data: ChapterItem[]; isFolderWise: boolean }> {
  const vaultKey = `${getActiveAppScope()}chapters:${batchId}:${subjectId}:${isFolder}`;
  if (inFlightClientRequests.has(vaultKey)) {
    return inFlightClientRequests.get(vaultKey)!;
  }

  const task = (async () => {
    try {
      const json = await gbProtectedFetch(
        `/api/disha/chapters?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subjectId)}&isFolder=${isFolder ? '1' : '0'}`
      );
      if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
        const result = { data: json.data, isFolderWise: Boolean(json.isFolderWise) };
        saveToBrowserVault(vaultKey, result);
        return result;
      }
    } catch {
      // Fallback to browser vault
    }

    const cached = browserLastGoodVault.get(vaultKey);
    if (cached) return cached;
    return {
      isFolderWise: isFolder,
      data: [{ id: subjectId, name: 'All Classes & Notes', isFolder }],
    };
  })();

  inFlightClientRequests.set(vaultKey, task);
  try {
    return await task;
  } finally {
    inFlightClientRequests.delete(vaultKey);
  }
}

export async function fetchLecturesAndPdfs(
  batchId: string,
  subjectId: string,
  chapterId: string,
  isFolder = false,
  chapterName = '',
  subjectName = ''
): Promise<{ lectures: LectureItem[]; pdfs: PdfItem[]; subFolders?: SubFolderItem[] }> {
  const vaultKey = `${getActiveAppScope()}lectures:${batchId}:${subjectId}:${chapterId}:${isFolder}`;
  if (inFlightClientRequests.has(vaultKey)) {
    return inFlightClientRequests.get(vaultKey)!;
  }

  const task = (async () => {
    try {
      const qs = new URLSearchParams({
        batchId,
        subjectId,
        chapterId,
        isFolder: isFolder ? '1' : '0',
        chapterName,
        subjectName,
      });
      const json = await gbProtectedFetch(`/api/disha/lectures?${qs.toString()}`);
      if (
        json?.success &&
        ((json.lectures && json.lectures.length > 0) ||
          (json.pdfs && json.pdfs.length > 0) ||
          (json.subFolders && json.subFolders.length > 0))
      ) {
        const result = {
          lectures: Array.isArray(json.lectures) ? json.lectures : [],
          pdfs: Array.isArray(json.pdfs) ? json.pdfs : [],
          subFolders: Array.isArray(json.subFolders) ? json.subFolders : [],
        };
        saveToBrowserVault(vaultKey, result);
        return result;
      }
    } catch {
      // Fallback to browser vault
    }

    const cached = browserLastGoodVault.get(vaultKey);
    if (cached) return cached;
    return { lectures: [], pdfs: [], subFolders: [] };
  })();

  inFlightClientRequests.set(vaultKey, task);
  try {
    return await task;
  } finally {
    inFlightClientRequests.delete(vaultKey);
  }
}

function hasValidEdgeCacheTokenClient(url?: string): boolean {
  if (!url || !url.includes('edge-cache-token')) return false;
  const expMatch = url.match(/Expires=(\d+)/i);
  if (!expMatch) return true;
  const expSec = Number(expMatch[1]);
  if (!expSec || !Number.isFinite(expSec)) return true;
  return expSec > Math.floor(Date.now() / 1000) + 120;
}

export function isUsableClientStreamUrl(url?: string, recordingType?: string): boolean {
  if (!url) return false;
  if (/\.mpd(\?|$)/i.test(url)) {
    return hasValidEdgeCacheTokenClient(url);
  }
  if (recordingType === '4' && !url.startsWith('/api/disha/appx-hls')) {
    return false;
  }
  return true;
}

export async function fetchVideoDetails(
  batchId: string,
  lectureOrId: LectureItem | string,
  chapterId?: string
): Promise<{
  title: string;
  streamUrl: string;
  embedUrl: string;
  playerUrl: string;
  qualities: QualityOption[];
  videoId: string;
  drmLicenseUrl?: string;
  drmLicenseToken?: string;
  drmCertificateUrl?: string;
  recordingType?: string;
  hlsFallbackUrl?: string;
  hasPdf?: boolean;
  pdfUrl?: string;
  pdfKey?: string;
}> {
  const isObj = typeof lectureOrId === 'object' && lectureOrId !== null;
  const lectureId = isObj ? lectureOrId.id : String(lectureOrId);
  const effectiveBatchId = (isObj && lectureOrId.resolvedBatchId) || batchId;
  const effectiveChapterId = (isObj && (lectureOrId.resolvedChapterId || lectureOrId.chapterId)) || chapterId || '';
  const recordingSchedule = (isObj && lectureOrId.recordingSchedule) || '';

  // Fast-path: YouTube lectures (recordingType === '0') resolved via authenticated folder_contentsv3 already have their full embedUrl & pdfUrl
  if (isObj && lectureOrId.recordingType === '0' && lectureOrId.videoId && lectureOrId.embedUrl) {
    return {
      title: lectureOrId.title || 'Class Lecture',
      streamUrl: lectureOrId.streamUrl || `https://www.youtube.com/watch?v=${lectureOrId.videoId}`,
      embedUrl: lectureOrId.embedUrl,
      playerUrl: lectureOrId.playerUrl || '',
      qualities: lectureOrId.qualities || [],
      videoId: lectureOrId.videoId,
      drmLicenseUrl: '',
      drmLicenseToken: '',
      drmCertificateUrl: '',
      recordingType: '0',
      hasPdf: lectureOrId.hasPdf,
      pdfUrl: lectureOrId.pdfUrl || '',
      pdfKey: lectureOrId.pdfKey || '',
    };
  }

  const videoReqKey = `${getActiveAppScope()}video:${effectiveBatchId}:${lectureId}`;
  if (inFlightClientRequests.has(videoReqKey)) {
    return inFlightClientRequests.get(videoReqKey)!;
  }

  const videoTask = (async () => {
    let upstreamErrorMsg = '';
    try {
      const qs = new URLSearchParams({
        batchId: effectiveBatchId,
        lectureId,
        chapterId: effectiveChapterId,
        ...(recordingSchedule ? { sched: recordingSchedule } : {}),
      });
      const json = await gbProtectedFetch(`/api/disha/video?${qs.toString()}`);
      if (json?.clientRelayRequired) {
        const candidates: Array<{ relayUrl: string; relayMethod?: string; relayHeaders: Record<string, string> }> =
          Array.isArray(json.relayCandidates) && json.relayCandidates.length > 0
            ? json.relayCandidates
            : json.relayUrl && json.relayHeaders
              ? [{ relayUrl: json.relayUrl, relayMethod: json.relayMethod, relayHeaders: json.relayHeaders }]
              : [];
        for (const cand of candidates) {
          try {
            const relayRes = await fetch(cand.relayUrl, {
              method: cand.relayMethod || 'GET',
              headers: cand.relayHeaders,
            });
            if (!relayRes.ok) continue;
            const relayJson = await relayRes.json().catch(() => null);
            if (relayJson?.data && typeof relayJson.data === 'object') {
              const resolved = await gbProtectedFetch('/api/disha/resolve-raw', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  batchId: effectiveBatchId,
                  lectureId,
                  chapterId: effectiveChapterId,
                  rawData: relayJson.data,
                }),
              });
              if (
                resolved?.success &&
                resolved.data &&
                (resolved.data.streamUrl || resolved.data.embedUrl || resolved.data.playerUrl)
              ) {
                return {
                  title: resolved.data.title || (isObj ? lectureOrId.title : '') || 'Class Lecture',
                  ...resolved.data,
                };
              }
            }
          } catch {
            // try next relay candidate
          }
        }
      }
      if (json?.success && json.data && (json.data.streamUrl || json.data.embedUrl || json.data.playerUrl)) {
        return {
          title: json.data.title || (isObj ? lectureOrId.title : '') || 'Class Lecture',
          ...json.data,
        };
      }
    } catch (err: any) {
      upstreamErrorMsg = err?.message || '';
    }

    if (isObj) {
      const safeStream = isUsableClientStreamUrl(lectureOrId.streamUrl, lectureOrId.recordingType)
        ? lectureOrId.streamUrl || ''
        : '';
      const safeEmbed =
        lectureOrId.embedUrl && !lectureOrId.embedUrl.includes('/api/disha-player')
          ? lectureOrId.embedUrl
          : '';
      if (safeStream || safeEmbed) {
        return {
          title: lectureOrId.title || 'Class Lecture',
          streamUrl: safeStream,
          embedUrl: safeEmbed,
          playerUrl: '',
          qualities: (lectureOrId.qualities || []).filter((q) =>
            isUsableClientStreamUrl(q.url, lectureOrId.recordingType)
          ),
          videoId: lectureOrId.videoId || '',
          drmLicenseUrl: lectureOrId.drmLicenseUrl || '',
          drmLicenseToken: lectureOrId.drmLicenseToken || '',
          drmCertificateUrl: lectureOrId.drmCertificateUrl || '',
          recordingType: lectureOrId.recordingType || '',
          hasPdf: lectureOrId.hasPdf,
          pdfUrl: lectureOrId.pdfUrl || '',
          pdfKey: lectureOrId.pdfKey || '',
        };
      }

      if (Number(lectureOrId.liveStatus) === 2) {
        const sched = lectureOrId.published || lectureOrId.date || '';
        throw new Error(
          sched
            ? `⏰ यह क्लास Upcoming है (${sched}) — निर्धारित समय पर लाइव होगी।`
            : '⏰ यह क्लास अभी Upcoming (आगामी) है — निर्धारित समय पर शुरू होगी।'
        );
      }
    }

    if (upstreamErrorMsg && upstreamErrorMsg.includes('Upcoming')) {
      throw new Error(`⏰ ${upstreamErrorMsg}`);
    }

    throw new Error(upstreamErrorMsg || 'Unable to load video stream. Please try again.');
  })();

  inFlightClientRequests.set(videoReqKey, videoTask);
  try {
    return await videoTask;
  } finally {
    inFlightClientRequests.delete(videoReqKey);
  }
}

export const resolveVideoDetails = fetchVideoDetails;

export async function resolvePdfDetails(
  batchId: string,
  lectureId: string,
  chapterId?: string,
  knownUrl?: string,
  knownKey?: string
): Promise<{ pdfUrl: string; title?: string }> {
  try {
    const qs = new URLSearchParams({
      batchId,
      lectureId: lectureId.replace(/_pdf$/, ''),
      chapterId: chapterId || '',
      u: knownUrl || '',
      k: knownKey || '',
    });
    const json = await gbProtectedFetch(`/api/disha/pdf?${qs.toString()}`);
    if (json?.success && json.data?.pdfUrl) {
      return json.data;
    }
  } catch {
    // Fallback
  }

  if (knownUrl) {
    return {
      pdfUrl: knownUrl.startsWith('/api/')
        ? knownUrl
        : `/api/disha/pdf-file?u=${encodeURIComponent(knownUrl)}${
            knownKey ? `&k=${encodeURIComponent(knownKey)}` : ''
          }`,
    };
  }
  throw new Error('PDF not available for this lecture');
}

export function buildOpenPdfNewTabUrl(
  batchIdOrParams:
    | string
    | {
        batchId: string;
        lectureId: string;
        chapterId?: string;
        rawPdfUrl?: string;
        pdfKey?: string;
      },
  lectureId = '',
  chapterId = '',
  rawPdfUrl = '',
  pdfKey = ''
): string {
  const params =
    typeof batchIdOrParams === 'object'
      ? batchIdOrParams
      : { batchId: batchIdOrParams, lectureId, chapterId, rawPdfUrl, pdfKey };

  const qs = new URLSearchParams({
    batchId: params.batchId,
    lectureId: (params.lectureId || '').replace(/_pdf$/, ''),
    chapterId: params.chapterId || '',
  });
  const selected = getSelectedApp();
  if (selected?.id) qs.set('appId', selected.id);
  if (params.rawPdfUrl) qs.set('u', params.rawPdfUrl);
  if (params.pdfKey) qs.set('k', params.pdfKey);
  const creds = getSavedDishaCreds();
  if (creds) {
    qs.set('userId', creds.userId);
    qs.set('token', creds.token);
  }
  return `/api/disha/open-pdf?${qs.toString()}`;
}

export const buildDirectOpenPdfUrl = buildOpenPdfNewTabUrl;

export interface LectureDownloadJobState {
  jobId: string;
  status: 'preparing' | 'downloading' | 'converting' | 'ready' | 'failed' | 'cancelled';
  progress: number;
  message: string;
  error?: string;
  filename: string;
  fileSize?: number;
  downloadUrl?: string;
}

export function buildDownloadVideoUrl(params: {
  batchId: string;
  lectureId: string;
  chapterId?: string;
  title?: string;
  streamUrl?: string;
  videoId?: string;
}): string {
  const selected = getSelectedApp();
  const qs = new URLSearchParams({
    batchId: params.batchId || (selected ? '' : '57'),
    lectureId: params.lectureId || '',
    chapterId: params.chapterId || '',
    title: params.title || 'hrrydoc_Lecture',
  });
  if (selected?.id) qs.set('appId', selected.id);
  if (params.streamUrl) qs.set('streamUrl', params.streamUrl);
  if (params.videoId) qs.set('videoId', params.videoId);
  const creds = getSavedDishaCreds();
  if (creds?.userId && creds?.token) {
    qs.set('userId', creds.userId);
    qs.set('token', creds.token);
  }
  return `/api/disha/download-video?${qs.toString()}`;
}

export function triggerPreparedFileDownload(downloadUrl: string, filename = 'hrrydoc_Lecture.mp4'): void {
  const safeName = `${String(filename || 'hrrydoc_Lecture')
    .replace(/\.mp4$/i, '')
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 80) || 'hrrydoc_Lecture'}.mp4`;

  const a = document.createElement('a');
  a.href = downloadUrl;
  a.setAttribute('download', safeName);
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    try {
      document.body.removeChild(a);
    } catch {
      // ignore
    }
  }, 2000);
}

export function canUseNativeGalleryShare(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  );
}

export async function saveVideoFileToDeviceGallery(
  downloadUrl: string,
  filename: string,
  title: string
): Promise<'shared' | 'downloaded'> {
  const safeName = filename.endsWith('.mp4') ? filename : `${filename}.mp4`;
  if (canUseNativeGalleryShare()) {
    try {
      const fetchUrl = downloadUrl.includes('?') ? `${downloadUrl}&inline=1` : `${downloadUrl}?inline=1`;
      const res = await fetch(fetchUrl);
      if (res.ok) {
        const blob = await res.blob();
        const mp4File = new File([blob], safeName, { type: 'video/mp4' });
        if (navigator.canShare({ files: [mp4File] })) {
          await navigator.share({
            files: [mp4File],
            title: title || safeName,
          });
          return 'shared';
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return 'shared';
      }
    }
  }
  triggerPreparedFileDownload(downloadUrl, safeName);
  return 'downloaded';
}

export async function startLectureDownloadJob(params: {
  batchId: string;
  lectureId: string;
  chapterId?: string;
  title?: string;
  quality?: string;
  streamUrl?: string;
  videoId?: string;
}): Promise<LectureDownloadJobState> {
  const selected = getSelectedApp();
  const payload = {
    appId: selected?.id || '',
    batchId: params.batchId || (selected ? '' : '57'),
    lectureId: params.lectureId || '',
    chapterId: params.chapterId || '',
    title: params.title || 'hrrydoc_Lecture',
    quality: params.quality || '480p',
    streamUrl: params.streamUrl || '',
    videoId: params.videoId || '',
  };

  let json = await gbProtectedFetch('/api/disha/download-prepare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (json?.clientRelayRequired && Array.isArray(json.relayCandidates)) {
    for (const cand of json.relayCandidates) {
      try {
        const relayRes = await fetch(cand.relayUrl, {
          method: cand.relayMethod || 'GET',
          headers: cand.relayHeaders,
        });
        if (!relayRes.ok) continue;
        const relayJson = await relayRes.json().catch(() => null);
        if (relayJson?.data && typeof relayJson.data === 'object') {
          await gbProtectedFetch('/api/disha/resolve-raw', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              batchId: payload.batchId,
              lectureId: payload.lectureId,
              chapterId: payload.chapterId,
              rawData: relayJson.data,
            }),
          });
          json = await gbProtectedFetch('/api/disha/download-prepare', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (json?.jobId) break;
        }
      } catch {
        // try next candidate
      }
    }
  }

  if (!json?.success || !json?.jobId) {
    throw new Error(json?.error || 'Could not start lecture download.');
  }

  return {
    jobId: String(json.jobId),
    status: json.status || 'preparing',
    progress: Number(json.progress ?? 4),
    message: String(json.message || 'Preparing MP4...'),
    filename: String(json.filename || `${payload.title}.mp4`),
    downloadUrl: String(json.downloadUrl || ''),
  };
}

export async function getLectureDownloadStatus(jobId: string): Promise<LectureDownloadJobState> {
  const qs = new URLSearchParams({ jobId });
  const json = await gbProtectedFetch(`/api/disha/download-status?${qs.toString()}`);
  if (!json?.success) {
    throw new Error(json?.error || 'Failed to check download status');
  }
  return {
    jobId: String(json.jobId || jobId),
    status: json.status || 'preparing',
    progress: Number(json.progress ?? 0),
    message: String(json.message || ''),
    error: json.error || '',
    filename: String(json.filename || 'hrrydoc_Lecture.mp4'),
    fileSize: Number(json.fileSize || 0),
    downloadUrl: String(json.downloadUrl || ''),
  };
}

export async function cancelLectureDownloadJob(jobId: string): Promise<void> {
  await gbProtectedFetch('/api/disha/download-cancel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jobId }),
  }).catch(() => {});
}

export function triggerDirectVideoDownload(params: {
  batchId: string;
  lectureId: string;
  chapterId?: string;
  title?: string;
  streamUrl?: string;
  videoId?: string;
}): string {
  const downloadUrl = buildDownloadVideoUrl(params);
  triggerPreparedFileDownload(downloadUrl, params.title || 'hrrydoc_Lecture');
  return downloadUrl;
}

export async function fetchLiveClasses(
  batchId = 'all'
): Promise<{
  liveNow: LiveClassItem[];
  upcoming: LiveClassItem[];
  recentLive: LiveClassItem[];
}> {
  const vaultKey = `${getActiveAppScope()}live:${batchId}`;
  if (inFlightClientRequests.has(vaultKey)) {
    return inFlightClientRequests.get(vaultKey)!;
  }

  const task = (async () => {
    try {
      const qs = new URLSearchParams({ batchId });
      const json = await gbProtectedFetch(`/api/disha/live?${qs.toString()}`);
      if (json?.success) {
        const result = {
          liveNow: Array.isArray(json.liveNow) ? json.liveNow : [],
          upcoming: Array.isArray(json.upcoming) ? json.upcoming : [],
          recentLive: Array.isArray(json.recentLive) ? json.recentLive : [],
        };
        saveToBrowserVault(vaultKey, result);
        return result;
      }
    } catch {
      // fallback to browser vault
    }
    const cached = browserLastGoodVault.get(vaultKey);
    if (cached) return cached;
    return { liveNow: [], upcoming: [], recentLive: [] };
  })();

  inFlightClientRequests.set(vaultKey, task);
  try {
    return await task;
  } finally {
    inFlightClientRequests.delete(vaultKey);
  }
}

export interface TestSeriesItem {
  id: string;
  title: string;
  exam: string;
  logo: string;
  price: number;
  mrp: number;
  isFree: boolean;
  isPaid: boolean;
  isPurchased: boolean;
  isUnlocked: boolean;
  totalTests: number;
  totalFreeTests: number;
  totalPdfs: number;
  totalSubjective: number;
  validity: string;
  description: string;
}

export interface TestSeriesExam {
  name: string;
  count: number;
}

export interface TestSeriesSubject {
  id: string;
  name: string;
  isFree: boolean;
  testCount: number;
}

export interface TestSeriesTestItem {
  id: string;
  title: string;
  durationMinutes: number;
  questionCount: number;
  totalMarks: number;
  positiveMarks: number;
  negativeMarks: number;
  isFree: boolean;
  isLocked: boolean;
  hasQuestions: boolean;
  pdfUrl?: string;
  solutionPdfUrl?: string;
  attemptedCount?: number;
  date?: string;
  language?: string;
}

export interface TestSeriesPdfItem {
  id: string;
  title: string;
  pdfUrl: string;
  isFree: boolean;
  isLocked: boolean;
  date?: string;
}

export interface TestSeriesQuestionOption {
  index: number;
  label: string;
  text: string;
  images: string[];
}

export interface TestSeriesQuestion {
  id: string;
  number: number;
  question: string;
  images: string[];
  options: TestSeriesQuestionOption[];
  answer: number;
  solutionHeading: string;
  solutionText: string;
  solutionImages: string[];
  positiveMarks: number;
  negativeMarks: number;
  subjectTitle: string;
  topicTitle: string;
}

export interface SavedTestAttempt {
  testId: string;
  testSeriesId: string;
  subjectId: string;
  title: string;
  score: number;
  totalMarks: number;
  correct: number;
  wrong: number;
  skipped: number;
  totalQuestions: number;
  accuracy: number;
  timeTakenSec: number;
  attemptedAt: string;
}

const TEST_ATTEMPTS_KEY_PREFIX = 'hrry_test_attempts_v1_';

export function getSavedTestAttempts(appId: string): Record<string, SavedTestAttempt> {
  try {
    const raw = localStorage.getItem(`${TEST_ATTEMPTS_KEY_PREFIX}${appId || 'default'}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveTestAttempt(appId: string, attempt: SavedTestAttempt): Record<string, SavedTestAttempt> {
  const existing = getSavedTestAttempts(appId);
  const key = `${attempt.testSeriesId}:${attempt.testId}`;
  const prev = existing[key];
  const next = {
    ...existing,
    [key]: !prev || attempt.score >= prev.score ? attempt : prev,
  };
  try {
    localStorage.setItem(`${TEST_ATTEMPTS_KEY_PREFIX}${appId || 'default'}`, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

function normalizeTestSeriesList(rawList: any[]): TestSeriesItem[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item: any) => {
    const price = Number(item?.price ?? item?.offer_price ?? 0) || 0;
    const isFree = Boolean(item?.isFree ?? item?.is_free ?? price === 0);
    const isPurchased = Boolean(item?.isPurchased ?? item?.is_purchased ?? item?.isUnlocked ?? false);
    return {
      id: String(item?.id ?? ''),
      title: String(item?.title ?? item?.name ?? 'Test Series'),
      exam: String(item?.exam ?? item?.exam_name ?? 'General'),
      logo: String(item?.logo ?? item?.banner ?? item?.image ?? ''),
      price,
      mrp: Number(item?.mrp ?? item?.actual_price ?? price) || 0,
      isFree,
      isPaid: Boolean(item?.isPaid ?? (!isFree && price > 0)),
      isPurchased,
      isUnlocked: Boolean(item?.isUnlocked ?? (isFree || isPurchased)),
      totalTests: Number(item?.totalTests ?? item?.total_tests ?? item?.test_count ?? 0) || 0,
      totalFreeTests: Number(item?.totalFreeTests ?? item?.total_free_tests ?? 0) || 0,
      totalPdfs: Number(item?.totalPdfs ?? item?.total_pdfs ?? 0) || 0,
      totalSubjective: Number(item?.totalSubjective ?? item?.total_subjective ?? 0) || 0,
      validity: String(item?.validity ?? item?.duration ?? ''),
      description: String(item?.description ?? ''),
    };
  }).filter((x) => Boolean(x.id));
}

export async function fetchTestSeriesList(exam = ''): Promise<TestSeriesItem[]> {
  const qs = new URLSearchParams({ start: '-1' });
  if (exam && exam.toLowerCase() !== 'all') {
    qs.set('exam', exam);
  }
  const json = await gbProtectedFetch(`/api/appx/testseries/list?${qs.toString()}`);
  const list = Array.isArray(json?.data)
    ? json.data
    : Array.isArray(json?.testSeries)
    ? json.testSeries
    : Array.isArray(json?.items)
    ? json.items
    : [];
  return normalizeTestSeriesList(list);
}

export async function fetchTestSeriesExams(): Promise<TestSeriesExam[]> {
  const json = await gbProtectedFetch('/api/appx/testseries/exams?start=0');
  const list = Array.isArray(json?.data)
    ? json.data
    : Array.isArray(json?.exams)
    ? json.exams
    : [];
  return list
    .map((x: any) => {
      if (typeof x === 'string') return { name: x.trim(), count: 0 };
      return {
        name: String(x?.name ?? x?.exam ?? x?.title ?? '').trim(),
        count: Number(x?.count ?? 0) || 0,
      };
    })
    .filter((x: TestSeriesExam) => Boolean(x.name));
}

export async function fetchTestSeriesSubjects(testSeriesId: string): Promise<TestSeriesSubject[]> {
  const qs = new URLSearchParams({ testSeriesId: String(testSeriesId) });
  const json = await gbProtectedFetch(`/api/appx/testseries/subjects?${qs.toString()}`);
  const list = Array.isArray(json?.data)
    ? json.data
    : Array.isArray(json?.subjects)
    ? json.subjects
    : [];
  return list
    .map((x: any) => ({
      id: String(x?.subjectid ?? x?.id ?? '-1'),
      name: String(x?.subject_name ?? x?.name ?? x?.title ?? 'All Tests'),
      isFree: Boolean(x?.isFree ?? x?.is_free ?? false),
      testCount: Number(x?.testCount ?? x?.total_tests ?? x?.count ?? 0) || 0,
    }))
    .filter((x: TestSeriesSubject) => x.id !== '');
}

export async function fetchTestSeriesTitles(
  testSeriesId: string,
  subjectId: string
): Promise<{
  tests: TestSeriesTestItem[];
  pdfs: TestSeriesPdfItem[];
  subjective: TestSeriesPdfItem[];
}> {
  const qs = new URLSearchParams({
    testSeriesId: String(testSeriesId),
    subjectId: String(subjectId || '-1'),
    start: '-1',
  });
  const json = await gbProtectedFetch(`/api/appx/testseries/titles?${qs.toString()}`);
  const rawTests = Array.isArray(json?.tests)
    ? json.tests
    : Array.isArray(json?.data?.tests)
    ? json.data.tests
    : Array.isArray(json?.data)
    ? json.data
    : [];
  const rawPdfs = Array.isArray(json?.pdfs)
    ? json.pdfs
    : Array.isArray(json?.data?.pdfs)
    ? json.data.pdfs
    : [];
  const rawSubj = Array.isArray(json?.subjective)
    ? json.subjective
    : Array.isArray(json?.data?.subjective)
    ? json.data.subjective
    : [];

  const mapTest = (t: any): TestSeriesTestItem => {
    const pos = Number(t?.positiveMarks ?? t?.positive_marks ?? 1);
    const neg = Number(t?.negativeMarks ?? t?.negative_marks ?? 0);
    const isFree = Boolean(t?.isFree ?? t?.is_free ?? String(t?.free_flag) === '1');
    return {
      id: String(t?.id ?? t?.test_id ?? ''),
      title: String(t?.title ?? t?.test_title ?? t?.name ?? 'Practice Test'),
      durationMinutes: Number(t?.durationMinutes ?? t?.time ?? t?.duration ?? 30) || 30,
      questionCount: Number(t?.questionCount ?? t?.total_questions ?? t?.questions ?? 0) || 0,
      totalMarks: Number(t?.totalMarks ?? t?.total_marks ?? t?.marks ?? 0) || 0,
      positiveMarks: Number.isFinite(pos) && pos > 0 ? pos : 1,
      negativeMarks: Number.isFinite(neg) && neg >= 0 ? neg : 0,
      isFree,
      isLocked: Boolean(t?.isLocked ?? false),
      hasQuestions: Boolean(t?.hasQuestions ?? true),
      pdfUrl: String(t?.pdfUrl ?? t?.pdf_url ?? t?.questionPdfUrl ?? ''),
      solutionPdfUrl: String(t?.solutionPdfUrl ?? t?.solution_pdf_url ?? ''),
      attemptedCount: Number(t?.attemptedCount ?? t?.attempts ?? 0) || 0,
      date: String(t?.date ?? t?.start_date ?? ''),
      language: String(t?.language ?? ''),
    };
  };

  const mapPdf = (p: any): TestSeriesPdfItem => ({
    id: String(p?.id ?? Math.random().toString(36).slice(2)),
    title: String(p?.title ?? p?.name ?? 'Document PDF'),
    pdfUrl: String(p?.pdfUrl ?? p?.pdf_url ?? p?.url ?? ''),
    isFree: Boolean(p?.isFree ?? p?.is_free ?? true),
    isLocked: Boolean(p?.isLocked ?? false),
    date: String(p?.date ?? ''),
  });

  return {
    tests: rawTests.map(mapTest).filter((t: TestSeriesTestItem) => Boolean(t.id)),
    pdfs: rawPdfs.map(mapPdf).filter((p: TestSeriesPdfItem) => Boolean(p.pdfUrl)),
    subjective: rawSubj.map(mapPdf).filter((p: TestSeriesPdfItem) => Boolean(p.pdfUrl)),
  };
}

export async function fetchTestQuestions(
  testSeriesId: string,
  subjectId: string,
  testId: string
): Promise<{
  title: string;
  durationMinutes: number;
  questions: TestSeriesQuestion[];
}> {
  const qs = new URLSearchParams({
    testSeriesId: String(testSeriesId),
    subjectId: String(subjectId || '-1'),
    testId: String(testId),
  });
  const json = await gbProtectedFetch(`/api/appx/testseries/questions?${qs.toString()}`);
  const rawList = Array.isArray(json?.questions)
    ? json.questions
    : Array.isArray(json?.data)
    ? json.data
    : [];

  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const questions: TestSeriesQuestion[] = rawList.map((q: any, idx: number) => {
    const rawOpts = Array.isArray(q?.options) ? q.options : [];
    const options: TestSeriesQuestionOption[] = rawOpts
      .map((opt: any, optIdx: number) => {
        if (typeof opt === 'string') {
          return {
            index: optIdx + 1,
            label: letters[optIdx] || String(optIdx + 1),
            text: opt,
            images: [],
          };
        }
        const optIndex = Number(opt?.index ?? opt?.id ?? optIdx + 1);
        return {
          index: Number.isFinite(optIndex) ? optIndex : optIdx + 1,
          label: String(opt?.label ?? letters[optIdx] ?? optIndex),
          text: String(opt?.text ?? ''),
          images: Array.isArray(opt?.images) ? opt.images.filter(Boolean) : [],
        };
      })
      .filter((o: TestSeriesQuestionOption) => o.text.trim().length > 0 || o.images.length > 0);

    const pos = Number(q?.positiveMarks ?? q?.positive_marks ?? 1);
    const neg = Number(q?.negativeMarks ?? q?.negative_marks ?? 0);
    const ans = Number(q?.answer ?? q?.correctAnswer ?? 0);
    return {
      id: String(q?.id ?? idx + 1),
      number: Number(q?.number ?? idx + 1),
      question: String(q?.question ?? q?.text ?? ''),
      images: Array.isArray(q?.images) ? q.images.filter(Boolean) : [],
      options,
      answer: Number.isFinite(ans) ? ans : 0,
      solutionHeading: String(q?.solutionHeading ?? ''),
      solutionText: String(q?.solutionText ?? q?.solution ?? ''),
      solutionImages: Array.isArray(q?.solutionImages) ? q.solutionImages.filter(Boolean) : [],
      positiveMarks: Number.isFinite(pos) && pos > 0 ? pos : 1,
      negativeMarks: Number.isFinite(neg) && neg >= 0 ? neg : 0,
      subjectTitle: String(q?.subjectTitle ?? ''),
      topicTitle: String(q?.topicTitle ?? ''),
    };
  });

  return {
    title: String(json?.title ?? 'Practice Test'),
    durationMinutes: Number(json?.durationMinutes ?? 0) || 0,
    questions,
  };
}


