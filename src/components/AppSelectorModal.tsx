import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Heart,
  Loader2,
  Megaphone,
  RefreshCw,
  Search,
  Send,
  X,
} from 'lucide-react';
import {
  GB_IMMUTABLE_TELEGRAM_URL,
  SelectedApp,
  fetchAppxApps,
  getSavedFavoriteApps,
  saveFavoriteApps,
  saveSelectedApp,
} from '../lib/dishaApi';

interface AppSelectorModalProps {
  logoUrl: string;
  onSelectApp: (app: SelectedApp) => void;
}

const PAGE_SIZE = 48;

const EMBLEM_STYLES = [
  'bg-[#eff6ff] text-[#2563eb] border-[#bfdbfe]',
  'bg-[#ecfdf5] text-[#059669] border-[#a7f3d0]',
  'bg-[#eef2ff] text-[#4f46e5] border-[#c7d2fe]',
  'bg-[#f0fdfa] text-[#0d9488] border-[#99f6e4]',
  'bg-[#fdf2f8] text-[#db2777] border-[#fbcfe8]',
  'bg-[#fffbeb] text-[#d97706] border-[#fde68a]',
];

function getAppInitials(name: string): string {
  const words = String(name || '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'A';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function getEmblemStyle(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return EMBLEM_STYLES[hash % EMBLEM_STYLES.length];
}

function getAppSubtitle(app: SelectedApp): string {
  if (app.subtitle) return app.subtitle;
  const count = Number(app.courseCount || 0);
  if (count > 0) {
    return `${count.toLocaleString()} ${count === 1 ? 'course' : 'courses'} · Ready to open`;
  }
  if (app.isActive) return 'Verified learning platform';
  return 'Limited availability';
}

type DirectoryTab = 'all' | 'active' | 'saved';

export const AppSelectorModal: React.FC<AppSelectorModalProps> = ({
  logoUrl,
  onSelectApp,
}) => {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [tab, setTab] = useState<DirectoryTab>('all');
  const [apps, setApps] = useState<SelectedApp[]>([]);
  const [quickChips, setQuickChips] = useState<SelectedApp[]>([]);
  const [savedApps, setSavedApps] = useState<SelectedApp[]>(() => getSavedFavoriteApps());
  const [total, setTotal] = useState(0);
  const [allCount, setAllCount] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqIdRef = useRef(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 180);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const loadApps = useCallback(
    async (q: string, offset: number, append: boolean, onlyActive: boolean) => {
      const myReqId = ++reqIdRef.current;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await fetchAppxApps(q, offset, PAGE_SIZE, onlyActive);
        if (myReqId !== reqIdRef.current) return;
        setApps((prev) => (append ? [...prev, ...res.items] : res.items));
        setTotal(res.total);
        setAllCount(res.allCount);
        setActiveCount(res.activeCount);
        setHasMore(res.hasMore);
        setError(null);
        if (!q && offset === 0 && !onlyActive && res.items.length > 0) {
          setQuickChips(res.items.slice(0, 10));
        }
      } catch (err: any) {
        if (myReqId !== reqIdRef.current) return;
        setError(err?.message || 'Unable to load app directory. Please try again.');
      } finally {
        if (myReqId === reqIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (tab === 'saved') {
      setLoading(false);
      setError(null);
      return;
    }
    loadApps(debouncedQuery, 0, false, tab === 'active');
  }, [debouncedQuery, tab, loadApps]);

  const handleChoose = (app: SelectedApp) => {
    saveSelectedApp(app);
    onSelectApp(app);
  };

  const toggleSavedApp = (app: SelectedApp, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedApps((prev) => {
      const exists = prev.some((item) => item.id === app.id);
      const next = exists ? prev.filter((item) => item.id !== app.id) : [app, ...prev];
      saveFavoriteApps(next);
      return next;
    });
  };

  const isSavedApp = (id: string) => savedApps.some((item) => item.id === id);

  const visibleSavedApps = savedApps.filter((app) =>
    !debouncedQuery || app.name.toLowerCase().includes(debouncedQuery.toLowerCase())
  );

  const displayedApps = tab === 'saved' ? visibleSavedApps : apps;

  return (
    <div
      className="min-h-dvh w-full text-[#0f172a] relative overflow-x-hidden"
      style={{
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
        background:
          'radial-gradient(ellipse 90% 42% at 50% 0%, #eff6ff 0%, #f8fafc 46%, #ffffff 100%)',
      }}
    >
      {/* Top Sticky Frosted White Header */}
      <header className="sticky top-0 z-30 h-15 w-full bg-white/88 backdrop-blur-md border-b border-slate-200 shadow-[0_1px_8px_rgba(15,23,42,0.03)]">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={logoUrl}
              alt="hrrydoc"
              className="w-8.5 h-8.5 rounded-full object-cover border border-slate-200 shrink-0"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
            <span
              data-gb-brand="1"
              className="text-[16px] font-extrabold tracking-[-0.02em] text-slate-900 whitespace-nowrap"
            >
              hrrydoc
            </span>
          </div>

          {allCount > 0 && (
            <span className="text-[12px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-3 py-1 rounded-full tabular-nums whitespace-nowrap">
              {allCount.toLocaleString()} apps
            </span>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-7 pb-14">
        {/* Hero Brand Block */}
        <section className="flex flex-col items-center text-center mb-6">
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center mb-4">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-blue-100 via-indigo-50 to-white border border-blue-200/70 shadow-[0_12px_32px_rgba(37,99,235,0.14)]" />
            <img
              src={logoUrl}
              alt="hrrydoc"
              className="w-20 h-20 sm:w-23 sm:h-23 rounded-full object-cover border-2 border-white shadow-sm relative z-10"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>

          <p className="text-[10.5px] font-bold tracking-[0.28em] text-slate-500 uppercase mb-1.5">
            LEARN · PRACTICE · SUCCEED
          </p>
          <h1 className="text-[29px] sm:text-[36px] font-black tracking-[-0.03em] leading-tight text-slate-900">
            hrry<span className="text-blue-600">doc</span>
          </h1>
          <p className="mt-1.5 max-w-md text-[14px] text-slate-500 leading-relaxed font-medium">
            {allCount > 0 ? `${allCount.toLocaleString()}+` : '2,400+'} coaching institutes — pick your app to open courses &amp; test series.
          </p>
        </section>

        {/* Official Updates Strip */}
        <section className="max-w-2xl mx-auto mb-5 rounded-2xl bg-white border border-slate-200 shadow-[0_2px_12px_rgba(15,23,42,0.04)] p-3.5 sm:px-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-extrabold text-slate-900 leading-tight">
                Official Updates
              </div>
              <div className="text-[12px] text-slate-500 mt-0.5 truncate">
                Daily PDFs, batches &amp; test series updates on Telegram
              </div>
            </div>
          </div>

          <a
            href={GB_IMMUTABLE_TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[12.5px] font-bold shadow-[0_4px_12px_rgba(37,99,235,0.25)] transition-colors whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Telegram</span>
          </a>
        </section>

        {/* Quick-Pick Horizontal App Chips */}
        {quickChips.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {quickChips.map((chip) => (
              <button
                key={`chip-${chip.id}`}
                type="button"
                onClick={() => handleChoose(chip)}
                className="shrink-0 inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-300 shadow-[0_1px_4px_rgba(15,23,42,0.03)] text-[12.5px] font-semibold text-slate-700 hover:text-slate-900 transition-all cursor-pointer whitespace-nowrap"
              >
                <span
                  className={`w-6 h-6 rounded-full border text-[10px] font-extrabold flex items-center justify-center shrink-0 ${getEmblemStyle(
                    chip.name
                  )}`}
                >
                  {getAppInitials(chip.name)}
                </span>
                <span>{chip.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* Premium Crisp White Search Bar */}
        <div className="relative mb-3.5">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${allCount > 0 ? `${allCount.toLocaleString()}+` : '2,400+'} coaching apps (e.g. Disha Online Classes)...`}
            aria-label="Search app name"
            className="w-full h-13 pl-12 pr-11 rounded-2xl bg-white border border-slate-200 shadow-[0_2px_12px_rgba(15,23,42,0.04)] text-[14.5px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Tabs: All Apps | Active | Saved */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 mb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-bold border transition-all tabular-nums cursor-pointer whitespace-nowrap ${
              tab === 'all'
                ? 'bg-slate-900 border-slate-900 text-white shadow-[0_4px_12px_rgba(15,23,42,0.14)]'
                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            All Apps{allCount > 0 ? ` (${allCount.toLocaleString()})` : ''}
          </button>

          <button
            type="button"
            onClick={() => setTab('active')}
            className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-bold border transition-all tabular-nums cursor-pointer whitespace-nowrap ${
              tab === 'active'
                ? 'bg-slate-900 border-slate-900 text-white shadow-[0_4px_12px_rgba(15,23,42,0.14)]'
                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            Active{activeCount > 0 ? ` (${activeCount.toLocaleString()})` : ''}
          </button>

          <button
            type="button"
            onClick={() => setTab('saved')}
            className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-bold border transition-all tabular-nums cursor-pointer whitespace-nowrap ${
              tab === 'saved'
                ? 'bg-slate-900 border-slate-900 text-white shadow-[0_4px_12px_rgba(15,23,42,0.14)]'
                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${tab === 'saved' ? 'text-rose-400 fill-rose-400' : 'text-rose-500'}`} />
            <span>Saved ({savedApps.length})</span>
          </button>
        </div>

        {/* App Cards List */}
        {loading && tab !== 'saved' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[74px] rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center gap-3.5 animate-pulse"
              >
                <div className="w-11 h-11 rounded-full bg-slate-100 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 rounded bg-slate-200/80" />
                  <div className="h-2.5 w-1/2 rounded bg-slate-100" />
                </div>
                <div className="w-16 h-9 rounded-xl bg-slate-100 shrink-0" />
              </div>
            ))}
          </div>
        ) : error && tab !== 'saved' ? (
          <div className="max-w-md mx-auto rounded-2xl bg-white border border-rose-200 p-8 text-center shadow-sm">
            <p className="text-[14px] font-semibold text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => loadApps(debouncedQuery, 0, false, tab === 'active')}
              className="mt-4 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-[13.5px] font-bold hover:bg-blue-600 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        ) : displayedApps.length === 0 ? (
          <div className="max-w-md mx-auto rounded-2xl bg-white border border-dashed border-slate-300 p-8 text-center">
            <p className="text-[15px] font-bold text-slate-900">
              {tab === 'saved'
                ? 'No saved apps yet'
                : `No app found for "${debouncedQuery}"`}
            </p>
            <p className="mt-1.5 text-[13px] text-slate-500">
              {tab === 'saved'
                ? 'Tap the heart icon on any coaching app to pin it here.'
                : 'Try searching a shorter name or switch to All Apps.'}
            </p>
            {(query || tab !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setTab('all');
                }}
                className="mt-4 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-[13px] font-bold cursor-pointer"
              >
                Show All Apps
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {displayedApps.map((app) => {
                const saved = isSavedApp(app.id);
                const isDisha = app.id === 'default';
                return (
                  <div
                    key={app.id}
                    onClick={() => handleChoose(app)}
                    className={`group rounded-2xl border p-3 sm:p-3.5 flex items-center gap-3 transition-all cursor-pointer ${
                      isDisha
                        ? 'bg-gradient-to-r from-blue-50/80 via-white to-white border-blue-200 hover:border-blue-400 shadow-[0_6px_22px_rgba(37,99,235,0.08)]'
                        : 'bg-white border-slate-200 hover:border-slate-300 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_10px_24px_rgba(15,23,42,0.07)]'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border flex items-center justify-center text-[13px] font-extrabold shrink-0 overflow-hidden ${
                        isDisha
                          ? 'bg-blue-50 border-blue-300 text-blue-600'
                          : getEmblemStyle(app.name)
                      }`}
                    >
                      {isDisha ? (
                        <img
                          src={logoUrl}
                          alt={app.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        getAppInitials(app.name)
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="text-[14.5px] sm:text-[15px] font-bold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                        {app.name}
                      </div>
                      <div className="mt-0.5 text-[12px] text-slate-500 truncate tabular-nums font-medium">
                        {getAppSubtitle(app)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => toggleSavedApp(app, e)}
                      aria-label={saved ? 'Remove from saved apps' : 'Save app'}
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        saved
                          ? 'bg-rose-50 border-rose-200 text-rose-500'
                          : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleChoose(app);
                      }}
                      className="px-4 py-2 rounded-xl bg-slate-900 group-hover:bg-blue-600 text-white text-[13px] font-bold shrink-0 transition-all cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                );
              })}
            </div>

            {tab !== 'saved' && hasMore && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() =>
                    loadApps(debouncedQuery, apps.length, true, tab === 'active')
                  }
                  disabled={loadingMore}
                  className="inline-flex items-center justify-center gap-2 min-w-[210px] px-6 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-300 shadow-[0_2px_10px_rgba(15,23,42,0.04)] text-slate-900 text-[13.5px] font-bold disabled:opacity-60 transition-all cursor-pointer"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      <span>Loading more...</span>
                    </>
                  ) : (
                    <span>
                      Load More Apps ({(total - apps.length).toLocaleString()} left)
                    </span>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
