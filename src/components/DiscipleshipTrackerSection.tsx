import {
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  GraduationCap,
  HeartHandshake,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import {
  CLASS_GROUP_STATUS_OPTIONS,
  DISCIPLESHIP_PROGRAM_TYPES,
  type DiscipleshipGroup,
  type DiscipleshipGroupInput,
  type DiscipleshipProgramType,
  type DiscipleshipStudent,
  type DiscipleshipStudentInput,
  GENDER_OPTIONS,
  MINISTRY_DEPARTMENTS,
  STUDENT_STATUS_OPTIONS,
} from '../types/member';
import { exportDiscipleshipToCsv } from '../utils/csvExport';

interface DiscipleshipTrackerSectionProps {
  groups: DiscipleshipGroup[];
  students: DiscipleshipStudent[];
  loading: boolean;
  error: string | null;
  onSaveGroup: (input: DiscipleshipGroupInput, existingId?: string) => Promise<void>;
  onDeleteGroup: (group: DiscipleshipGroup) => Promise<void>;
  onSaveStudent: (input: DiscipleshipStudentInput, existingId?: string) => Promise<void>;
  onDeleteStudent: (student: DiscipleshipStudent) => Promise<void>;
  onRetry: () => void;
  lockedDepartment?: string | null;
}

const DEFAULT_GROUP_FORM: DiscipleshipGroupInput = {
  program_type: 'የደህንነት ትምህርት',
  group_name: '',
  teacher_name: '',
  teacher_phone: '',
  department: 'የስብከተ ወንጌል ክፍል',
  schedule: '',
  start_date: '',
  manual_student_count: 0,
  status: CLASS_GROUP_STATUS_OPTIONS[0],
  notes: '',
};

const DEFAULT_STUDENT_FORM: DiscipleshipStudentInput = {
  group_id: '',
  full_name: '',
  phone: '',
  gender: 'ወንድ',
  enrolled_date: '',
  lesson_progress: '',
  status: STUDENT_STATUS_OPTIONS[0],
  notes: '',
};

export function DiscipleshipTrackerSection({
  groups,
  students,
  loading,
  error,
  onSaveGroup,
  onDeleteGroup,
  onSaveStudent,
  onDeleteStudent,
  onRetry,
  lockedDepartment,
}: DiscipleshipTrackerSectionProps) {
  const [programFilter, setProgramFilter] = useState<'all' | DiscipleshipProgramType>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroupIds, setExpandedGroupIds] = useState<Record<string, boolean>>({});

  // Group modal state
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<DiscipleshipGroup | null>(null);
  const [groupForm, setGroupForm] = useState<DiscipleshipGroupInput>(DEFAULT_GROUP_FORM);
  const [groupError, setGroupError] = useState<string | null>(null);
  const [savingGroup, setSavingGroup] = useState(false);
  const [deletingGroup, setDeletingGroup] = useState<DiscipleshipGroup | null>(null);
  const [confirmDeletingGroup, setConfirmDeletingGroup] = useState(false);

  // Student modal state
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<DiscipleshipStudent | null>(null);
  const [studentForm, setStudentForm] = useState<DiscipleshipStudentInput>(DEFAULT_STUDENT_FORM);
  const [studentError, setStudentError] = useState<string | null>(null);
  const [savingStudent, setSavingStudent] = useState(false);
  const [deletingStudent, setDeletingStudent] = useState<DiscipleshipStudent | null>(null);
  const [confirmDeletingStudent, setConfirmDeletingStudent] = useState(false);

  const studentsByGroupId = useMemo(() => {
    const map = new Map<string, DiscipleshipStudent[]>();
    for (const student of students) {
      const list = map.get(student.group_id) ?? [];
      list.push(student);
      map.set(student.group_id, list);
    }
    return map;
  }, [students]);

  const stats = useMemo(() => {
    let salvationGroups = 0;
    let salvationStudents = 0;
    let discipleshipGroups = 0;
    let discipleshipStudents = 0;
    let activeGroups = 0;
    let completedCount = 0;

    for (const g of groups) {
      const roster = studentsByGroupId.get(g.id) ?? [];
      const count = roster.length > 0 ? roster.length : g.manual_student_count;

      if (g.program_type === 'የደህንነት ትምህርት') {
        salvationGroups += 1;
        salvationStudents += count;
      } else {
        discipleshipGroups += 1;
        discipleshipStudents += count;
      }

      if (g.status === 'በመማር ላይ') {
        activeGroups += 1;
      }
      if (roster.length > 0) {
        completedCount += roster.filter((s) => s.status === 'አጠናቋል').length;
      } else if (g.status === 'ተጠናቋል') {
        completedCount += g.manual_student_count;
      }
    }

    return {
      salvationGroups,
      salvationStudents,
      discipleshipGroups,
      discipleshipStudents,
      activeGroups,
      completedCount,
    };
  }, [groups, studentsByGroupId]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return groups.filter((group) => {
      if (programFilter !== 'all' && group.program_type !== programFilter) {
        return false;
      }
      if (statusFilter !== 'all' && group.status !== statusFilter) {
        return false;
      }
      if (!q) return true;

      const groupStudents = studentsByGroupId.get(group.id) ?? [];
      const matchesGroup =
        group.group_name.toLowerCase().includes(q) ||
        group.teacher_name.toLowerCase().includes(q) ||
        (group.teacher_phone ?? '').toLowerCase().includes(q) ||
        (group.schedule ?? '').toLowerCase().includes(q);
      const matchesStudent = groupStudents.some(
        (s) =>
          s.full_name.toLowerCase().includes(q) ||
          (s.phone ?? '').toLowerCase().includes(q)
      );

      return matchesGroup || matchesStudent;
    });
  }, [groups, programFilter, statusFilter, searchQuery, studentsByGroupId]);

  const toggleGroupExpand = (groupId: string) => {
    setExpandedGroupIds((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const openAddGroupModal = (defaultProgram?: DiscipleshipProgramType) => {
    setEditingGroup(null);
    setGroupForm({
      ...DEFAULT_GROUP_FORM,
      program_type:
        defaultProgram ??
        (programFilter !== 'all' ? programFilter : 'የደህንነት ትምህርት'),
      department: lockedDepartment ?? DEFAULT_GROUP_FORM.department,
      start_date: new Date().toISOString().slice(0, 10),
    });
    setGroupError(null);
    setGroupModalOpen(true);
  };

  const openEditGroupModal = (group: DiscipleshipGroup) => {
    setEditingGroup(group);
    setGroupForm({
      program_type: group.program_type,
      group_name: group.group_name,
      teacher_name: group.teacher_name,
      teacher_phone: group.teacher_phone ?? '',
      department: lockedDepartment ?? group.department,
      schedule: group.schedule ?? '',
      start_date: group.start_date ?? '',
      manual_student_count: group.manual_student_count ?? 0,
      status: group.status || CLASS_GROUP_STATUS_OPTIONS[0],
      notes: group.notes ?? '',
    });
    setGroupError(null);
    setGroupModalOpen(true);
  };

  const handleGroupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGroupError(null);

    if (!groupForm.group_name.trim()) {
      setGroupError('እባክዎ የምድቡን / የቡድኑን ስም ያስገቡ።');
      return;
    }
    if (!groupForm.teacher_name.trim()) {
      setGroupError('እባክዎ የአስተማሪውን / የመምህሩን ሙሉ ስም ያስገቡ።');
      return;
    }

    setSavingGroup(true);
    try {
      await onSaveGroup(
        {
          ...groupForm,
          group_name: groupForm.group_name.trim(),
          teacher_name: groupForm.teacher_name.trim(),
          teacher_phone: groupForm.teacher_phone.trim(),
          department: lockedDepartment ?? groupForm.department,
          schedule: groupForm.schedule.trim(),
          start_date: groupForm.start_date.trim(),
          manual_student_count: Math.max(0, Number(groupForm.manual_student_count) || 0),
          notes: groupForm.notes.trim(),
        },
        editingGroup?.id
      );
      setGroupModalOpen(false);
    } catch (err) {
      setGroupError(
        err instanceof Error ? err.message : 'የመምህር ቡድኑን ማስቀመጥ አልተቻለም።'
      );
    } finally {
      setSavingGroup(false);
    }
  };

  const openAddStudentModal = (groupId: string) => {
    setEditingStudent(null);
    setStudentForm({
      ...DEFAULT_STUDENT_FORM,
      group_id: groupId,
      enrolled_date: new Date().toISOString().slice(0, 10),
    });
    setStudentError(null);
    setStudentModalOpen(true);
  };

  const openEditStudentModal = (student: DiscipleshipStudent) => {
    setEditingStudent(student);
    setStudentForm({
      group_id: student.group_id,
      full_name: student.full_name,
      phone: student.phone ?? '',
      gender: student.gender,
      enrolled_date: student.enrolled_date ?? '',
      lesson_progress: student.lesson_progress ?? '',
      status: student.status || STUDENT_STATUS_OPTIONS[0],
      notes: student.notes ?? '',
    });
    setStudentError(null);
    setStudentModalOpen(true);
  };

  const handleStudentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStudentError(null);

    if (!studentForm.group_id) {
      setStudentError('እባክዎ የተማሪውን የመምህር ቡድን ይምረጡ።');
      return;
    }
    if (!studentForm.full_name.trim()) {
      setStudentError('እባክዎ የተማሪውን ሙሉ ስም ያስገቡ።');
      return;
    }

    setSavingStudent(true);
    try {
      await onSaveStudent(
        {
          ...studentForm,
          full_name: studentForm.full_name.trim(),
          phone: studentForm.phone.trim(),
          enrolled_date: studentForm.enrolled_date.trim(),
          lesson_progress: studentForm.lesson_progress.trim(),
          notes: studentForm.notes.trim(),
        },
        editingStudent?.id
      );
      setExpandedGroupIds((prev) => ({
        ...prev,
        [studentForm.group_id]: true,
      }));
      setStudentModalOpen(false);
    } catch (err) {
      setStudentError(
        err instanceof Error ? err.message : 'የተማሪውን መረጃ ማስቀመጥ አልተቻለም።'
      );
    } finally {
      setSavingStudent(false);
    }
  };

  const handleConfirmDeleteGroup = async () => {
    if (!deletingGroup) return;
    setConfirmDeletingGroup(true);
    try {
      await onDeleteGroup(deletingGroup);
      setDeletingGroup(null);
    } finally {
      setConfirmDeletingGroup(false);
    }
  };

  const handleConfirmDeleteStudent = async () => {
    if (!deletingStudent) return;
    setConfirmDeletingStudent(true);
    try {
      await onDeleteStudent(deletingStudent);
      setDeletingStudent(null);
    } finally {
      setConfirmDeletingStudent(false);
    }
  };

  const hasActiveFilters =
    programFilter !== 'all' || statusFilter !== 'all' || Boolean(searchQuery.trim());

  return (
    <div className="space-y-5">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-emerald-600" />
          <div className="flex items-start justify-between gap-3 p-4">
            <div>
              <p className="text-xs font-medium text-slate-500">የደህንነት ተማሪዎች (Salvation)</p>
              <p className="font-mono-tabular mt-1.5 text-2xl font-bold text-emerald-800">
                {stats.salvationStudents}
              </p>
              <p className="font-mono-tabular mt-1 text-xs text-slate-500">
                የመምህራን ቡድኖች፦ {stats.salvationGroups}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-indigo-600" />
          <div className="flex items-start justify-between gap-3 p-4">
            <div>
              <p className="text-xs font-medium text-slate-500">
                የደቀመዝሙር ተማሪዎች (Discipleship)
              </p>
              <p className="font-mono-tabular mt-1.5 text-2xl font-bold text-indigo-800">
                {stats.discipleshipStudents}
              </p>
              <p className="font-mono-tabular mt-1 text-xs text-slate-500">
                የመምህራን ቡድኖች፦ {stats.discipleshipGroups}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-amber-500" />
          <div className="flex items-start justify-between gap-3 p-4">
            <div>
              <p className="text-xs font-medium text-slate-500">በመማር ላይ ያሉ ቡድኖች</p>
              <p className="font-mono-tabular mt-1.5 text-2xl font-bold text-slate-900">
                {stats.activeGroups}
              </p>
              <p className="font-mono-tabular mt-1 text-xs text-amber-700">
                ከ{groups.length} አጠቃላይ ምድቦች
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="h-1 bg-rose-800" />
          <div className="flex items-start justify-between gap-3 p-4">
            <div>
              <p className="text-xs font-medium text-slate-500">ትምህርት ያጠናቀቁ ተማሪዎች</p>
              <p className="font-mono-tabular mt-1.5 text-2xl font-bold text-rose-900">
                {stats.completedCount}
              </p>
              <p className="font-mono-tabular mt-1 text-xs text-slate-500">
                በዝርዝር የተመዘገቡ፦ {students.length}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-800">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* Program Switcher & Filter Toolbar */}
      <div className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Segmented Control */}
          <div className="grid grid-cols-1 gap-1 rounded-lg bg-slate-100 p-1 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setProgramFilter('all')}
              className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                programFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ሁሉም ትምህርቶች ({groups.length})
            </button>
            <button
              type="button"
              onClick={() => setProgramFilter('የደህንነት ትምህርት')}
              className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                programFilter === 'የደህንነት ትምህርት'
                  ? 'bg-white text-emerald-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              የደህንነት ተማሪዎች ({stats.salvationGroups})
            </button>
            <button
              type="button"
              onClick={() => setProgramFilter('የደቀመዝሙርነት ትምህርት')}
              className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                programFilter === 'የደቀመዝሙርነት ትምህርት'
                  ? 'bg-white text-indigo-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              የደቀመዝሙር ተማሪዎች ({stats.discipleshipGroups})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportDiscipleshipToCsv(filteredGroups, students)}
              disabled={filteredGroups.length === 0}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-emerald-900 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => openAddGroupModal()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-800 to-rose-900 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:from-rose-900 hover:to-rose-950"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>አዲስ የመምህር ቡድን</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="በምድብ ስም፣ በአስተማሪ ስም፣ በተማሪ ስም ወይም በስልክ ይፈልጉ..."
              aria-label="በምድብ፣ በአስተማሪ ወይም በተማሪ ይፈልጉ"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="በሁኔታ አጣራ"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
            >
              <option value="all">ሁኔታ (ሁሉም)</option>
              {CLASS_GROUP_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
            <span className="tabular-nums">
              የሚታዩ ቡድኖች፦ <strong className="text-slate-900">{filteredGroups.length}</strong> ከ{' '}
              <strong className="text-slate-900">{groups.length}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setProgramFilter('all');
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1 font-medium text-rose-900 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ማጣሪያዎችን አጽዳ</span>
            </button>
          </div>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
          >
            እንደገና ሞክር (Retry)
          </button>
        </div>
      )}

      {/* Loading / Empty / List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            እስካሁን የተመዘገበ የደህንነት ወይም የደቀመዝሙር የመምህር ቡድን የለም
          </h3>
          <p className="mt-1 max-w-lg text-sm text-slate-600">
            እያንዳንዱ አስተማሪ የራሱ ቡድን (ምድብ) እንዲኖረው፣ የተማሪዎቹን ብዛት፣ የመማሪያ ሰዓት እና የተማሪዎቹን ዝርዝር
            ከዚህ መመዝገብ ይችላሉ።
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => openAddGroupModal('የደህንነት ትምህርት')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-rose-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-950"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>የደህንነት ትምህርት ቡድን ፍጠር</span>
            </button>
            <button
              type="button"
              onClick={() => openAddGroupModal('የደቀመዝሙርነት ትምህርት')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>የደቀመዝሙር ትምህርት ቡድን ፍጠር</span>
            </button>
          </div>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-900">
            ከፍለጋዎ ወይም ከማጣሪያዎ ጋር የሚዛመድ የመምህር ቡድን አልተገኘም።
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredGroups.map((group) => {
            const groupStudents = studentsByGroupId.get(group.id) ?? [];
            const effectiveCount =
              groupStudents.length > 0 ? groupStudents.length : group.manual_student_count;
            const isExpanded = Boolean(expandedGroupIds[group.id]);
            const deptLabel =
              MINISTRY_DEPARTMENTS.find((d) => d.value === group.department)?.label ??
              group.department;

            const isSalvation = group.program_type === 'የደህንነት ትምህርት';

            return (
              <div
                key={group.id}
                className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs"
              >
                <div className={`h-1 w-full ${isSalvation ? 'bg-emerald-600' : 'bg-indigo-600'}`} />
                <div className="p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h3 className="text-base font-bold text-slate-900">
                          {group.group_name}
                        </h3>
                        <span
                          className={`text-xs font-semibold ${
                            isSalvation ? 'text-emerald-800' : 'text-indigo-800'
                          }`}
                        >
                          {group.program_type}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            group.status === 'ተጠናቋል'
                              ? 'text-emerald-700'
                              : group.status === 'ለጥምቀት / ለምርቃት ዝግጁ'
                                ? 'text-amber-700'
                                : 'text-slate-600'
                          }`}
                        >
                          {group.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700">
                        <span>
                          አስተማሪ፦ <strong className="text-slate-900">{group.teacher_name}</strong>
                        </span>
                        {group.teacher_phone && (
                          <a
                            href={`tel:${group.teacher_phone}`}
                            className="font-mono-tabular inline-flex items-center gap-1 text-xs font-medium text-rose-900 hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{group.teacher_phone}</span>
                          </a>
                        )}
                        {group.schedule && (
                          <span className="text-xs text-slate-600">
                            · ሰዓት፦ {group.schedule}
                          </span>
                        )}
                        {group.start_date && (
                          <span className="font-mono-tabular text-xs text-slate-500">
                            · የተጀመረበት፦ {group.start_date}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500">
                        ተጠሪ ክፍል፦ {deptLabel}
                        {group.notes ? ` · ${group.notes}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 lg:justify-end lg:border-t-0 lg:pt-0">
                      <div className="text-left lg:text-right">
                        <p className="font-mono-tabular text-2xl font-bold text-slate-900">
                          {effectiveCount}{' '}
                          <span className="text-xs font-normal text-slate-500">ተማሪዎች</span>
                        </p>
                        <p className="font-mono-tabular text-[11px] text-slate-500">
                          {groupStudents.length > 0
                            ? `${groupStudents.length} በዝርዝር የተመዘገቡ`
                            : 'በአጠቃላይ ቁጥር የተመዘገበ'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openAddStudentModal(group.id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-900 transition-colors hover:bg-rose-100"
                        >
                          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>ተማሪ ጨምር</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleGroupExpand(group.id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>ተማሪዎች ({groupStudents.length})</span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditGroupModal(group)}
                          className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-rose-900"
                          title="ቡድኑን አስተካክል"
                          aria-label={`${group.group_name} አስተካክል`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingGroup(group)}
                          className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                          title="ቡድኑን ሰርዝ"
                          aria-label={`${group.group_name} ሰርዝ`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expandable Student Roster inside this Teacher Group */}
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-slate-700">
                        በ{group.teacher_name} ቡድን ውስጥ የተመዘገቡ ተማሪዎች ({groupStudents.length})
                      </h4>
                      <button
                        type="button"
                        onClick={() => openAddStudentModal(group.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-900 hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>በዚህ ቡድን ውስጥ ተማሪ መዝግብ</span>
                      </button>
                    </div>

                    {groupStudents.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-4 text-center text-xs text-slate-500">
                        እስካሁን በስም የተመዘገበ ተማሪ የለም። በቡድኑ ጠቅላላ ቁጥር ({group.manual_student_count} ተማሪዎች)
                        ተይዟል፤ የተማሪዎቹን ስም ለመመዝገብ «ተማሪ ጨምር» የሚለውን ይጫኑ።
                      </p>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 bg-gradient-to-r from-emerald-50/70 via-slate-50 to-indigo-50/70 font-semibold text-slate-700">
                              <th className="px-3.5 py-2.5 whitespace-nowrap">የተማሪ ስም</th>
                              <th className="px-3.5 py-2.5 whitespace-nowrap">ስልክ</th>
                              <th className="px-3.5 py-2.5 whitespace-nowrap">ጾታ</th>
                              <th className="px-3.5 py-2.5 whitespace-nowrap">የትምህርት ደረጃ / ምዕራፍ</th>
                              <th className="px-3.5 py-2.5 whitespace-nowrap">ሁኔታ</th>
                              <th className="px-3.5 py-2.5 text-right whitespace-nowrap">እርምጃ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {groupStudents.map((student) => (
                              <tr key={student.id} className="hover:bg-slate-50/70">
                                <td className="px-3.5 py-2.5 font-medium text-slate-900">
                                  <div>{student.full_name}</div>
                                  {student.notes && (
                                    <div className="mt-0.5 text-[11px] font-normal text-slate-500">
                                      {student.notes}
                                    </div>
                                  )}
                                </td>
                                <td className="font-mono-tabular px-3.5 py-2.5 whitespace-nowrap text-slate-700">
                                  {student.phone || '—'}
                                </td>
                                <td className="px-3.5 py-2.5 whitespace-nowrap text-slate-600">
                                  {student.gender}
                                </td>
                                <td className="px-3.5 py-2.5 text-slate-700">
                                  {student.lesson_progress || '—'}
                                </td>
                                <td className="px-3.5 py-2.5 whitespace-nowrap">
                                  <span
                                    className={`font-semibold ${
                                      student.status === 'አጠናቋል'
                                        ? 'text-emerald-700'
                                        : student.status === 'አቋርጧል / በእረፍት ላይ'
                                          ? 'text-amber-700'
                                          : 'text-slate-700'
                                    }`}
                                  >
                                    {student.status}
                                  </span>
                                </td>
                                <td className="px-3.5 py-2.5 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openEditStudentModal(student)}
                                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-rose-900"
                                      title="አስተካክል"
                                      aria-label={`${student.full_name} አስተካክል`}
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeletingStudent(student)}
                                      className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                                      title="ሰርዝ"
                                      aria-label={`${student.full_name} ሰርዝ`}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Teacher Group Modal */}
      {groupModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="group-modal-title"
        >
          <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white sm:max-w-2xl sm:rounded-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
              <div>
                <h2 id="group-modal-title" className="text-lg font-semibold text-slate-900">
                  {editingGroup
                    ? 'የመምህር ቡድን / ምድብ ማስተካከያ'
                    : 'አዲስ የደህንነት / የደቀመዝሙር የመምህር ቡድን'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  አንድ አስተማሪ የራሱ ምድብ (ቡድን)፣ የተማሪ ብዛት እና መርሃ ግብር ይኖረዋል።
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGroupModalOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="ዝጋ"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleGroupSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
                {groupError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                  >
                    {groupError}
                  </div>
                )}

                <div>
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">
                    የትምህርት ዘርፍ (Program Type) <span className="text-rose-800">*</span>
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {DISCIPLESHIP_PROGRAM_TYPES.map((prog) => (
                      <button
                        key={prog.value}
                        type="button"
                        onClick={() =>
                          setGroupForm({ ...groupForm, program_type: prog.value })
                        }
                        className={`rounded-lg border p-3 text-left transition-colors ${
                          groupForm.program_type === prog.value
                            ? 'border-rose-900 bg-rose-50/70'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-sm font-semibold text-slate-900">
                          {prog.label}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {prog.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="group-name"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      የምድብ / ቡድን ስም (Group / Cohort) <span className="text-rose-800">*</span>
                    </label>
                    <input
                      id="group-name"
                      type="text"
                      required
                      value={groupForm.group_name}
                      onChange={(e) =>
                        setGroupForm({ ...groupForm, group_name: e.target.value })
                      }
                      placeholder="ለምሳሌ፦ ምድብ ሀ (የጠዋት ቡድን)"
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="group-department"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      ተጠሪ የአገልግሎት ክፍል
                    </label>
                    <select
                      id="group-department"
                      value={lockedDepartment ?? groupForm.department}
                      disabled={Boolean(lockedDepartment)}
                      onChange={(e) =>
                        setGroupForm({ ...groupForm, department: e.target.value })
                      }
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:outline-none disabled:bg-slate-100"
                    >
                      {MINISTRY_DEPARTMENTS.map((dept) => (
                        <option key={dept.value} value={dept.value}>
                          {dept.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="teacher-name"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      የአስተማሪ / መምህር ሙሉ ስም <span className="text-rose-800">*</span>
                    </label>
                    <input
                      id="teacher-name"
                      type="text"
                      required
                      value={groupForm.teacher_name}
                      onChange={(e) =>
                        setGroupForm({ ...groupForm, teacher_name: e.target.value })
                      }
                      placeholder="ለምሳሌ፦ መምህር ዳንኤል ተስፋዬ"
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="teacher-phone"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      የአስተማሪ ስልክ ቁጥር
                    </label>
                    <input
                      id="teacher-phone"
                      type="tel"
                      value={groupForm.teacher_phone}
                      onChange={(e) =>
                        setGroupForm({ ...groupForm, teacher_phone: e.target.value })
                      }
                      placeholder="0911 00 00 00"
                      className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="group-student-count"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      የተማሪዎች ብዛት
                    </label>
                    <input
                      id="group-student-count"
                      type="number"
                      min={0}
                      value={groupForm.manual_student_count}
                      onChange={(e) =>
                        setGroupForm({
                          ...groupForm,
                          manual_student_count: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      ተማሪዎችን በስም ሲመዘግቡ ቁጥሩ በራስ-ሰር ይቆጠራል።
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="group-start-date"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      የተጀመረበት ቀን
                    </label>
                    <input
                      id="group-start-date"
                      type="date"
                      value={groupForm.start_date}
                      onChange={(e) =>
                        setGroupForm({ ...groupForm, start_date: e.target.value })
                      }
                      className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="group-status"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      የቡድኑ ሁኔታ
                    </label>
                    <select
                      id="group-status"
                      value={groupForm.status}
                      onChange={(e) =>
                        setGroupForm({ ...groupForm, status: e.target.value })
                      }
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    >
                      {CLASS_GROUP_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="group-schedule"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    የትምህርት ቀን እና ሰዓት (Schedule)
                  </label>
                  <input
                    id="group-schedule"
                    type="text"
                    value={groupForm.schedule}
                    onChange={(e) =>
                      setGroupForm({ ...groupForm, schedule: e.target.value })
                    }
                    placeholder="ለምሳሌ፦ እሁድ ከሰዓት 8:00 - 10:00 / ክፍል 2"
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="group-notes"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    ተጨማሪ ማስታወሻ
                  </label>
                  <textarea
                    id="group-notes"
                    rows={2}
                    value={groupForm.notes}
                    onChange={(e) => setGroupForm({ ...groupForm, notes: e.target.value })}
                    placeholder="የመማሪያ መጽሐፍ ደረጃ፣ ልዩ የክትትል ነጥብ..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
                <button
                  type="button"
                  onClick={() => setGroupModalOpen(false)}
                  disabled={savingGroup}
                  className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  ሰርዝ
                </button>
                <button
                  type="submit"
                  disabled={savingGroup}
                  className="min-h-[42px] rounded-lg bg-rose-900 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-950 disabled:opacity-60"
                >
                  {savingGroup
                    ? 'በማስቀመጥ ላይ...'
                    : editingGroup
                      ? 'ለውጦችን አስቀምጥ'
                      : 'ቡድኑን መዝግብ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Student Modal */}
      {studentModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-modal-title"
        >
          <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white sm:max-w-lg sm:rounded-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
              <div>
                <h2 id="student-modal-title" className="text-lg font-semibold text-slate-900">
                  {editingStudent ? 'የተማሪ መረጃ ማስተካከያ' : 'በመምህር ቡድን ውስጥ አዲስ ተማሪ መዝግብ'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  ተማሪው የሚከታተለውን የመምህር ቡድን እና የትምህርት ሂደት ያስገቡ።
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStudentModalOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="ዝጋ"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleStudentSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
                {studentError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                  >
                    {studentError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="student-group-id"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    የመምህር ቡድን / ምድብ <span className="text-rose-800">*</span>
                  </label>
                  <select
                    id="student-group-id"
                    value={studentForm.group_id}
                    onChange={(e) =>
                      setStudentForm({ ...studentForm, group_id: e.target.value })
                    }
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                  >
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.group_name} — {g.teacher_name} ({g.program_type})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="student-full-name"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      የተማሪ ሙሉ ስም <span className="text-rose-800">*</span>
                    </label>
                    <input
                      id="student-full-name"
                      type="text"
                      required
                      value={studentForm.full_name}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, full_name: e.target.value })
                      }
                      placeholder="ለምሳሌ፦ ሳራ አለሙ"
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="student-phone"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      ስልክ ቁጥር
                    </label>
                    <input
                      id="student-phone"
                      type="tel"
                      value={studentForm.phone}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, phone: e.target.value })
                      }
                      placeholder="0911 00 00 00"
                      className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="mb-1.5 block text-sm font-medium text-slate-700">
                      ጾታ
                    </span>
                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                      {GENDER_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setStudentForm({ ...studentForm, gender: opt.value })
                          }
                          className={`min-h-[36px] rounded-md px-2 py-1.5 text-sm font-medium transition-colors ${
                            studentForm.gender === opt.value
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="student-status"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      የተማሪ ሁኔታ
                    </label>
                    <select
                      id="student-status"
                      value={studentForm.status}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, status: e.target.value })
                      }
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    >
                      {STUDENT_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="student-enrolled-date"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      የጀመሩበት ቀን
                    </label>
                    <input
                      id="student-enrolled-date"
                      type="date"
                      value={studentForm.enrolled_date}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, enrolled_date: e.target.value })
                      }
                      className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="student-lesson-progress"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      የትምህርት ደረጃ / ምዕራፍ
                    </label>
                    <input
                      id="student-lesson-progress"
                      type="text"
                      value={studentForm.lesson_progress}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, lesson_progress: e.target.value })
                      }
                      placeholder="ለምሳሌ፦ ትምህርት 4 / 8"
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="student-notes"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    ማስታወሻ
                  </label>
                  <textarea
                    id="student-notes"
                    rows={2}
                    value={studentForm.notes}
                    onChange={(e) =>
                      setStudentForm({ ...studentForm, notes: e.target.value })
                    }
                    placeholder="የጥምቀት ዝግጅት፣ የጸሎት ወይም የክትትል ማስታወሻ..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(false)}
                  disabled={savingStudent}
                  className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  ሰርዝ
                </button>
                <button
                  type="submit"
                  disabled={savingStudent}
                  className="min-h-[42px] rounded-lg bg-rose-900 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-950 disabled:opacity-60"
                >
                  {savingStudent
                    ? 'በማስቀመጥ ላይ...'
                    : editingStudent
                      ? 'ለውጦችን አስቀምጥ'
                      : 'ተማሪውን መዝግብ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Group Confirm Modal */}
      {deletingGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">
              የመምህር ቡድኑን ይሰርዙ?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              «<strong>{deletingGroup.group_name}</strong>» (አስተማሪ፦ {deletingGroup.teacher_name})
              እና በውስጡ የተመዘገቡ ተማሪዎች ይሰረዛሉ። እርግጠኛ ነዎት?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingGroup(null)}
                disabled={confirmDeletingGroup}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                ተመለስ
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteGroup}
                disabled={confirmDeletingGroup}
                className="min-h-[40px] rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {confirmDeletingGroup ? 'በመሰረዝ ላይ...' : 'አዎ፣ ሰርዝ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Student Confirm Modal */}
      {deletingStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">
              የተማሪውን መረጃ ይሰርዙ?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              የ«<strong>{deletingStudent.full_name}</strong>» መረጃ ከዚህ ቡድን ውስጥ ይሰረዛል።
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingStudent(null)}
                disabled={confirmDeletingStudent}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                ተመለስ
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteStudent}
                disabled={confirmDeletingStudent}
                className="min-h-[40px] rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {confirmDeletingStudent ? 'በመሰረዝ ላይ...' : 'አዎ፣ ሰርዝ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
