import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Eye,
  FilePlus2,
  Layers,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import {
  type ChurchMember,
  type DepartmentReport,
  type DepartmentReportInput,
  type DepartmentRosterEntry,
  MINISTRY_DEPARTMENTS,
  REPORT_FREQUENCY_OPTIONS,
  REPORT_STATUS_OPTIONS,
} from '../types/member';
import { exportDepartmentReportsToCsv } from '../utils/csvExport';

interface DepartmentReportsSectionProps {
  reports: DepartmentReport[];
  members: ChurchMember[];
  roster: DepartmentRosterEntry[];
  loading: boolean;
  error: string | null;
  onSave: (input: DepartmentReportInput, existingId?: string) => Promise<void>;
  onDelete: (report: DepartmentReport) => Promise<void>;
  onRetry: () => void;
  lockedDepartment?: string | null;
  isSeniorPastor?: boolean;
}

type PortalViewMode = 'portal' | 'reports';

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function createDefaultReportForm(department = MINISTRY_DEPARTMENTS[0].value): DepartmentReportInput {
  return {
    department,
    report_frequency: REPORT_FREQUENCY_OPTIONS[1],
    report_period: '',
    report_date: getTodayIso(),
    submitted_by: '',
    submitter_phone: '',
    participants_count: 0,
    programs_held_count: 0,
    new_souls_or_members_count: 0,
    performance_score: 80,
    planned_activities: '',
    activities_summary: '',
    pending_activities: '',
    budget_and_resources_note: '',
    challenges_and_requests: '',
    next_period_plan: '',
    leadership_feedback: '',
    status: REPORT_STATUS_OPTIONS[0],
  };
}

function clampPerformanceScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

const SECTOR_THEMES = [
  {
    topBar: 'bg-rose-700',
    iconBox: 'bg-rose-50 text-rose-800 border-rose-200/70',
    scoreText: 'text-rose-800',
    barFill: 'bg-rose-700',
    buttonBg: 'bg-gradient-to-r from-rose-800 to-rose-900 hover:from-rose-900 hover:to-rose-950',
  },
  {
    topBar: 'bg-indigo-600',
    iconBox: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
    scoreText: 'text-indigo-700',
    barFill: 'bg-indigo-600',
    buttonBg: 'bg-gradient-to-r from-indigo-700 to-indigo-800 hover:from-indigo-800 hover:to-indigo-900',
  },
  {
    topBar: 'bg-emerald-600',
    iconBox: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    scoreText: 'text-emerald-700',
    barFill: 'bg-emerald-600',
    buttonBg: 'bg-gradient-to-r from-emerald-700 to-emerald-800 hover:from-emerald-800 hover:to-emerald-900',
  },
  {
    topBar: 'bg-amber-500',
    iconBox: 'bg-amber-50 text-amber-700 border-amber-200/70',
    scoreText: 'text-amber-700',
    barFill: 'bg-amber-500',
    buttonBg: 'bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800',
  },
  {
    topBar: 'bg-teal-600',
    iconBox: 'bg-teal-50 text-teal-700 border-teal-200/70',
    scoreText: 'text-teal-700',
    barFill: 'bg-teal-600',
    buttonBg: 'bg-gradient-to-r from-teal-700 to-teal-800 hover:from-teal-800 hover:to-teal-900',
  },
  {
    topBar: 'bg-violet-600',
    iconBox: 'bg-violet-50 text-violet-700 border-violet-200/70',
    scoreText: 'text-violet-700',
    barFill: 'bg-violet-600',
    buttonBg: 'bg-gradient-to-r from-violet-700 to-violet-800 hover:from-violet-800 hover:to-violet-900',
  },
  {
    topBar: 'bg-sky-600',
    iconBox: 'bg-sky-50 text-sky-700 border-sky-200/70',
    scoreText: 'text-sky-700',
    barFill: 'bg-sky-600',
    buttonBg: 'bg-gradient-to-r from-sky-700 to-sky-800 hover:from-sky-800 hover:to-sky-900',
  },
  {
    topBar: 'bg-orange-600',
    iconBox: 'bg-orange-50 text-orange-700 border-orange-200/70',
    scoreText: 'text-orange-700',
    barFill: 'bg-orange-600',
    buttonBg: 'bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800',
  },
];

export function DepartmentReportsSection({
  reports,
  members,
  roster,
  loading,
  error,
  onSave,
  onDelete,
  onRetry,
  lockedDepartment,
  isSeniorPastor = true,
}: DepartmentReportsSectionProps) {
  const [viewMode, setViewMode] = useState<PortalViewMode>('portal');
  const [portalSearchQuery, setPortalSearchQuery] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [frequencyFilter, setFrequencyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<DepartmentReport | null>(null);
  const [viewingReport, setViewingReport] = useState<DepartmentReport | null>(null);
  const [deletingReport, setDeletingReport] = useState<DepartmentReport | null>(null);

  const [form, setForm] = useState<DepartmentReportInput>(() => createDefaultReportForm());
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const effectiveDepartmentFilter = lockedDepartment ?? departmentFilter;
  const scopedReports = useMemo(
    () => (lockedDepartment ? reports.filter((r) => r.department === lockedDepartment) : reports),
    [reports, lockedDepartment]
  );
  const lockedSectorMeta = useMemo(
    () =>
      lockedDepartment
        ? MINISTRY_DEPARTMENTS.find((d) => d.value === lockedDepartment) ?? null
        : null,
    [lockedDepartment]
  );

  const portalStats = useMemo(() => {
    const totalReports = scopedReports.length;
    const pendingReports = scopedReports.filter((r) => r.status === 'ቀርቧል').length;
    const avgPerformance =
      totalReports > 0
        ? Math.round(
            scopedReports.reduce(
              (acc, r) => acc + clampPerformanceScore(r.performance_score ?? 0),
              0
            ) / totalReports
          )
        : 0;
    const totalPrograms = scopedReports.reduce(
      (acc, r) => acc + Math.max(0, r.programs_held_count ?? 0),
      0
    );
    const totalNewSouls = scopedReports.reduce(
      (acc, r) => acc + Math.max(0, r.new_souls_or_members_count ?? 0),
      0
    );

    const sectorCards = MINISTRY_DEPARTMENTS.map((dept) => {
      const deptMembersCount = members.filter((m) => m.department === dept.value).length;
      const deptRosterEntries = roster.filter((r) => r.department === dept.value);
      const deptLeaders = deptRosterEntries.filter((r) => r.is_leader);
      const deptReports = scopedReports.filter((r) => r.department === dept.value);
      const deptAvgScore =
        deptReports.length > 0
          ? Math.round(
              deptReports.reduce(
                (acc, r) => acc + clampPerformanceScore(r.performance_score ?? 0),
                0
              ) / deptReports.length
            )
          : null;
      const latestReport = deptReports[0] ?? null;
      const primaryLeader = deptLeaders[0] ?? null;

      return {
        ...dept,
        deptMembersCount,
        deptRosterCount: deptRosterEntries.length,
        deptLeadersCount: deptLeaders.length,
        primaryLeader,
        deptReports,
        deptReportsCount: deptReports.length,
        deptAvgScore,
        latestReport,
      };
    });

    return {
      totalReports,
      pendingReports,
      avgPerformance,
      totalPrograms,
      totalNewSouls,
      sectorCards,
    };
  }, [scopedReports, members, roster]);

  const filteredSectorCards = useMemo(() => {
    const q = portalSearchQuery.trim().toLowerCase();
    if (!q) return portalStats.sectorCards;
    return portalStats.sectorCards.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.value.toLowerCase().includes(q) ||
        s.english.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        (s.primaryLeader?.full_name.toLowerCase().includes(q) ?? false)
    );
  }, [portalStats.sectorCards, portalSearchQuery]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedReports.filter((r) => {
      const matchesQuery =
        !q ||
        r.department.toLowerCase().includes(q) ||
        r.report_period.toLowerCase().includes(q) ||
        r.submitted_by.toLowerCase().includes(q) ||
        (r.planned_activities ?? '').toLowerCase().includes(q) ||
        r.activities_summary.toLowerCase().includes(q);
      const matchesDept =
        effectiveDepartmentFilter === 'all' || r.department === effectiveDepartmentFilter;
      const matchesFreq = frequencyFilter === 'all' || r.report_frequency === frequencyFilter;
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      return matchesQuery && matchesDept && matchesFreq && matchesStatus;
    });
  }, [scopedReports, searchQuery, effectiveDepartmentFilter, frequencyFilter, statusFilter]);

  const openAddModalForDepartment = (departmentValue?: string) => {
    const targetDept = lockedDepartment ?? departmentValue ?? MINISTRY_DEPARTMENTS[0].value;
    const deptLeader = roster.find((r) => r.department === targetDept && r.is_leader);
    setEditingReport(null);
    setForm({
      ...createDefaultReportForm(targetDept),
      submitted_by: deptLeader?.full_name ?? '',
      submitter_phone: deptLeader?.phone ?? '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (report: DepartmentReport) => {
    setEditingReport(report);
    setForm({
      department: report.department,
      report_frequency: report.report_frequency || REPORT_FREQUENCY_OPTIONS[1],
      report_period: report.report_period,
      report_date: report.report_date,
      submitted_by: report.submitted_by,
      submitter_phone: report.submitter_phone ?? '',
      participants_count: report.participants_count ?? 0,
      programs_held_count: report.programs_held_count ?? 0,
      new_souls_or_members_count: report.new_souls_or_members_count ?? 0,
      performance_score: clampPerformanceScore(report.performance_score ?? 0),
      planned_activities: report.planned_activities ?? '',
      activities_summary: report.activities_summary,
      pending_activities: report.pending_activities ?? '',
      budget_and_resources_note: report.budget_and_resources_note ?? '',
      challenges_and_requests: report.challenges_and_requests ?? '',
      next_period_plan: report.next_period_plan ?? '',
      leadership_feedback: report.leadership_feedback ?? '',
      status: report.status,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const openSectorReports = (departmentValue: string) => {
    setDepartmentFilter(departmentValue);
    setViewMode('reports');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.report_period.trim() || !form.submitted_by.trim() || !form.activities_summary.trim()) {
      setFormError('እባክዎ የሪፖርት ወቅት፣ ሪፖርት አቅራቢ እና የተከናወኑ ስራዎችን ያስገቡ።');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          ...form,
          report_period: form.report_period.trim(),
          submitted_by: form.submitted_by.trim(),
          submitter_phone: form.submitter_phone.trim(),
          participants_count: Math.max(0, Number(form.participants_count) || 0),
          programs_held_count: Math.max(0, Number(form.programs_held_count) || 0),
          new_souls_or_members_count: Math.max(0, Number(form.new_souls_or_members_count) || 0),
          performance_score: clampPerformanceScore(Number(form.performance_score)),
          planned_activities: form.planned_activities.trim(),
          activities_summary: form.activities_summary.trim(),
          pending_activities: form.pending_activities.trim(),
          budget_and_resources_note: form.budget_and_resources_note.trim(),
          challenges_and_requests: form.challenges_and_requests.trim(),
          next_period_plan: form.next_period_plan.trim(),
          leadership_feedback: form.leadership_feedback.trim(),
        },
        editingReport?.id
      );
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'ሪፖርቱን ማስቀመጥ አልተቻለም።');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingReport) return;
    setDeleting(true);
    try {
      await onDelete(deletingReport);
      setDeletingReport(null);
    } finally {
      setDeleting(false);
    }
  };

  const getDepartmentLabel = (deptValue: string) =>
    MINISTRY_DEPARTMENTS.find((d) => d.value === deptValue)?.label ?? deptValue;

  const activeSingleSector = lockedDepartment
    ? portalStats.sectorCards.find((s) => s.value === lockedDepartment) ?? null
    : null;
  const effectiveViewMode: PortalViewMode = lockedDepartment ? 'reports' : viewMode;

  return (
    <div className="space-y-5">
      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {lockedDepartment && activeSingleSector ? (
          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
            <div className="h-1 bg-indigo-600" />
            <div className="flex items-start justify-between gap-3 p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  የክፍሉ ምዕመናን እና ተጠሪዎች
                </p>
                <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
                  {activeSingleSector.deptMembersCount}
                </p>
                <p className="font-mono-tabular mt-1 text-xs font-medium text-indigo-700">
                  ተጠሪዎች፦ {activeSingleSector.deptLeadersCount}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                <Users className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
            <div className="h-1 bg-indigo-600" />
            <div className="flex items-start justify-between gap-3 p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  የአገልግሎት ዘርፎች (Sectors)
                </p>
                <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
                  {MINISTRY_DEPARTMENTS.length}
                </p>
                <p className="mt-1 text-xs font-medium text-indigo-700">
                  ሁሉም የቤተክርስትያን ክፍሎች
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                <Layers className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-amber-500" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                የቀረቡ ሪፖርቶች (Reports)
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
                {portalStats.totalReports}
              </p>
              <p className="font-mono-tabular mt-1 text-xs font-medium text-amber-700">
                ምላሽ የሚጠብቁ፦ {portalStats.pendingReports}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-rose-800" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                አማካይ የስራ አፈጻጸም (Avg Score)
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-rose-900">
                {portalStats.avgPerformance}%
              </p>
              <p className="mt-1 text-xs text-slate-500">በቀረቡ ሪፖርቶች መሠረት</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-800">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-emerald-600" />
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                መርሃ ግብሮች እና አዲስ ነፍሳት
              </p>
              <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
                {portalStats.totalPrograms}
              </p>
              <p className="font-mono-tabular mt-1 text-xs font-medium text-emerald-700">
                አዲስ የተቀላቀሉ / ነፍሳት፦ {portalStats.totalNewSouls}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* Portal Header / View Switcher */}
      {lockedDepartment && lockedSectorMeta ? (
        <div className="flex flex-col gap-4 rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              የ{lockedSectorMeta.label} ፖርታል ({lockedSectorMeta.english})
            </h2>
            <p className="mt-1 text-xs text-slate-600">{lockedSectorMeta.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportDepartmentReportsToCsv(filteredReports)}
              disabled={filteredReports.length === 0}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 sm:text-sm"
            >
              <Download className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => openAddModalForDepartment(lockedDepartment)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-800 to-rose-900 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs hover:from-rose-900 hover:to-rose-950 sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>የስራ አፈጻጸም ሙላ</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode('portal')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${
                viewMode === 'portal'
                  ? 'bg-white text-rose-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-4 w-4 shrink-0 text-rose-800" aria-hidden="true" />
              <span>የአገልግሎት ዘርፎች ፖርታል ({MINISTRY_DEPARTMENTS.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('reports')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${
                viewMode === 'reports'
                  ? 'bg-white text-rose-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
              <span>የቀረቡ ሪፖርቶች ({scopedReports.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportDepartmentReportsToCsv(filteredReports)}
              disabled={filteredReports.length === 0}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 sm:text-sm"
            >
              <Download className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                openAddModalForDepartment(
                  departmentFilter !== 'all' ? departmentFilter : undefined
                )
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-800 to-rose-900 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs hover:from-rose-900 hover:to-rose-950 sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>የስራ አፈጻጸም ሙላ</span>
            </button>
          </div>
        </div>
      )}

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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : effectiveViewMode === 'portal' ? (
        /* =================================================================
         * 1. MINISTRY SECTORS PORTAL VIEW
         * ================================================================= */
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                ሁሉም የአገልግሎት ዘርፎች እና የስራ አፈጻጸም መሙያ ፖርታል
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                እያንዳንዱ የአገልግሎት ክፍል የራሱን የስራ አፈጻጸም ሪፖርት በቀጥታ እዚህ መሙላት እና የቀረቡ ሪፖርቶችን መከታተል ይችላል።
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={portalSearchQuery}
                onChange={(e) => setPortalSearchQuery(e.target.value)}
                placeholder="የአገልግሎት ዘርፍ ይፈልጉ..."
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredSectorCards.map((sector, idx) => {
              const theme = SECTOR_THEMES[idx % SECTOR_THEMES.length];
              return (
                <article
                  key={sector.value}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs transition-all hover:border-slate-300 hover:shadow-sm"
                >
                  <div className={`h-1.5 w-full ${theme.topBar}`} />
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${theme.iconBox}`}
                            aria-hidden="true"
                          >
                            {sector.label.trim().charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-slate-900">
                              {sector.label}
                            </h3>
                            <p className="mt-0.5 text-xs font-medium text-slate-500">
                              {sector.english}
                            </p>
                          </div>
                        </div>
                        {sector.deptAvgScore !== null ? (
                          <span
                            className={`font-mono-tabular shrink-0 text-sm font-bold ${theme.scoreText}`}
                          >
                            {sector.deptAvgScore}%
                          </span>
                        ) : (
                          <span className="shrink-0 text-xs text-slate-400">ገና አልተሞላም</span>
                        )}
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-slate-600">
                        {sector.description}
                      </p>

                      {/* Performance bar */}
                      <div className="mt-3.5">
                        <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
                          <span>አማካይ የስራ አፈጻጸም</span>
                          <span className={`font-mono-tabular font-semibold ${theme.scoreText}`}>
                            {sector.deptAvgScore !== null ? `${sector.deptAvgScore}%` : '—'}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${theme.barFill}`}
                            style={{ width: `${sector.deptAvgScore ?? 0}%` }}
                          />
                        </div>
                      </div>

                      {/* Sector metadata line */}
                      <div className="mt-3.5 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span className="font-mono-tabular inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            ምዕመናን፦ {sector.deptMembersCount}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">
                            ተጠሪዎች፦ {sector.deptLeadersCount}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">
                            ሪፖርቶች፦ {sector.deptReportsCount}
                          </span>
                        </div>

                        {sector.primaryLeader && (
                          <p className="truncate text-slate-500">
                            ዋና ተጠሪ፦{' '}
                            <span className="font-medium text-slate-700">
                              {sector.primaryLeader.full_name}
                            </span>
                          </p>
                        )}

                        <p className="text-slate-500">
                          የመጨረሻ ሪፖርት፦{' '}
                          {sector.latestReport ? (
                            <span className="font-mono-tabular text-slate-700">
                              {sector.latestReport.report_date} ({sector.latestReport.report_period})
                            </span>
                          ) : (
                            <span>ገና አልቀረበም</span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3.5">
                      <button
                        type="button"
                        onClick={() => openAddModalForDepartment(sector.value)}
                        className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-all ${theme.buttonBg}`}
                      >
                        <FilePlus2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>አፈጻጸም ሙላ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openSectorReports(sector.value)}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span>ሪፖርቶች ({sector.deptReportsCount})</span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        /* =================================================================
         * 2. SUBMITTED PERFORMANCE REPORTS LEDGER VIEW
         * ================================================================= */
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="በክፍል፣ ወቅት፣ አቅራቢ ይፈልጉ..."
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                />
              </div>

              {lockedDepartment ? (
                <div className="flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                  ክፍል፦ {getDepartmentLabel(lockedDepartment)}
                </div>
              ) : (
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                >
                  <option value="all">ሁሉም የአገልግሎት ዘርፎች</option>
                  {MINISTRY_DEPARTMENTS.map((dept) => (
                    <option key={dept.value} value={dept.value}>
                      {dept.label}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={frequencyFilter}
                onChange={(e) => setFrequencyFilter(e.target.value)}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              >
                <option value="all">የሪፖርት ዓይነት (ሁሉም)</option>
                {REPORT_FREQUENCY_OPTIONS.map((freq) => (
                  <option key={freq} value={freq}>
                    {freq}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              >
                <option value="all">ሁኔታ (ሁሉም)</option>
                {REPORT_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {((!lockedDepartment && departmentFilter !== 'all') ||
              frequencyFilter !== 'all' ||
              statusFilter !== 'all' ||
              searchQuery.trim() !== '') && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span>
                  የተገኙ ሪፖርቶች፦{' '}
                  <strong className="font-mono-tabular text-slate-900">
                    {filteredReports.length}
                  </strong>
                  {!lockedDepartment &&
                    departmentFilter !== 'all' &&
                    ` · ${getDepartmentLabel(departmentFilter)}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setDepartmentFilter('all');
                    setFrequencyFilter('all');
                    setStatusFilter('all');
                  }}
                  className="font-semibold text-rose-900 hover:underline"
                >
                  ማጣሪያዎችን አጽዳ
                </button>
              </div>
            )}
          </div>

          {filteredReports.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
                <ClipboardList className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                {reports.length === 0
                  ? 'ገና የቀረበ የአገልግሎት ዘርፍ ሪፖርት የለም'
                  : 'በተመረጠው ማጣሪያ የተገኘ ሪፖርት የለም'}
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-600">
                ከእያንዳንዱ የአገልግሎት ዘርፍ የታቀዱና የተከናወኑ ስራዎችን፣ አፈጻጸምን (%) እና ተግዳሮቶችን እዚህ ይመዝግቡ።
              </p>
              <button
                type="button"
                onClick={() =>
                  openAddModalForDepartment(
                    departmentFilter !== 'all' ? departmentFilter : undefined
                  )
                }
                className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-rose-900 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-950"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>የስራ አፈጻጸም ሪፖርት አስገባ</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredReports.map((report) => {
                const score = clampPerformanceScore(report.performance_score ?? 0);
                return (
                  <article
                    key={report.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-slate-900">
                            {getDepartmentLabel(report.department)}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {report.report_frequency} <span aria-hidden="true">·</span>{' '}
                            {report.report_period} <span aria-hidden="true">·</span>{' '}
                            <span className="font-mono-tabular">{report.report_date}</span>
                          </p>
                        </div>
                        <div
                          className={`inline-flex shrink-0 items-center gap-1 text-xs font-semibold ${
                            report.status === 'ቀርቧል' ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {report.status === 'ቀርቧል' ? (
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{report.status}</span>
                        </div>
                      </div>

                      {/* Quantitative Mini Strip */}
                      <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        <div className="rounded-lg border border-rose-100 bg-rose-50/70 p-2.5 text-center">
                          <p className="text-[11px] font-medium text-rose-800">አፈጻጸም</p>
                          <p className="font-mono-tabular mt-0.5 text-sm font-bold text-rose-900">
                            {score}%
                          </p>
                        </div>
                        <div className="rounded-lg border border-indigo-100 bg-indigo-50/70 p-2.5 text-center">
                          <p className="text-[11px] font-medium text-indigo-800">መርሃ ግብር</p>
                          <p className="font-mono-tabular mt-0.5 text-sm font-bold text-indigo-950">
                            {report.programs_held_count ?? 0}
                          </p>
                        </div>
                        <div className="rounded-lg border border-sky-100 bg-sky-50/70 p-2.5 text-center">
                          <p className="text-[11px] font-medium text-sky-800">ተሳታፊ</p>
                          <p className="font-mono-tabular mt-0.5 text-sm font-bold text-sky-950">
                            {report.participants_count ?? 0}
                          </p>
                        </div>
                        <div className="rounded-lg border border-emerald-100 bg-emerald-50/70 p-2.5 text-center">
                          <p className="text-[11px] font-medium text-emerald-800">አዲስ ነፍሳት</p>
                          <p className="font-mono-tabular mt-0.5 text-sm font-bold text-emerald-800">
                            {report.new_souls_or_members_count ?? 0}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-rose-700 to-amber-500"
                          style={{ width: `${score}%` }}
                        />
                      </div>

                      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-700">
                        {report.activities_summary}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span>አቅራቢ፦ {report.submitted_by}</span>
                        {report.submitter_phone && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{report.submitter_phone}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => setViewingReport(report)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>ሙሉ ሪፖርት</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(report)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>አስተካክል</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingReport(report)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>ሰርዝ</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================
       * DETAILED WORK PERFORMANCE REPORT FORM MODAL
       * ================================================================= */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="performance-report-modal-title"
        >
          <div className="flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white sm:max-w-3xl sm:rounded-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2
                  id="performance-report-modal-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  {editingReport
                    ? 'የአገልግሎት ዘርፍ ስራ አፈጻጸም ማስተካከያ'
                    : 'የአገልግሎት ዘርፍ የስራ አፈጻጸም ሪፖርት መሙያ ፎርም'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  የታቀዱና የተከናወኑ ስራዎችን፣ ቁጥራዊ ውጤቶችን፣ ያልተከናወኑ ስራዎችን እና የቀጣይ እቅድን በዝርዝር ይሙሉ።
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="ዝጋ"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 overflow-y-auto p-6">
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                  {formError}
                </div>
              )}

              {/* Section 1: Sector & Period Info */}
              <fieldset className="space-y-4">
                <legend className="border-b border-slate-200 pb-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
                  1. መሰረታዊ የዘርፍ እና የሪፖርት መረጃ
                </legend>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      የአገልግሎት ዘርፍ (Sector) <span className="text-rose-800">*</span>
                    </label>
                    <select
                      value={lockedDepartment ?? form.department}
                      disabled={Boolean(lockedDepartment)}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none disabled:bg-slate-100"
                    >
                      {MINISTRY_DEPARTMENTS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label} ({d.english})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      የሪፖርት ዓይነት (Frequency)
                    </label>
                    <select
                      value={form.report_frequency}
                      onChange={(e) => setForm({ ...form, report_frequency: e.target.value })}
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                    >
                      {REPORT_FREQUENCY_OPTIONS.map((freq) => (
                        <option key={freq} value={freq}>
                          {freq}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      የሪፖርት ወቅት (Period) <span className="text-rose-800">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.report_period}
                      onChange={(e) => setForm({ ...form, report_period: e.target.value })}
                      placeholder="ለምሳሌ፦ ታኅሣሥ 2019 ወርሃዊ የስራ አፈጻጸም"
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      የቀረበበት ቀን
                    </label>
                    <input
                      type="date"
                      required
                      value={form.report_date}
                      onChange={(e) => setForm({ ...form, report_date: e.target.value })}
                      className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      ሪፖርት አቅራቢ / ተጠሪ <span className="text-rose-800">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.submitted_by}
                      onChange={(e) => setForm({ ...form, submitted_by: e.target.value })}
                      placeholder="የተጠሪው ሙሉ ስም"
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      የአቅራቢው ስልክ
                    </label>
                    <input
                      type="tel"
                      value={form.submitter_phone}
                      onChange={(e) => setForm({ ...form, submitter_phone: e.target.value })}
                      placeholder="0911 00 00 00"
                      className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      የአመራር ፍተሻ ሁኔታ
                    </label>
                    <select
                      value={form.status}
                      disabled={!isSeniorPastor}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none disabled:bg-slate-100"
                    >
                      {REPORT_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </fieldset>

              {/* Section 2: Quantitative Metrics */}
              <fieldset className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <legend className="px-1 text-xs font-bold tracking-wide text-slate-600 uppercase">
                  2. የስራ አፈጻጸም ቁጥራዊ መለኪያዎች (Metrics)
                </legend>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-sm font-medium text-slate-700">
                        አጠቃላይ የእቅድ አፈጻጸም መቶኛ (Performance Score %)
                      </label>
                      <span className="font-mono-tabular text-sm font-bold text-rose-900">
                        {clampPerformanceScore(form.performance_score)}%
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={clampPerformanceScore(form.performance_score)}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            performance_score: clampPerformanceScore(Number(e.target.value)),
                          })
                        }
                        className="h-2 flex-1 cursor-pointer accent-rose-900"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={form.performance_score}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            performance_score: clampPerformanceScore(Number(e.target.value)),
                          })
                        }
                        className="font-mono-tabular min-h-[38px] w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-center text-sm focus:border-rose-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      የተደረጉ መርሃ ግብሮች / ስብሰባዎች
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.programs_held_count}
                      onChange={(e) =>
                        setForm({ ...form, programs_held_count: Number(e.target.value) })
                      }
                      className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      አጠቃላይ የተሳታፊዎች ብዛት
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.participants_count}
                      onChange={(e) =>
                        setForm({ ...form, participants_count: Number(e.target.value) })
                      }
                      className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      አዲስ የተቀላቀሉ / ነፍሳት ብዛት
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.new_souls_or_members_count}
                      onChange={(e) =>
                        setForm({ ...form, new_souls_or_members_count: Number(e.target.value) })
                      }
                      className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                  </div>
                </div>
              </fieldset>

              {/* Section 3: Qualitative Work Performance */}
              <fieldset className="space-y-4">
                <legend className="border-b border-slate-200 pb-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
                  3. የታቀዱ፣ የተከናወኑ እና ቀሪ ስራዎች ዝርዝር
                </legend>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      የታቀዱ ዋና ዋና ስራዎች (Planned)
                    </label>
                    <textarea
                      rows={3}
                      value={form.planned_activities}
                      onChange={(e) => setForm({ ...form, planned_activities: e.target.value })}
                      placeholder="በዚህ ወቅት ለማከናወን የታቀዱ ዋና ዋና ተግባራት..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      የተከናወኑ ስራዎች እና ውጤቶች (Executed){' '}
                      <span className="text-rose-800">*</span>
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={form.activities_summary}
                      onChange={(e) => setForm({ ...form, activities_summary: e.target.value })}
                      placeholder="በተግባር የተሰሩ መንፈሳዊና አገልግሎት ስራዎች እና የተገኙ ፍሬዎች..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      ያልተከናወኑ ስራዎች እና ምክንያት (Pending)
                    </label>
                    <textarea
                      rows={2}
                      value={form.pending_activities}
                      onChange={(e) => setForm({ ...form, pending_activities: e.target.value })}
                      placeholder="ካልተሰሩ የቀሩ ተግባራት ካሉ ከነምክንያታቸው..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      የበጀት እና ንብረት አጠቃቀም (Budget &amp; Resources)
                    </label>
                    <textarea
                      rows={2}
                      value={form.budget_and_resources_note}
                      onChange={(e) =>
                        setForm({ ...form, budget_and_resources_note: e.target.value })
                      }
                      placeholder="የተመደበ በጀት፣ ወጪ ወይም የንብረት አጠቃቀም ማስታወሻ..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      ተግዳሮቶች እና የድጋፍ ጥያቄዎች (Challenges)
                    </label>
                    <textarea
                      rows={2}
                      value={form.challenges_and_requests}
                      onChange={(e) =>
                        setForm({ ...form, challenges_and_requests: e.target.value })
                      }
                      placeholder="ያጋጠሙ ችግሮች እና ከቤተክርስትያን አመራር የሚፈለግ ድጋፍ..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      የቀጣይ ጊዜ የስራ እቅድ (Next Period Plan)
                    </label>
                    <textarea
                      rows={2}
                      value={form.next_period_plan}
                      onChange={(e) => setForm({ ...form, next_period_plan: e.target.value })}
                      placeholder="በቀጣይ ሳምንት / ወር / ሩብ ዓመት ትኩረት የሚሰጣቸው ስራዎች..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    የዋና መጋቢ / አመራር ግብረመልስ (Leadership Review Feedback)
                  </label>
                  <textarea
                    rows={2}
                    readOnly={!isSeniorPastor}
                    value={form.leadership_feedback}
                    onChange={(e) => setForm({ ...form, leadership_feedback: e.target.value })}
                    placeholder={
                      isSeniorPastor
                        ? 'ሪፖርቱን ካዩ በኋላ የሚሰጥ የአመራር አስተያየት እና አቅጣጫ...'
                        : 'ይህ ክፍል በዋና መጋቢው የሚሞላ ነው (Read-only)'
                    }
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:border-rose-900 focus:bg-white focus:ring-2 focus:ring-rose-900/15 focus:outline-none read-only:cursor-not-allowed read-only:text-slate-600"
                  />
                </div>
              </fieldset>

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
                  {submitting ? 'በማስቀመጥ ላይ...' : 'የአፈጻጸም ሪፖርቱን አስቀምጥ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================
       * DETAILED VIEW REPORT MODAL
       * ================================================================= */}
      {viewingReport && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white sm:max-w-2xl sm:rounded-xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {getDepartmentLabel(viewingReport.department)}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {viewingReport.report_frequency} · {viewingReport.report_period} ·{' '}
                  <span className="font-mono-tabular">{viewingReport.report_date}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingReport(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="ዝጋ"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-6 text-sm">
              {/* Submitter & Status */}
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-slate-500">አቅራቢ፦</span>{' '}
                  <strong className="text-slate-900">{viewingReport.submitted_by}</strong>
                </div>
                <div>
                  <span className="text-slate-500">ስልክ፦</span>{' '}
                  <strong className="font-mono-tabular text-slate-900">
                    {viewingReport.submitter_phone || '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">ሁኔታ፦</span>{' '}
                  <strong className="text-slate-900">{viewingReport.status}</strong>
                </div>
              </div>

              {/* Quantitative KPIs */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <p className="text-[11px] text-slate-500">የስራ አፈጻጸም</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-rose-900">
                    {clampPerformanceScore(viewingReport.performance_score ?? 0)}%
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <p className="text-[11px] text-slate-500">መርሃ ግብሮች</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-slate-900">
                    {viewingReport.programs_held_count ?? 0}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <p className="text-[11px] text-slate-500">ተሳታፊዎች</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-slate-900">
                    {viewingReport.participants_count ?? 0}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <p className="text-[11px] text-slate-500">አዲስ ነፍሳት/አባላት</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-emerald-700">
                    {viewingReport.new_souls_or_members_count ?? 0}
                  </p>
                </div>
              </div>

              {/* Planned vs Executed */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="mb-1 text-xs font-semibold text-slate-500">
                    የታቀዱ ስራዎች (Planned)
                  </h3>
                  <p className="rounded-lg border border-slate-200 bg-white p-3 leading-relaxed whitespace-pre-wrap text-slate-800">
                    {viewingReport.planned_activities || 'አልተገለጸም።'}
                  </p>
                </div>

                <div>
                  <h3 className="mb-1 text-xs font-semibold text-slate-500">
                    የተከናወኑ ስራዎች እና ውጤት (Executed)
                  </h3>
                  <p className="rounded-lg border border-slate-200 bg-white p-3 leading-relaxed whitespace-pre-wrap text-slate-800">
                    {viewingReport.activities_summary}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="mb-1 text-xs font-semibold text-slate-500">
                    ያልተከናወኑ ስራዎች እና ምክንያት
                  </h3>
                  <p className="rounded-lg border border-slate-200 bg-white p-3 leading-relaxed whitespace-pre-wrap text-slate-800">
                    {viewingReport.pending_activities || 'ሁሉም የታቀዱ ስራዎች ተከናውነዋል።'}
                  </p>
                </div>

                <div>
                  <h3 className="mb-1 text-xs font-semibold text-slate-500">
                    የበጀት እና ንብረት አጠቃቀም
                  </h3>
                  <p className="rounded-lg border border-slate-200 bg-white p-3 leading-relaxed whitespace-pre-wrap text-slate-800">
                    {viewingReport.budget_and_resources_note || 'ምንም ማስታወሻ አልተገለጸም።'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="mb-1 text-xs font-semibold text-slate-500">
                    ተግዳሮቶች እና የድጋፍ ጥያቄዎች
                  </h3>
                  <p className="rounded-lg border border-slate-200 bg-white p-3 leading-relaxed whitespace-pre-wrap text-slate-800">
                    {viewingReport.challenges_and_requests || 'ምንም ጥያቄ አልቀረበም።'}
                  </p>
                </div>

                <div>
                  <h3 className="mb-1 text-xs font-semibold text-slate-500">
                    የቀጣይ ጊዜ የስራ እቅድ
                  </h3>
                  <p className="rounded-lg border border-slate-200 bg-white p-3 leading-relaxed whitespace-pre-wrap text-slate-800">
                    {viewingReport.next_period_plan || 'አልተገለጸም።'}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="mb-1 text-xs font-semibold text-slate-500">
                  የቤተክርስትያን አመራር ግብረመልስ
                </h3>
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 leading-relaxed whitespace-pre-wrap text-slate-800">
                  {viewingReport.leadership_feedback || 'ገና የአመራር ግብረመልስ አልተሰጠም።'}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setViewingReport(null)}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                ዝጋ
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewingReport;
                  setViewingReport(null);
                  openEditModal(target);
                }}
                className="min-h-[40px] rounded-lg bg-rose-900 px-4 py-2 text-sm font-medium text-white hover:bg-rose-950"
              >
                አስተካክል / ግብረመልስ ስጥ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">ሪፖርት መሰረዝ</h3>
            <p className="mt-2 text-sm text-slate-600">
              የ<strong>{getDepartmentLabel(deletingReport.department)}</strong> (
              {deletingReport.report_period}) ሪፖርትን ለመሰረዝ እርግጠኛ ነዎት?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingReport(null)}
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
