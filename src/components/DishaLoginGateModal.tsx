import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import {
  SelectedApp,
  loginDishaDirect,
  saveDishaCreds,
  setGuestMode,
} from '../lib/dishaApi';

interface DishaLoginGateModalProps {
  logoUrl: string;
  selectedApp: SelectedApp;
  onChangeApp: () => void;
  onLoggedIn: () => void;
  onContinueAsGuest?: () => void;
  allowDismiss?: boolean;
  onDismiss?: () => void;
  promptMessage?: string | null;
}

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

export const DishaLoginGateModal: React.FC<DishaLoginGateModalProps> = ({
  logoUrl,
  selectedApp,
  onChangeApp,
  onLoggedIn,
  onContinueAsGuest,
  allowDismiss = false,
  onDismiss,
  promptMessage = null,
}) => {
  const appName = selectedApp.name;
  const isDisha = selectedApp.id === 'default';
  const [authMode, setAuthMode] = useState<'credentials' | 'token'>('credentials');
  const [phoneInput, setPhoneInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [userIdInput, setUserIdInput] = useState('');
  const [tokenInput, setTokenInput] = useState('');

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setStatusMsg(null);
    setLoading(true);
    try {
      if (authMode === 'credentials') {
        await loginDishaDirect(phoneInput, passwordInput);
        setStatusMsg({
          type: 'ok',
          text: `${appName} account verified! Opening batches...`,
        });
        window.setTimeout(() => {
          onLoggedIn();
        }, 300);
      } else {
        const cleanUid = userIdInput.trim();
        const cleanTok = tokenInput.trim();
        if (!cleanUid || cleanTok.length < 25) {
          setStatusMsg({
            type: 'err',
            text: `Please enter a valid ${appName} User ID and JWT Token.`,
          });
          setLoading(false);
          return;
        }
        const checkRes = await fetch('/api/public/disha-record', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(isDisha ? {} : { 'x-app-id': selectedApp.id }),
          },
          body: JSON.stringify({
            appId: isDisha ? '' : selectedApp.id,
            userId: cleanUid,
            token: cleanTok,
          }),
        });
        const checkJson = await checkRes.json().catch(() => null);
        if (!checkRes.ok || !checkJson?.success) {
          throw new Error(checkJson?.error || `Invalid ${appName} User ID or JWT Token.`);
        }
        saveDishaCreds({
          userId: cleanUid,
          token: cleanTok,
          name: checkJson?.data?.name || '',
        });
        setGuestMode(false);
        setStatusMsg({
          type: 'ok',
          text: `${appName} account verified! Opening batches...`,
        });
        window.setTimeout(() => {
          onLoggedIn();
        }, 300);
      }
    } catch (err: any) {
      setStatusMsg({
        type: 'err',
        text: err?.message || `${appName} login failed. Check your details.`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGuestClick = () => {
    setGuestMode(true);
    if (onContinueAsGuest) {
      onContinueAsGuest();
    }
  };

  return (
    <div
      className={
        allowDismiss
          ? 'fixed inset-0 z-[85] bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto'
          : 'min-h-dvh w-full text-slate-900 flex flex-col'
      }
      style={{
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
        ...(allowDismiss
          ? {}
          : {
              background:
                'radial-gradient(ellipse 90% 45% at 50% 0%, #eff6ff 0%, #f8fafc 50%, #ffffff 100%)',
            }),
      }}
      onClick={allowDismiss ? onDismiss : undefined}
    >
      {!allowDismiss && (
        <header className="h-15 w-full bg-white/88 backdrop-blur-md border-b border-slate-200 shrink-0">
          <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onChangeApp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-[13px] font-bold text-slate-700 hover:text-blue-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Apps</span>
            </button>
            <div className="flex items-center gap-2">
              <img
                src={logoUrl}
                alt="hrrydoc"
                className="w-7.5 h-7.5 rounded-full object-cover border border-slate-200"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
              <span data-gb-brand="1" className="text-[14.5px] font-extrabold tracking-[-0.01em] text-slate-900">
                hrrydoc
              </span>
            </div>
          </div>
        </header>
      )}

      <div
        className={
          allowDismiss
            ? 'w-full max-w-[430px] my-auto'
            : 'flex-1 flex items-center justify-center p-4 sm:p-6'
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative w-full max-w-[430px] bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-[0_24px_60px_rgba(15,23,42,0.14)]">
          {allowDismiss && onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close login"
              className="absolute right-4 top-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Header */}
          <div className="flex items-center gap-3.5 mb-5 pr-8">
            <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center text-[15px] font-extrabold shrink-0 overflow-hidden">
              {isDisha ? (
                <img
                  src={logoUrl}
                  alt={appName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                getAppInitials(appName)
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-[19px] font-extrabold tracking-tight text-slate-900 truncate">
                {appName}
              </h2>
              <p className="text-[12.5px] font-medium text-slate-500">
                {selectedApp.subtitle
                  ? selectedApp.subtitle
                  : selectedApp.courseCount
                    ? `${selectedApp.courseCount.toLocaleString()} courses available`
                    : 'Sign in to unlock your courses'}
              </p>
            </div>
          </div>

          {promptMessage && !statusMsg && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[12.5px] font-semibold text-blue-700">
              {promptMessage}
            </div>
          )}

          {/* Segmented Auth Mode */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200 mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode('credentials');
                setStatusMsg(null);
              }}
              className={`py-2 rounded-lg text-[13px] font-bold transition-all cursor-pointer ${
                authMode === 'credentials'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-900 border border-transparent'
              }`}
            >
              Mobile Login
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('token');
                setStatusMsg(null);
              }}
              className={`py-2 rounded-lg text-[13px] font-bold transition-all cursor-pointer ${
                authMode === 'token'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-900 border border-transparent'
              }`}
            >
              User ID &amp; Token
            </button>
          </div>

          {statusMsg && (
            <div
              className={`mb-4 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold border ${
                statusMsg.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {authMode === 'credentials' ? (
              <>
                <div>
                  <label className="block text-[12px] font-bold text-slate-600 mb-1.5">
                    Mobile Number or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Enter registered mobile or email"
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-slate-600 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder={`Enter your ${appName} password`}
                      className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-slate-50 border border-slate-200 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute top-1/2 right-2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-[12px] font-bold text-slate-600 mb-1.5">
                    {appName} User ID
                  </label>
                  <input
                    type="text"
                    required
                    value={userIdInput}
                    onChange={(e) => setUserIdInput(e.target.value)}
                    placeholder="e.g. 915240"
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-slate-600 mb-1.5">
                    JWT Token
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder={`Paste your ${appName} JWT Token...`}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-[12.5px] font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all resize-none"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-[14.5px] font-bold inline-flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(15,23,42,0.16)] disabled:opacity-60 transition-all cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Sign In &amp; Open {appName}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Continue without Login (Guest Mode or Disha pre-pooled batches) */}
          {onContinueAsGuest && !allowDismiss && (
            <>
              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  or
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <button
                type="button"
                onClick={handleGuestClick}
                className="w-full h-12 px-4 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-slate-800 hover:text-blue-700 text-[13.5px] font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <UserRound className="w-4 h-4 text-blue-600" />
                <span>{isDisha ? 'Continue with Unlocked Courses' : 'Continue without Login'}</span>
              </button>
              <p className="mt-2 text-center text-[11.5px] text-slate-500">
                {isDisha
                  ? 'Access built-in unlocked courses right away or sign in with your own account.'
                  : 'Browse all courses & free content as guest. Sign in anytime to unlock paid courses.'}
              </p>
            </>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Direct encrypted session verification</span>
          </div>
        </div>
      </div>
    </div>
  );
};
