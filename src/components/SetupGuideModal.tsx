import { Check, Copy, Database, X } from 'lucide-react';
import { useState } from 'react';
import { SUPABASE_SCHEMA_SQL } from '../lib/schemaSql';

interface SetupGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  isConfigured: boolean;
}

export function SetupGuideModal({ isOpen, onClose, isConfigured }: SetupGuideModalProps) {
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState(false);

  if (!isOpen) return null;

  const envTemplate = `VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co\nVITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY`;

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // Fallback ignored if clipboard permissions restricted
    }
  };

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(envTemplate);
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-guide-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-rose-900" aria-hidden="true" />
            <h2 id="setup-guide-title" className="text-lg font-semibold text-slate-900">
              የSupabase እና Vercel ማስጀመሪያ መመሪያ (Setup Guide)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-900"
            aria-label="ዝጋ / Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto p-6 text-sm leading-relaxed text-slate-700">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="font-medium text-slate-900">
              የግንኙነት ሁኔታ (Connection Status):{' '}
              <span className={isConfigured ? 'text-emerald-700' : 'text-amber-700'}>
                {isConfigured
                  ? 'ተገናኝቷል (Environment Variables ተገኝተዋል)'
                  : 'አልተገናኘም (VITE_SUPABASE_URL እና VITE_SUPABASE_ANON_KEY ያስፈልጋሉ)'}
              </span>
            </p>
          </div>

          <section className="space-y-2.5">
            <h3 className="text-base font-semibold text-slate-900">
              1. በSupabase SQL Editor ውስጥ ሠንጠረዡን መፍጠር
            </h3>
            <p>
              ወደ Supabase ፕሮጀክትዎ ይግቡ፣ <strong>SQL Editor</strong> የሚለውን ይክፈቱ፣ ከታች ያለውን ኮድ
              Copy አድርገው ለጥፈው <strong>Run</strong> ይጫኑ።
            </p>
            <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs text-slate-300">
                <span className="font-mono">supabase/schema.sql</span>
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-slate-700"
                >
                  {copiedSql ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>ተቀድቷል (Copied)</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>SQL ቅዳ (Copy SQL)</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="max-h-64 overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-100">
                <code>{SUPABASE_SCHEMA_SQL}</code>
              </pre>
            </div>
          </section>

          <section className="space-y-2.5">
            <h3 className="text-base font-semibold text-slate-900">
              2. በVercel / .env ውስጥ Environment Variables ማስገባት
            </h3>
            <p>
              ከSupabase <strong>Project Settings → API</strong> ክፍል URL እና Anon Key ወስደው በVercel
              Environment Variables (ወይም በኮምፒውተርዎ <code>.env</code> ፋይል) ውስጥ ያስቀምጡ። በVercel
              ላይ Environment Variables ከቀየሩ በኋላ <strong>Redeploy</strong> ማድረግን አይርሱ።
            </p>
            <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs text-slate-300">
                <span className="font-mono">.env / Vercel Environment Variables</span>
                <button
                  type="button"
                  onClick={handleCopyEnv}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-slate-700"
                >
                  {copiedEnv ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>ተቀድቷል</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>ቅዳ (Copy)</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs text-slate-100">
                <code>{envTemplate}</code>
              </pre>
            </div>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">
              3. የመግቢያ (Admin Login) ተጠቃሚ መፍጠር እና Vercel URL ማስተካከል
            </h3>
            <p>
              በSupabase <strong>Authentication → Users → Add user</strong> (ወይም በመግቢያ ገጹ «ተመዝገብ»)
              መለያ ይፍጠሩ። ለVercel የይለፍ ቃል ማስተካከያ ሊንክ እንዲሰራ በSupabase{' '}
              <strong>Authentication → URL Configuration</strong> ውስጥ የVercel አድራሻዎን በ{' '}
              <strong>Site URL</strong> እና <strong>Redirect URLs</strong> ያክሉ። በኢሜይል ማረጋገጫ
              እንዳይታገዱ በ<strong>Authentication → Providers → Email</strong> ውስጥ{' '}
              <strong>Confirm email</strong> ማጥፋት ወይም ተጠቃሚውን በUsers ዝርዝር ማጽደቅ ይችላሉ።
            </p>
          </section>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-rose-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-900"
          >
            ተረድቻለሁ (Close)
          </button>
        </div>
      </div>
    </div>
  );
}
