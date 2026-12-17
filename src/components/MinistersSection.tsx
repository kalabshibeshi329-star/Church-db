import {
  Briefcase,
  Clock,
  Download,
  Eye,
  Pencil,
  Phone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import {
  GENDER_OPTIONS,
  MINISTER_CATEGORIES,
  MINISTER_STATUS_OPTIONS,
  type MinisterCategory,
  type MinisterInput,
  type MinisterRecord,
  MINISTRY_SECTORS,
} from '../types/member';
import { exportMinistersToCsv } from '../utils/csvExport';

interface MinistersSectionProps {
  ministers: MinisterRecord[];
  loading: boolean;
  error: string | null;
  onSave: (input: MinisterInput, existingId?: string) => Promise<void>;
  onDelete: (record: MinisterRecord) => Promise<void>;
  onRetry: () => void;
}

function createDefaultForm(category: MinisterCategory): MinisterInput {
  return {
    full_name: '',
    phone: '',
    address: '',
    gender: 'ወንድ',
    minister_category: category,
    ministry_sector: MINISTRY_SECTORS[0].value,
    occupation_or_support: '',
    application_status:
      category === 'ለሙሉ ጊዜ አገልግሎት አመልካች' ? 'በሂደት ላይ (Pending)' : 'ንቁ አገልጋይ',
    start_or_application_date: new Date().toISOString().slice(0, 10),
    training_or_spiritual_note: '',
    notes: '',
  };
}

export function MinistersSection({
  ministers,
  loading,
  error,
  onSave,
  onDelete,
  onRetry,
}: MinistersSectionProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | MinisterCategory>('all');
  const [sectorFilter, setSectorFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MinisterRecord | null>(null);
  const [viewingRecord, setViewingRecord] = useState<MinisterRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<MinisterRecord | null>(null);

  const [form, setForm] = useState<MinisterInput>(createDefaultForm('የሙሉ ጊዜ አገልጋይ'));
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const counts = useMemo(() => {
    const fullTime = ministers.filter(
      (m) => m.minister_category === 'የሙሉ ጊዜ አገልጋይ'
    ).length;
    const selfSupporting = ministers.filter(
      (m) => m.minister_category === 'እራስ አገዝ አገልጋይ'
    ).length;
    const applicants = ministers.filter(
      (m) => m.minister_category === 'ለሙሉ ጊዜ አገልግሎት አመልካች'
    ).length;
    return { total: ministers.length, fullTime, selfSupporting, applicants };
  }, [ministers]);

  const filteredMinisters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ministers.filter((m) => {
      const matchesQuery =
        !q ||
        m.full_name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.ministry_sector.toLowerCase().includes(q);
      const matchesCat =
        categoryFilter === 'all' || m.minister_category === categoryFilter;
      const matchesSector =
        sectorFilter === 'all' || m.ministry_sector === sectorFilter;
      return matchesQuery && matchesCat && matchesSector;
    });
  }, [ministers, searchQuery, categoryFilter, sectorFilter]);

  const openFormWithCategory = (category: MinisterCategory) => {
    setEditingRecord(null);
    setForm(createDefaultForm(category));
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (record: MinisterRecord) => {
    setEditingRecord(record);
    setForm({
      full_name: record.full_name,
      phone: record.phone,
      address: record.address ?? '',
      gender: record.gender,
      minister_category: record.minister_category,
      ministry_sector: record.ministry_sector,
      occupation_or_support: record.occupation_or_support ?? '',
      application_status: record.application_status,
      start_or_application_date: record.start_or_application_date ?? '',
      training_or_spiritual_note: record.training_or_spiritual_note ?? '',
      notes: record.notes ?? '',
    });
    setFormError(null);
    setFormOpen(true);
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
          address: form.address.trim(),
          occupation_or_support: form.occupation_or_support.trim(),
          training_or_spiritual_note: form.training_or_spiritual_note.trim(),
          notes: form.notes.trim(),
        },
        editingRecord?.id
      );
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'መረጃውን ማስቀመጥ አልተቻለም።');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRecord) return;
    setDeleting(true);
    try {
      await onDelete(deletingRecord);
      setDeletingRecord(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-indigo-600" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                አጠቃላይ አገልጋዮች እና አመልካቾች
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
                {counts.total}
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
                የሙሉ ጊዜ አገልጋዮች (Full-Time)
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-rose-900">
                {counts.fullTime}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-800">
              <UserCheck className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-teal-600" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                እራስ አገዝ አገልጋዮች (Self-Supporting)
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-teal-800">
                {counts.selfSupporting}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-amber-500" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                ለሙሉ ጊዜ ያመለከቱ (Applicants)
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-amber-700">
                {counts.applicants}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* Direct Registration Form Triggers for the 3 Minister Categories */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              የአገልጋዮች መመዝገቢያ ፎርሞች (Minister Registration Forms)
            </h2>
            <p className="text-xs text-slate-500">
              በምድብ በመምረጥ ቀጥታ የመመዝገቢያ ፎርሙን ይክፈቱ።
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openFormWithCategory('የሙሉ ጊዜ አገልጋይ')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-800 to-rose-900 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs hover:from-rose-900 hover:to-rose-950"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>የሙሉ ጊዜ አገልጋይ</span>
            </button>
            <button
              type="button"
              onClick={() => openFormWithCategory('እራስ አገዝ አገልጋይ')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-teal-900 hover:bg-teal-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>እራስ አገዝ አገልጋይ ፎርም</span>
            </button>
            <button
              type="button"
              onClick={() => openFormWithCategory('ለሙሉ ጊዜ አገልግሎት አመልካች')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-amber-950 hover:bg-amber-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ለሙሉ ጊዜ አመልካች ፎርም</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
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
                placeholder="በስም፣ ስልክ ወይም የአገልግሎት ዘርፍ ይፈልጉ..."
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'all' | MinisterCategory)
              }
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
            >
              <option value="all">ሁሉም ምድቦች (All Categories)</option>
              {MINISTER_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
            >
              <option value="all">ሁሉም የአገልግሎት ዘርፎች (All Sectors)</option>
              {MINISTRY_SECTORS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.value}
                </option>
              ))}
            </select>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => exportMinistersToCsv(filteredMinisters)}
              disabled={filteredMinisters.length === 0}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold whitespace-nowrap text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 xl:w-auto"
            >
              <Download className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>Excel (.xlsx) አውርድ</span>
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
      ) : filteredMinisters.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
            <Briefcase className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            የአገልጋዮች እና የሙሉ ጊዜ አመልካቾች መዝገብ
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            የሙሉ ጊዜ አገልጋዮችን (ከአገልግሎት ዘርፋቸው ጋር)፣ እራስ አገዝ አገልጋዮችን እና ለሙሉ ጊዜ አገልግሎት
            ያመለከቱትን ከላይ ባሉት ፎርሞች ይመዝግቡ።
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-gradient-to-r from-teal-50/70 via-slate-50 to-amber-50/60 text-xs font-semibold text-slate-700">
                    <th className="px-4 py-3.5 whitespace-nowrap">ሙሉ ስም</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">ስልክ</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">ምድብ (Category)</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">የአገልግሎት ዘርፍ</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">ሁኔታ</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">እርምጃዎች</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMinisters.map((item, idx) => {
                    const tones = [
                      'bg-rose-100 text-rose-800',
                      'bg-teal-100 text-teal-800',
                      'bg-amber-100 text-amber-800',
                      'bg-indigo-100 text-indigo-800',
                    ];
                    const avatarTone = tones[idx % tones.length];
                    return (
                      <tr key={item.id} className="transition-colors hover:bg-teal-50/30">
                        <td className="px-4 py-3.5 font-medium text-slate-900">
                          <button
                            type="button"
                            onClick={() => setViewingRecord(item)}
                            className="inline-flex items-center gap-2.5 text-left hover:text-rose-900 hover:underline"
                          >
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${avatarTone}`}
                              aria-hidden="true"
                            >
                              {item.full_name.trim().charAt(0) || 'አ'}
                            </span>
                            <span className="font-semibold">{item.full_name}</span>
                          </button>
                        </td>
                        <td className="font-mono-tabular px-4 py-3.5 whitespace-nowrap text-slate-700">
                          {item.phone}
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">
                          <span
                            className={
                              item.minister_category === 'የሙሉ ጊዜ አገልጋይ'
                                ? 'font-semibold text-rose-900'
                                : item.minister_category === 'እራስ አገዝ አገልጋይ'
                                  ? 'font-semibold text-teal-800'
                                  : 'font-semibold text-amber-800'
                            }
                          >
                            {item.minister_category}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">{item.ministry_sector}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">
                          {item.application_status}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setViewingRecord(item)}
                              className="rounded-md p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
                              aria-label={`${item.full_name} ዝርዝር`}
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="rounded-md p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-900"
                              aria-label={`${item.full_name} አስተካክል`}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingRecord(item)}
                              className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-700"
                              aria-label={`${item.full_name} ሰርዝ`}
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
            {filteredMinisters.map((item) => (
              <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <button
                  type="button"
                  onClick={() => setViewingRecord(item)}
                  className="text-left text-base font-semibold text-slate-900 hover:text-rose-900"
                >
                  {item.full_name}
                </button>
                <p className="mt-0.5 text-xs text-slate-600">
                  {item.minister_category} · {item.ministry_sector}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <a
                    href={`tel:${item.phone}`}
                    className="font-mono-tabular inline-flex items-center gap-1 text-sm font-medium text-rose-900"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.phone}</span>
                  </a>
                  <span>· {item.application_status}</span>
                </div>
                <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setViewingRecord(item)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>ዝርዝር</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>አስተካክል</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingRecord(item)}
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

      {/* Add / Edit Minister Form Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white sm:max-w-2xl sm:rounded-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {editingRecord
                    ? 'የአገልጋይ መረጃ ማስተካከያ'
                    : form.minister_category === 'እራስ አገዝ አገልጋይ'
                      ? 'የእራስ አገዝ አገልጋዮች መመዝገቢያ ፎርም'
                      : form.minister_category === 'ለሙሉ ጊዜ አገልግሎት አመልካች'
                        ? 'ለሙሉ ጊዜ አገልግሎት ያመለከቱ አገልጋዮች መመዝገቢያ ፎርም'
                        : 'የሙሉ ጊዜ አገልጋይ መመዝገቢያ ፎርም'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  ምድብ፣ የአገልግሎት ዘርፍ እና አስፈላጊ መረጃዎችን ይሙሉ።
                </p>
              </div>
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
                  የአገልጋይ ምድብ (Minister Category)
                </label>
                <select
                  value={form.minister_category}
                  onChange={(e) => {
                    const nextCat = e.target.value as MinisterCategory;
                    setForm({
                      ...form,
                      minister_category: nextCat,
                      application_status:
                        nextCat === 'ለሙሉ ጊዜ አገልግሎት አመልካች'
                          ? 'በሂደት ላይ (Pending)'
                          : 'ንቁ አገልጋይ',
                    });
                  }}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                >
                  {MINISTER_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label} ({c.english})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    ሙሉ ስም (Full Name) <span className="text-rose-800">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="የአገልጋዩ / የአመልካቹ ሙሉ ስም"
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  />
                </div>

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
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">ጾታ</span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                    {GENDER_OPTIONS.map((g) => (
                      <button
                        key={g.value}
                        type="button"
                        onClick={() => setForm({ ...form, gender: g.value })}
                        className={`min-h-[36px] rounded-md text-sm font-medium ${
                          form.gender === g.value
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    የአገልግሎት ዘርፍ (Ministry Sector)
                  </label>
                  <select
                    value={form.ministry_sector}
                    onChange={(e) => setForm({ ...form, ministry_sector: e.target.value })}
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  >
                    {MINISTRY_SECTORS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.value}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    {form.minister_category === 'እራስ አገዝ አገልጋይ'
                      ? 'የራስ አገዝ የስራ / የገቢ ዘርፍ'
                      : 'የአገልግሎት / የስራ ድጋፍ ሁኔታ'}
                  </label>
                  <input
                    type="text"
                    value={form.occupation_or_support}
                    onChange={(e) =>
                      setForm({ ...form, occupation_or_support: e.target.value })
                    }
                    placeholder={
                      form.minister_category === 'እራስ አገዝ አገልጋይ'
                        ? 'ለምሳሌ፦ መምህር፣ ነጋዴ፣ መሐንዲስ...'
                        : 'ለምሳሌ፦ በቤተክርስትያን ድጋፍ / የሙሉ ጊዜ...'
                    }
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    አድራሻ (Address)
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="ክፍለ ከተማ / ወረዳ"
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    {form.minister_category === 'ለሙሉ ጊዜ አገልግሎት አመልካች'
                      ? 'የማመልከቻ ቀን (Application Date)'
                      : 'አገልግሎት የጀመሩበት ቀን (Start Date)'}
                  </label>
                  <input
                    type="date"
                    value={form.start_or_application_date}
                    onChange={(e) =>
                      setForm({ ...form, start_or_application_date: e.target.value })
                    }
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    ሁኔታ (Status)
                  </label>
                  <select
                    value={form.application_status}
                    onChange={(e) =>
                      setForm({ ...form, application_status: e.target.value })
                    }
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                  >
                    {MINISTER_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  የስነ-መለኮት ስልጠና / መንፈሳዊ ልምድ (Training &amp; Spiritual Background)
                </label>
                <textarea
                  rows={2}
                  value={form.training_or_spiritual_note}
                  onChange={(e) =>
                    setForm({ ...form, training_or_spiritual_note: e.target.value })
                  }
                  placeholder="የመጽሐፍ ቅዱስ ኮሌጅ ስልጠና፣ የቀድሞ አገልግሎት ልምድ፣ ጥሪ..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  ተጨማሪ ማስታወሻ (Notes)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="ተጨማሪ ማስታወሻ..."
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

      {/* View Minister Details Modal */}
      {viewingRecord && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white sm:max-w-lg sm:rounded-xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {viewingRecord.full_name}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {viewingRecord.minister_category} · {viewingRecord.ministry_sector}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 overflow-y-auto p-6 text-sm">
              <dl className="divide-y divide-slate-100 border-b border-slate-100">
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">ስልክ</dt>
                  <dd className="font-mono-tabular font-medium text-slate-900">
                    {viewingRecord.phone}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">አድራሻ</dt>
                  <dd className="font-medium text-slate-900">
                    {viewingRecord.address || '—'}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">ሁኔታ</dt>
                  <dd className="font-medium text-slate-900">
                    {viewingRecord.application_status}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">የስራ/የድጋፍ ዘርፍ</dt>
                  <dd className="font-medium text-slate-900">
                    {viewingRecord.occupation_or_support || '—'}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">ቀን</dt>
                  <dd className="font-mono-tabular font-medium text-slate-900">
                    {viewingRecord.start_or_application_date || '—'}
                  </dd>
                </div>
              </dl>

              <div>
                <h3 className="mb-1 text-xs font-semibold text-slate-500">
                  የስልጠና / መንፈሳዊ ልምድ
                </h3>
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 whitespace-pre-wrap text-slate-800">
                  {viewingRecord.training_or_spiritual_note || 'አልተገለጸም።'}
                </p>
              </div>
              <div>
                <h3 className="mb-1 text-xs font-semibold text-slate-500">ተጨማሪ ማስታወሻ</h3>
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 whitespace-pre-wrap text-slate-800">
                  {viewingRecord.notes || 'የለም።'}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                ዝጋ
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewingRecord;
                  setViewingRecord(null);
                  openEditModal(target);
                }}
                className="min-h-[40px] rounded-lg bg-rose-900 px-4 py-2 text-sm font-medium text-white"
              >
                አስተካክል
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">መረጃ መሰረዝ</h3>
            <p className="mt-2 text-sm text-slate-600">
              የ<strong>{deletingRecord.full_name}</strong>ን መረጃ ከአገልጋዮች መዝገብ ላይ ለመሰረዝ
              እርግጠኛ ነዎት?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingRecord(null)}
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
