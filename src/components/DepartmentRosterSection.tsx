import {
  Download,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import {
  DEPARTMENT_ROLE_OPTIONS,
  type DepartmentRosterEntry,
  type DepartmentRosterInput,
  MINISTRY_DEPARTMENTS,
} from '../types/member';
import { exportRosterToCsv } from '../utils/csvExport';

interface DepartmentRosterSectionProps {
  roster: DepartmentRosterEntry[];
  loading: boolean;
  error: string | null;
  onSave: (input: DepartmentRosterInput, existingId?: string) => Promise<void>;
  onDelete: (entry: DepartmentRosterEntry) => Promise<void>;
  onRetry: () => void;
  lockedDepartment?: string | null;
}

const DEFAULT_ROSTER_FORM: DepartmentRosterInput = {
  full_name: '',
  phone: '',
  department: MINISTRY_DEPARTMENTS[0].value,
  role_title: DEPARTMENT_ROLE_OPTIONS[0].value,
  is_leader: true,
  joined_date: '',
  notes: '',
};

export function DepartmentRosterSection({
  roster,
  loading,
  error,
  onSave,
  onDelete,
  onRetry,
  lockedDepartment,
}: DepartmentRosterSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'leaders' | 'members'>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<DepartmentRosterEntry | null>(null);
  const [form, setForm] = useState<DepartmentRosterInput>(DEFAULT_ROSTER_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingEntry, setDeletingEntry] = useState<DepartmentRosterEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const effectiveDeptFilter = lockedDepartment ?? departmentFilter;

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return roster.filter((item) => {
      const matchesQuery =
        !q ||
        item.full_name.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.role_title.toLowerCase().includes(q);
      const matchesDept =
        effectiveDeptFilter === 'all' || item.department === effectiveDeptFilter;
      const matchesRole =
        roleFilter === 'all' ||
        (roleFilter === 'leaders' && item.is_leader) ||
        (roleFilter === 'members' && !item.is_leader);
      return matchesQuery && matchesDept && matchesRole;
    });
  }, [roster, searchQuery, effectiveDeptFilter, roleFilter]);

  const leadersCount = useMemo(() => roster.filter((r) => r.is_leader).length, [roster]);
  const membersCount = useMemo(() => roster.filter((r) => !r.is_leader).length, [roster]);

  const openAddModal = (presetLeader = true) => {
    setEditingEntry(null);
    const defaultRole = presetLeader ? DEPARTMENT_ROLE_OPTIONS[0] : DEPARTMENT_ROLE_OPTIONS[3];
    setForm({
      ...DEFAULT_ROSTER_FORM,
      department: lockedDepartment ?? DEFAULT_ROSTER_FORM.department,
      role_title: defaultRole.value,
      is_leader: defaultRole.isLeader,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (entry: DepartmentRosterEntry) => {
    setEditingEntry(entry);
    setForm({
      full_name: entry.full_name,
      phone: entry.phone,
      department: entry.department,
      role_title: entry.role_title,
      is_leader: entry.is_leader,
      joined_date: entry.joined_date ?? '',
      notes: entry.notes ?? '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleRoleChange = (roleValue: string) => {
    const matched = DEPARTMENT_ROLE_OPTIONS.find((r) => r.value === roleValue);
    setForm((prev) => ({
      ...prev,
      role_title: roleValue,
      is_leader: matched ? matched.isLeader : prev.is_leader,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.full_name.trim() || !form.phone.trim()) {
      setFormError('እባክዎ ሙሉ ስም እና ስልክ ቁጥር ያስገቡ።');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          ...form,
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          notes: form.notes.trim(),
        },
        editingEntry?.id
      );
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'መረጃውን ማስቀመጥ አልተቻለም።');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEntry) return;
    setDeleting(true);
    try {
      await onDelete(deletingEntry);
      setDeletingEntry(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-indigo-600" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                በክፍሎች የተመዘገቡ አጠቃላይ (Total Roster)
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
                {roster.length}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-rose-800" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                የአገልግሎት ክፍል ተጠሪዎች (Leaders)
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-rose-900">
                {leadersCount}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-800">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-emerald-600" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                የክፍሉ አባላት (Department Members)
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-emerald-700">
                {membersCount}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <UserCheck className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="በስም፣ ስልክ ወይም ኃላፊነት ይፈልጉ..."
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              />
            </div>

            {lockedDepartment ? (
              <div className="flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                ክፍል፦ {MINISTRY_DEPARTMENTS.find((d) => d.value === lockedDepartment)?.label ?? lockedDepartment}
              </div>
            ) : (
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                aria-label="በአገልግሎት ክፍል አጣራ"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              >
                <option value="all">ሁሉም የአገልግሎት ክፍሎች</option>
                {MINISTRY_DEPARTMENTS.map((dept) => (
                  <option key={dept.value} value={dept.value}>
                    {dept.label}
                  </option>
                ))}
              </select>
            )}

            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setRoleFilter('all')}
                className={`min-h-[34px] rounded-md px-2 text-xs font-medium transition-colors ${
                  roleFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                ሁሉም
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter('leaders')}
                className={`min-h-[34px] rounded-md px-2 text-xs font-medium transition-colors ${
                  roleFilter === 'leaders'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                ተጠሪዎች
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter('members')}
                className={`min-h-[34px] rounded-md px-2 text-xs font-medium transition-colors ${
                  roleFilter === 'members'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                አባላት
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportRosterToCsv(filteredRoster)}
              disabled={filteredRoster.length === 0}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 sm:text-sm"
            >
              <Download className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => openAddModal(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-800 to-rose-900 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs hover:from-rose-900 hover:to-rose-950 sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>ተጠሪ / አባል መዝግብ</span>
            </button>
          </div>
        </div>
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
        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : filteredRoster.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
            <UserCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            የአገልግሎት ክፍል አባላት እና ተጠሪዎች ዝርዝር
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            በየአገልግሎት ክፍሉ የሚያገለግሉ አባላትን እና የክፍሉን ተጠሪዎች (ዋና ተጠሪ፣ ምክትል ተጠሪ፣ ጸሐፊ)
            እዚህ ይመዝግቡ።
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => openAddModal(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-rose-900 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-950"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>ተጠሪ መዝግብ</span>
            </button>
            <button
              type="button"
              onClick={() => openAddModal(false)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>የክፍል አባል መዝግብ</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-gradient-to-r from-indigo-50/70 via-slate-50 to-rose-50/60 text-xs font-semibold text-slate-700">
                    <th className="px-4 py-3.5 whitespace-nowrap">ሙሉ ስም</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">ስልክ</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">የአገልግሎት ክፍል</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">ኃላፊነት / ሚና</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">የገቡበት ቀን</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">እርምጃዎች</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRoster.map((entry, idx) => {
                    const tones = [
                      'bg-indigo-100 text-indigo-800',
                      'bg-rose-100 text-rose-800',
                      'bg-emerald-100 text-emerald-800',
                      'bg-amber-100 text-amber-800',
                    ];
                    const avatarTone = tones[idx % tones.length];
                    return (
                      <tr key={entry.id} className="transition-colors hover:bg-indigo-50/30">
                        <td className="px-4 py-3.5 font-medium text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${avatarTone}`}
                              aria-hidden="true"
                            >
                              {entry.full_name.trim().charAt(0) || 'ተ'}
                            </span>
                            <span className="font-semibold">{entry.full_name}</span>
                          </div>
                        </td>
                        <td className="font-mono-tabular px-4 py-3.5 whitespace-nowrap text-slate-700">
                          {entry.phone}
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">{entry.department}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={
                              entry.is_leader
                                ? 'font-semibold text-rose-900'
                                : 'font-medium text-emerald-800'
                            }
                          >
                            {entry.role_title}
                          </span>
                        </td>
                        <td className="font-mono-tabular px-4 py-3.5 whitespace-nowrap text-slate-500">
                          {entry.joined_date || '—'}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(entry)}
                              className="rounded-md p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-900"
                              aria-label={`${entry.full_name} አስተካክል`}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingEntry(entry)}
                              className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-700"
                              aria-label={`${entry.full_name} ሰርዝ`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 md:hidden">
            {filteredRoster.map((entry) => (
              <div key={entry.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{entry.full_name}</h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {entry.department} ·{' '}
                      <span className={entry.is_leader ? 'font-semibold text-rose-900' : ''}>
                        {entry.role_title}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-4 text-sm">
                  <a
                    href={`tel:${entry.phone}`}
                    className="font-mono-tabular inline-flex items-center gap-1.5 font-medium text-rose-900"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{entry.phone}</span>
                  </a>
                  {entry.joined_date && (
                    <span className="font-mono-tabular text-xs text-slate-500">
                      {entry.joined_date}
                    </span>
                  )}
                </div>
                {entry.notes && (
                  <p className="mt-2 text-xs text-slate-600">{entry.notes}</p>
                )}
                <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditModal(entry)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>አስተካክል</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingEntry(entry)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ሰርዝ</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add / Edit Roster Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white sm:max-w-lg sm:rounded-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingEntry
                  ? 'የክፍል አባል/ተጠሪ መረጃ ማስተካከያ'
                  : 'የአገልግሎት ክፍል ተጠሪ እና አባል መመዝገቢያ'}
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
                  ሙሉ ስም (Full Name) <span className="text-rose-800">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="የተጠሪው ወይም የአባሉ ሙሉ ስም"
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    ስልክ ቁጥር (Phone) <span className="text-rose-800">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="0911 00 00 00"
                    className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    የገቡበት ቀን (Joined Date)
                  </label>
                  <input
                    type="date"
                    value={form.joined_date}
                    onChange={(e) => setForm({ ...form, joined_date: e.target.value })}
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    የአገልግሎት ክፍል (Department)
                  </label>
                  <select
                    value={lockedDepartment ?? form.department}
                    disabled={Boolean(lockedDepartment)}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none disabled:bg-slate-100"
                  >
                    {MINISTRY_DEPARTMENTS.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    ኃላፊነት / ሚና (Role)
                  </label>
                  <select
                    value={form.role_title}
                    onChange={(e) => handleRoleChange(e.target.value)}
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  >
                    {DEPARTMENT_ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.value} ({r.english})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={form.is_leader}
                  onChange={(e) => setForm({ ...form, is_leader: e.target.checked })}
                  className="h-4 w-4 accent-rose-900"
                />
                <span className="font-medium text-slate-800">
                  የአገልግሎት ክፍል ተጠሪ ነው (Mark as Department Leader)
                </span>
              </label>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  ተጨማሪ ማስታወሻ (Notes)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="የኃላፊነት ዝርዝር ወይም የአገልግሎት ማስታወሻ..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                />
              </div>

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
      {deletingEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">መረጃ መሰረዝ</h3>
            <p className="mt-2 text-sm text-slate-600">
              <strong>{deletingEntry.full_name}</strong>ን ከ{deletingEntry.department} ዝርዝር
              ላይ ለመሰረዝ እርግጠኛ ነዎት?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingEntry(null)}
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
