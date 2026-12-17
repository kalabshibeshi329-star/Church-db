import { AlertCircle, Building2, Database, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { MINISTRY_DEPARTMENTS } from '../types/member';

interface AuthScreenProps {
  onOpenSetupGuide: () => void;
  onEnterPreview?: () => void;
}

export function AuthScreen({ onOpenSetupGuide, onEnterPreview }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [loginMethod, setLoginMethod] = useState<'email' | 'department'>('email');
  const [selectedDepartment, setSelectedDepartment] = useState(MINISTRY_DEPARTMENTS[0].value);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const selectedDeptMeta = MINISTRY_DEPARTMENTS.find((d) => d.value === selectedDepartment);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!supabase || !isSupabaseConfigured) {
      setErrorMessage(
        'የSupabase ግንኙነት አልተዋቀረም። እባክዎ VITE_SUPABASE_URL እና VITE_SUPABASE_ANON_KEY ያስገቡ።'
      );
      return;
    }

    const effectiveEmail = (
      mode === 'login' && loginMethod === 'department'
        ? selectedDeptMeta?.portalEmail ?? ''
        : email
    )
      .trim()
      .toLowerCase();

    if (mode === 'reset') {
      if (!effectiveEmail || !effectiveEmail.includes('@')) {
        setErrorMessage('እባክዎ ትክክለኛ የኢሜይል አድራሻ ያስገቡ።');
        return;
      }
      setLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(effectiveEmail, {
          redirectTo: window.location.origin,
        });
        if (error) {
          setErrorMessage(error.message);
        } else {
          setSuccessMessage(
            `የይለፍ ቃል መቀየሪያ ሊንክ ወደ ${effectiveEmail} ተልኳል። እባክዎ ኢሜይልዎን (Spam ጨምሮ) ይመልከቱ።`
          );
        }
      } catch {
        setErrorMessage('ከዳታቤዙ ጋር መገናኘት አልተቻለም። እባክዎ ኢንተርኔትዎን ያረጋግጡ።');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!effectiveEmail || password.length < 6) {
      setErrorMessage('ትክክለኛ Email እና ቢያንስ 6 ፊደላት ያለው Password ያስገቡ።');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: effectiveEmail,
          password,
        });
        if (error) {
          if (error.message === 'Invalid login credentials') {
            setErrorMessage(
              loginMethod === 'department'
                ? `ለ${selectedDeptMeta?.label ?? 'ክፍሉ'} (${effectiveEmail}) የገባው የይለፍ ቃል ትክክል አይደለም። ዋና መጋቢው በ«የፖርታል መግቢያዎች» አዲስ ፓስወርድ መስጠት ይችላል፤ የግል ኢሜይል ከተሰጠዎት ደግሞ በ«ዋና መጋቢ / በኢሜይል» ይግቡ።`
                : 'የገባው Email ወይም Password ትክክል አይደለም (Invalid login credentials)። ከዚህ በፊት የተመዘገቡበትን የይለፍ ቃል ያረጋግጡ ወይም «የይለፍ ቃል ረሳሁ?» ይጠቀሙ።'
            );
          } else if (error.message.toLowerCase().includes('email not confirmed')) {
            setErrorMessage(
              'ኢሜይልዎ ገና አልተረጋገጠም (Email not confirmed)። በSupabase Dashboard → Authentication → Users ውስጥ «Confirm user» ያድርጉ ወይም የኢሜይል ማረጋገጫ ሊንኩን ይጫኑ።'
            );
          } else {
            setErrorMessage(error.message);
          }
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: effectiveEmail,
          password,
        });
        if (error) {
          setErrorMessage(error.message);
        } else if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          setErrorMessage(
            `ይህ ኢሜይል (${effectiveEmail}) ቀድሞውኑ በSupabase ውስጥ ተመዝግቧል። እባክዎ በቀድሞው የይለፍ ቃል ይግቡ ወይም «የይለፍ ቃል ረሳሁ?» የሚለውን ይጠቀሙ።`
          );
          setMode('login');
        } else if (data.session === null) {
          setSuccessMessage(
            'መለያው ተፈጥሯል! እባክዎ የEmail መልዕክትዎን በማረጋገጥ ወይም በSupabase Authentication → Users ውስጥ በማጽደቅ ይግቡ።'
          );
          setMode('login');
        }
      }
    } catch (err) {
      const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
      setErrorMessage(
        `ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም${detail}። እባክዎ VITE_SUPABASE_URL ትክክል መሆኑን እና ኢንተርኔትዎን ያረጋግጡ።`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-gradient-to-br from-rose-50 via-amber-50/50 to-indigo-50/70 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-800 to-rose-950 text-amber-200 shadow-md ring-1 ring-rose-900/20">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-7 w-7"
              aria-hidden="true"
            >
              <path d="M12 3v18M7 8.5h10" strokeLinecap="round" />
            </svg>
          </div>
          <h1 className="text-balance text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            ርሆቦት ሙሉ ወንጌል — የምዕመናን እና የአገልግሎት ዳታቤዝ
          </h1>
          <p className="mt-1.5 text-sm font-medium text-rose-900/80">
            Rehobot Mulu Wengel Church Database
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
          <div className="h-1.5 w-full bg-gradient-to-r from-rose-800 via-amber-500 to-indigo-700" />
          <div className="p-6 sm:p-8">
          {!isSupabaseConfigured && (
            <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <div className="space-y-2">
                  <p className="font-medium">
                    Supabase ገና አልተገናኘም (Configuration Needed)
                  </p>
                  <p className="text-xs leading-relaxed text-amber-800">
                    መተግበሪያውን ለመጠቀም <code className="font-mono">VITE_SUPABASE_URL</code> እና{' '}
                    <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> ማስገባት ያስፈልጋል።
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {onEnterPreview && (
                      <button
                        type="button"
                        onClick={onEnterPreview}
                        className="inline-flex min-h-[36px] items-center rounded-lg bg-rose-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-950"
                      >
                        የአፑን ገጽታ ይመልከቱ (Open Preview)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onOpenSetupGuide}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-900 underline underline-offset-2 hover:text-rose-950"
                    >
                      <Database className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>SQL እና የVercel መመሪያን ይመልከቱ</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Sign In / Register Switcher */}
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`min-h-[40px] truncate rounded-md px-2 py-2 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ይግቡ (Sign In)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`min-h-[40px] truncate rounded-md px-2 py-2 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ተመዝገብ (Register)
            </button>
          </div>

          {/* Login Method Selector (Email vs Department Portal) */}
          {mode === 'login' && (
            <div className="mb-5 space-y-1.5">
              <span className="block text-xs font-medium text-slate-500">
                የመግቢያ አይነት ይምረጡ (Login Role)
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('email');
                    setErrorMessage(null);
                  }}
                  className={`min-h-[36px] truncate rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                    loginMethod === 'email'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ዋና መጋቢ / በኢሜይል
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('department');
                    setErrorMessage(null);
                  }}
                  className={`min-h-[36px] truncate rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                    loginMethod === 'department'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  የክፍል ፖርታል (Dept)
                </button>
              </div>
            </div>
          )}

          {mode === 'reset' && (
            <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">የይለፍ ቃል ዳግም ማስጀመሪያ (Reset Password)</p>
              <p className="mt-1 leading-relaxed text-slate-600">
                ለግል ኢሜይልዎ መቀየሪያ ሊንክ እንዲላክ ከታች ኢሜይልዎን ያስገቡ። የክፍል ፖርታል (
                <code className="font-mono">@rehobot.church</code>) ከሆነ ግን ዋና መጋቢው በ«የፖርታል
                መግቢያዎች» ውስጥ አዲስ ፓስወርድ መስጠት ይችላል።
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'login' && loginMethod === 'department' ? (
              <div>
                <label
                  htmlFor="auth-department"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  የአገልግሎት ክፍል ይምረጡ (Department Portal)
                </label>
                <div className="relative">
                  <Building2
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <select
                    id="auth-department"
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  >
                    {MINISTRY_DEPARTMENTS.map((dept) => (
                      <option key={dept.value} value={dept.value}>
                        {dept.label} ({dept.english})
                      </option>
                    ))}
                  </select>
                </div>
                {selectedDeptMeta && (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                    የክፍሉ ፖርታል ኢሜይል፦{' '}
                    <code className="font-mono text-slate-700">{selectedDeptMeta.portalEmail}</code>
                    <br />
                    የግል ኢሜይል (Gmail ወዘተ) ከተመደበልዎት በ«ዋና መጋቢ / በኢሜይል» ይግቡ።
                  </p>
                )}
              </div>
            ) : (
              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium text-slate-700">
                  ኢሜይል (Email)
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="pastor@rehobot.church"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {mode !== 'reset' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    የይለፍ ቃል (Password)
                  </label>
                  {mode === 'login' && loginMethod === 'email' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setErrorMessage(null);
                        setSuccessMessage(null);
                      }}
                      className="text-xs font-medium text-rose-900 hover:underline"
                    >
                      የይለፍ ቃል ረሳሁ?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="ቢያንስ 6 ፊደላት / Min 6 chars"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
                አዲስ መለያ ሲፈጥሩ በመጀመሪያ የሚገባው ሰው ዋና መጋቢ ሆኖ ስርዓቱን ይረከባል፤ ሌሎች የክፍል ተጠሪዎች ደግሞ ዋና መጋቢው
                በሰጣቸው ኢሜይል ሲመዘገቡ የየክፍላቸውን ፖርታል ያገኛሉ።
              </p>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
              >
                {successMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-rose-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-950 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-900"
            >
              {loading
                ? 'በመጠበቅ ላይ... (Please wait)'
                : mode === 'reset'
                  ? 'መቀየሪያ ሊንክ ላክ (Send Reset Link)'
                  : mode === 'login'
                    ? loginMethod === 'department'
                      ? 'ወደ ክፍሉ ፖርታል ይግቡ'
                      : 'ወደ ዳታቤዝ ይግቡ (Sign In)'
                    : 'መለያ ይፍጠሩ (Create Account)'}
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className="w-full text-center text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
              >
                ወደ መግቢያ ተመለስ (Back to Sign In)
              </button>
            )}
          </form>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between px-1 text-xs text-slate-500">
          <span>የርሆቦት ሙሉ ወንጌል ቤተክርስትያን</span>
          <button
            type="button"
            onClick={onOpenSetupGuide}
            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-rose-900 hover:underline"
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SQL &amp; Vercel መመሪያ</span>
          </button>
        </div>
      </div>
    </div>
  );
}
