import {
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  X,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import {
  MINISTRY_DEPARTMENTS,
  type PortalAccount,
  type PortalAccountInput,
  type PortalRole,
} from '../types/member';

interface PortalAccessSectionProps {
  accounts: PortalAccount[];
  currentUserId?: string;
  loading: boolean;
  error: string | null;
  onSave: (
    input: PortalAccountInput,
    options: { existingId?: string; password?: string }
  ) => Promise<void>;
  onDelete: (account: PortalAccount) => Promise<void>;
  onRetry: () => void;
}

export function PortalAccessSection({
  accounts,
  currentUserId,
  loading,
  error,
  onSave,
  onDelete,
  onRetry,
}: PortalAccessSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<PortalAccount | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<PortalAccount | null>(null);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  const [role, setRole] = useState<PortalRole>('department_leader');
  const [department, setDepartment] = useState<string>(MINISTRY_DEPARTMENTS[0].value);
  const [email, setEmail] = useState<string>(MINISTRY_DEPARTMENTS[0].portalEmail);
  const [fullName, setFullName] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const stats = useMemo(() => {
    const seniorCount = accounts.filter((a) => a.role === 'senior_pastor' && a.is_active).length;
    const activeDeptSet = new Set(
      accounts
        .filter((a) => a.role === 'department_leader' && a.is_active && a.department)
        .map((a) => a.department as string)
    );
    return {
      total: accounts.length,
      seniorCount,
      configuredDepartmentsCount: activeDeptSet.size,
    };
  }, [accounts]);

  const handleCopyEmail = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedEmail(value);
      setTimeout(() => setCopiedEmail((prev) => (prev === value ? null : prev)), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const openCreateForDepartment = (deptValue?: string) => {
    const targetDept = deptValue ?? MINISTRY_DEPARTMENTS[0].value;
    const deptMeta = MINISTRY_DEPARTMENTS.find((d) => d.value === targetDept);
    setEditingAccount(null);
    setRole('department_leader');
    setDepartment(targetDept);
    setEmail(deptMeta?.portalEmail ?? '');
    setFullName('');
    setPassword('');
    setShowPassword(false);
    setIsActive(true);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (account: PortalAccount) => {
    setEditingAccount(account);
    setRole(account.role);
    setDepartment(account.department ?? MINISTRY_DEPARTMENTS[0].value);
    setEmail(account.email);
    setFullName(account.full_name);
    setPassword('');
    setShowPassword(false);
    setIsActive(account.is_active);
    setFormError(null);
    setFormOpen(true);
  };

  const handleDepartmentSelect = (nextDept: string) => {
    const previousDefault = MINISTRY_DEPARTMENTS.find((d) => d.value === department)?.portalEmail;
    const nextDefault = MINISTRY_DEPARTMENTS.find((d) => d.value === nextDept)?.portalEmail;
    setDepartment(nextDept);
    if (!editingAccount && (!email.trim() || email === previousDefault)) {
      setEmail(nextDefault ?? '');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError('እባክዎ ትክክለኛ የኢሜይል አድራሻ ያስገቡ።');
      return;
    }
    if (password.length > 0 && password.length < 6) {
      setFormError('የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት።');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          email: trimmedEmail,
          full_name: fullName.trim() || (role === 'senior_pastor' ? 'ዋና መጋቢ' : 'የክፍል ተጠሪ'),
          role,
          department: role === 'senior_pastor' ? null : department,
          is_active: isActive,
        },
        {
          existingId: editingAccount?.id,
          password: password.length > 0 ? password : undefined,
        }
      );
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'መረጃውን ማስቀመጥ አልተቻለም።');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingAccount) return;
    setDeleting(true);
    try {
      await onDelete(deletingAccount);
      setDeletingAccount(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-rose-800" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                መግቢያ የተሰጣቸው የአገልግሎት ክፍሎች
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-rose-900">
                {stats.configuredDepartmentsCount} / {MINISTRY_DEPARTMENTS.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">እያንዳንዱ ክፍል የራሱን ፖርታል ብቻ ያያል</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-800">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-indigo-600" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                የዋና መጋቢ / ጠቅላላ አስተዳዳሪ መለያዎች
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-indigo-800">
                {stats.seniorCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">ሁሉንም ክፍሎች እና ሪፖርቶች ይቆጣጠራሉ</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-emerald-600" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                አጠቃላይ የተፈቀዱ መለያዎች
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-emerald-700">
                {stats.total}
              </p>
              <p className="mt-1 text-xs text-slate-500">ንቁ እና የተመዘገቡ ተጠቃሚዎች</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <UserCheck className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* Header & Action Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            የየአገልግሎት ክፍሉ የራሱ ፖርታል መግቢያ እና ፓስወርድ ማስተዳደሪያ
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            ለእያንዳንዱ ክፍል የራሱን መግቢያ (ኢሜይል እና ፓስወርድ) ሲሰጡ፣ የክፍሉ ተጠሪ ሲገባ የራሱን ክፍል ብቻ ማስተዳደር ይችላል።
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateForDepartment()}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-800 to-rose-900 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs hover:from-rose-900 hover:to-rose-950 sm:text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>አዲስ የፖርታል መግቢያ ስጥ</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800"
          >
            እንደገና ሞክር
          </button>
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <>
          {/* All 12 Department Portal Assignments */}
          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
            <div className="border-b border-slate-200 bg-gradient-to-r from-sky-50/60 via-white to-rose-50/50 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900 sm:text-base">
                1. የ12ቱ የአገልግሎት ክፍሎች የፖርታል ሁኔታ
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 md:p-5">
              {MINISTRY_DEPARTMENTS.map((dept) => {
                const assigned = accounts.filter(
                  (a) => a.role === 'department_leader' && a.department === dept.value
                );
                const activeAcc = assigned.find((a) => a.is_active) ?? assigned[0] ?? null;

                return (
                  <div
                    key={dept.value}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors ${
                      activeAcc?.is_active
                        ? 'border-emerald-200/80 bg-emerald-50/35'
                        : activeAcc
                          ? 'border-amber-200/80 bg-amber-50/35'
                          : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{dept.label}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <code className="font-mono text-slate-700">
                          {activeAcc ? activeAcc.email : dept.portalEmail}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyEmail(activeAcc ? activeAcc.email : dept.portalEmail)}
                          className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-900"
                          title="ኢሜይል ቅዳ"
                        >
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          {copiedEmail === (activeAcc ? activeAcc.email : dept.portalEmail) && (
                            <span className="text-[10px] font-medium text-emerald-700">ተቀድቷል</span>
                          )}
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs">
                        {activeAcc ? (
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              activeAcc.is_active ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {activeAcc.full_name} ·{' '}
                              {activeAcc.is_active ? 'ንቁ ፖርታል' : 'ታግዷል'}
                              {!activeAcc.user_id ? ' (መግቢያ እየጠበቀ)' : ''}
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-500">መግቢያ ገና አልተፈጠረለትም</span>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        activeAcc ? openEditModal(activeAcc) : openCreateForDepartment(dept.value)
                      }
                      className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                        activeAcc
                          ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          : 'bg-gradient-to-r from-rose-800 to-rose-900 text-white hover:from-rose-900 hover:to-rose-950'
                      }`}
                    >
                      {activeAcc ? (
                        <>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>አስተካክል</span>
                        </>
                      ) : (
                        <>
                          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>መግቢያ ስጥ</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Registered Portal Accounts Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900 sm:text-base">
                2. የተመዘገቡ የፖርታል ተጠቃሚዎች ዝርዝር ({accounts.length})
              </h3>
            </div>
            {accounts.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-500">
                ገና የተመዘገበ የፖርታል መለያ የለም።
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {accounts.map((acc) => {
                  const isSelf = Boolean(currentUserId && acc.user_id === currentUserId);
                  return (
                    <div
                      key={acc.id}
                      className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {acc.full_name}
                          </span>
                          {acc.role === 'senior_pastor' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-900">
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              ዋና መጋቢ (Senior Pastor)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                              <UserCog className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                              {acc.department}
                            </span>
                          )}
                          {isSelf && (
                            <span className="text-xs font-medium text-emerald-700">
                              (የአሁኑ መለያዎ)
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          <code className="font-mono text-slate-700">{acc.email}</code> ·{' '}
                          {acc.is_active ? 'ንቁ (Active)' : 'ታግዷል (Inactive)'} ·{' '}
                          {acc.user_id ? 'ተገናኝቷል' : 'ገና በኢሜይሉ አልገባም'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(acc)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>አስተካክል</span>
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => setDeletingAccount(acc)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>ሰርዝ</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Create / Edit Portal Access Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white sm:max-w-lg sm:rounded-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingAccount
                  ? 'የፖርታል ፈቃድ ማስተካከያ'
                  : 'አዲስ የክፍል ፖርታል መግቢያ መፍጠር'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="ዝጋ"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-6">
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  የፖርታል ሚና (Role)
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as PortalRole)}
                  disabled={Boolean(editingAccount && editingAccount.user_id === currentUserId)}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:outline-none disabled:bg-slate-100"
                >
                  <option value="department_leader">የአገልግሎት ክፍል ተጠሪ (Department Portal Only)</option>
                  <option value="senior_pastor">ዋና መጋቢ / ጠቅላላ አስተዳዳሪ (All Departments)</option>
                </select>
              </div>

              {role === 'department_leader' && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    የአገልግሎት ክፍል (Department)
                  </label>
                  <select
                    value={department}
                    onChange={(e) => handleDepartmentSelect(e.target.value)}
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                  >
                    {MINISTRY_DEPARTMENTS.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label} ({d.english})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  የኃላፊው ሙሉ ስም (Full Name)
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="ለምሳሌ፦ ፓስተር ዳዊት / የመዘምራን ተጠሪ"
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  የመግቢያ ኢሜይል (Portal Email) <span className="text-rose-800">*</span>
                </label>
                <input
                  type="email"
                  required
                  disabled={Boolean(editingAccount)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="choir@rehobot.church"
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-rose-900 focus:outline-none disabled:bg-slate-100"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  ለክፍሉ መደበኛ የፖርታል ኢሜይል (ለምሳሌ choir@rehobot.church) ወይም የክፍሉ ተጠሪ የግል ኢሜይል መጠቀም ይቻላል።
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  {editingAccount
                    ? 'አዲስ የይለፍ ቃል መስጠት / መቀየር (Reset Password — አማራጭ)'
                    : 'የክፍሉ የይለፍ ቃል (Password)'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      editingAccount
                        ? 'አዲስ ፓስወርድ ካላስገቡ የቀድሞው ይቀጥላል (ቢያንስ 6 ፊደላት)'
                        : 'ቢያንስ 6 ፊደላት/ቁጥሮች (ባዶ ከተውት ተጠሪው ራሱ ይመዘገባል)'
                    }
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 py-2 pr-10 pl-3 text-sm focus:border-rose-900 focus:outline-none"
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
                <p className="mt-1 text-[11px] text-slate-500">
                  እዚህ የሚያስገቡት የይለፍ ቃል የክፍሉን ኢሜይል በራስ-ሰር አጽድቆ ወዲያውኑ በአዲሱ ፓስወርድ እንዲገቡ ያስችላል።
                </p>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={isActive}
                  disabled={Boolean(editingAccount && editingAccount.user_id === currentUserId)}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-rose-900"
                />
                <span className="font-medium text-slate-800">
                  መግቢያው ንቁ ይሁን (Active Portal Access)
                </span>
              </label>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[42px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  ሰርዝ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[42px] rounded-lg bg-rose-900 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-950 disabled:opacity-60"
                >
                  {submitting ? 'በማስቀመጥ ላይ...' : 'አስቀምጥ (Save)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">የፖርታል ፈቃድ መሰረዝ</h3>
            <p className="mt-2 text-sm text-slate-600">
              የ<strong>{deletingAccount.full_name}</strong> ({deletingAccount.email}) የፖርታል
              መግቢያ ፈቃድን ለመሰረዝ እርግጠኛ ነዎት?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingAccount(null)}
                className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                ተመለስ
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="min-h-[40px] rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
              >
                {deleting ? 'በመሰረዝ ላይ...' : 'አዎ፣ ሰርዝ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
