import type { Session } from '@supabase/supabase-js';
import {
  BarChart3,
  Briefcase,
  ClipboardList,
  Database,
  GraduationCap,
  KeyRound,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { DepartmentReportsSection } from './components/DepartmentReportsSection';
import { DepartmentRosterSection } from './components/DepartmentRosterSection';
import { DiscipleshipTrackerSection } from './components/DiscipleshipTrackerSection';
import { MemberDetailModal } from './components/MemberDetailModal';
import { MemberDirectory } from './components/MemberDirectory';
import { MemberFormModal } from './components/MemberFormModal';
import { MinistersSection } from './components/MinistersSection';
import { MinistryReports } from './components/MinistryReports';
import { PortalAccessSection } from './components/PortalAccessSection';
import { SetupGuideModal } from './components/SetupGuideModal';
import { createEphemeralAuthClient, isSupabaseConfigured, supabase } from './lib/supabase';
import {
  type ChurchMember,
  type ChurchMemberInput,
  type DepartmentReport,
  type DepartmentReportInput,
  type DepartmentRosterEntry,
  type DepartmentRosterInput,
  type DiscipleshipGroup,
  type DiscipleshipGroupInput,
  type DiscipleshipStudent,
  type DiscipleshipStudentInput,
  type MinisterInput,
  type MinisterRecord,
  MINISTRY_DEPARTMENTS,
  type PortalAccount,
  type PortalAccountInput,
} from './types/member';

type ActiveTab =
  | 'directory'
  | 'discipleship'
  | 'deptRoster'
  | 'deptReports'
  | 'ministers'
  | 'reports'
  | 'portalAccess';

function formatSupabaseTableError(
  tableName: string,
  error: { code?: string; message: string }
): string {
  const msg = error.message || '';
  const code = error.code || '';
  const isMissingTable =
    code === '42P01' ||
    code === 'PGRST205' ||
    /does not exist|Could not find the table/i.test(msg);

  if (isMissingTable) {
    return `የ"${tableName}" ሠንጠረዥ በSupabase ውስጥ ገና አልተፈጠረም። ከላይ «SQL & Vercel መመሪያ» የሚለውን ከፍተው የSQL ኮዱን በSupabase SQL Editor ውስጥ Run ያድርጉ።`;
  }

  const isMissingColumn =
    code === '42703' ||
    code === 'PGRST204' ||
    /Could not find the .* column|column .* does not exist/i.test(msg);

  if (isMissingColumn) {
    return `የ"${tableName}" ሠንጠረዥ አዲሶቹ አምዶች በSupabase ውስጥ ገና አልተጨመሩም። እባክዎ «SQL & Vercel መመሪያ» ውስጥ ያለውን የተዘመነውን SQL ኮድ Run ያድርጉ። (${msg})`;
  }

  if (code === '42501' || /permission denied|row-level security/i.test(msg)) {
    return `በ"${tableName}" ሠንጠረዥ ላይ የፈቃድ ችግር (RLS) ተፈጥሯል። የተዘመነውን SQL Run ያድርጉ። (${msg})`;
  }

  return `ዳታውን ማምጣት/ማስቀመጥ አልተቻለም፦ ${code ? `[${code}] ` : ''}${msg}`;
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(isSupabaseConfigured);
  const [previewMode, setPreviewMode] = useState<boolean>(!isSupabaseConfigured);
  const [previewPersona, setPreviewPersona] = useState<string>('senior_pastor');

  // Portal account & RBAC state
  const [portalAccount, setPortalAccount] = useState<PortalAccount | null>(null);
  const [portalChecking, setPortalChecking] = useState<boolean>(false);
  const [portalSchemaMissing, setPortalSchemaMissing] = useState<boolean>(false);
  const [portalLookupError, setPortalLookupError] = useState<string | null>(null);
  const [hasSeniorPastor, setHasSeniorPastor] = useState<boolean>(true);
  const [claimName, setClaimName] = useState<string>('ዋና መጋቢ');
  const [claimingPastor, setClaimingPastor] = useState<boolean>(false);

  // Senior Pastor managed portal accounts
  const [portalAccounts, setPortalAccounts] = useState<PortalAccount[]>([]);
  const [loadingPortalAccounts, setLoadingPortalAccounts] = useState(false);
  const [portalAccountsError, setPortalAccountsError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('deptReports');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [setupGuideOpen, setSetupGuideOpen] = useState(false);

  // 1. Members state
  const [members, setMembers] = useState<ChurchMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [membersError, setMembersError] = useState<string | null>(null);

  // 2. Department Roster & Leaders state
  const [roster, setRoster] = useState<DepartmentRosterEntry[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [rosterError, setRosterError] = useState<string | null>(null);

  // 3. Department Reports state
  const [deptReports, setDeptReports] = useState<DepartmentReport[]>([]);
  const [loadingDeptReports, setLoadingDeptReports] = useState(false);
  const [deptReportsError, setDeptReportsError] = useState<string | null>(null);

  // 4. Ministers & Applicants state
  const [ministers, setMinisters] = useState<MinisterRecord[]>([]);
  const [loadingMinisters, setLoadingMinisters] = useState(false);
  const [ministersError, setMinistersError] = useState<string | null>(null);

  // 5. Salvation & Discipleship Tracker state
  const [discipleshipGroups, setDiscipleshipGroups] = useState<DiscipleshipGroup[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [groupsError, setGroupsError] = useState<string | null>(null);
  const [discipleshipStudents, setDiscipleshipStudents] = useState<DiscipleshipStudent[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentsError, setStudentsError] = useState<string | null>(null);

  // Member directory filters
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [educationFilter, setEducationFilter] = useState('all');
  const [genderFilter, setGenderFilter] = useState('all');
  const [ageGroupFilter, setAgeGroupFilter] = useState('all');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<ChurchMember | null>(null);
  const [viewingMember, setViewingMember] = useState<ChurchMember | null>(null);
  const [deletingMember, setDeletingMember] = useState<ChurchMember | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Email password recovery modal state
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [recoveryConfirm, setRecoveryConfirm] = useState('');
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [savingRecovery, setSavingRecovery] = useState(false);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  }, []);

  const isActivePreview = !isSupabaseConfigured && previewMode && !session;

  // Derived role & locked department (works identically in live Supabase and Preview Mode)
  const isSeniorPastor = isActivePreview
    ? previewPersona === 'senior_pastor'
    : portalAccount?.role === 'senior_pastor' && portalAccount.is_active;

  const lockedDepartment: string | null = isActivePreview
    ? previewPersona === 'senior_pastor'
      ? null
      : previewPersona
    : portalAccount?.role === 'department_leader'
      ? portalAccount.department
      : null;

  const lockedDepartmentLabel = useMemo(() => {
    if (!lockedDepartment) return null;
    return MINISTRY_DEPARTMENTS.find((d) => d.value === lockedDepartment)?.label ?? lockedDepartment;
  }, [lockedDepartment]);

  // Keep activeTab within allowed tabs for department leaders
  useEffect(() => {
    if (!isSeniorPastor && (activeTab === 'ministers' || activeTab === 'reports' || activeTab === 'portalAccess')) {
      setActiveTab('deptReports');
    }
  }, [isSeniorPastor, activeTab]);

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setAuthChecking(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session ?? null);
        setAuthChecking(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryPassword('');
        setRecoveryConfirm('');
        setRecoveryError(null);
        setRecoveryOpen(true);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const resolvePortalAccess = useCallback(async () => {
    if (!supabase || !session) {
      setPortalAccount(null);
      return;
    }

    setPortalChecking(true);
    setPortalLookupError(null);
    setPortalSchemaMissing(false);

    try {
      const { data: linkedData, error: linkErr } = await supabase.rpc('link_my_portal_account');
      if (linkErr) {
        if (linkErr.code === '42883' || linkErr.code === '42P01' || linkErr.message.includes('portal_accounts')) {
          setPortalSchemaMissing(true);
          setPortalAccount(null);
          return;
        }
        setPortalLookupError(`የፖርታል ፈቃድን ማረጋገጥ አልተቻለም፦ ${linkErr.message}`);
        return;
      }

      const linkedAccount = linkedData as PortalAccount | null;
      if (linkedAccount && linkedAccount.id) {
        setPortalAccount(linkedAccount);
        if (linkedAccount.role === 'department_leader') {
          setActiveTab('deptReports');
        }
        return;
      }

      // No linked account yet — check if any senior pastor exists
      const { data: hasSenior, error: seniorCheckErr } = await supabase.rpc('portal_has_senior_pastor');
      if (seniorCheckErr) {
        setPortalLookupError(`የዋና መጋቢ ሁኔታን ማረጋገጥ አልተቻለም፦ ${seniorCheckErr.message}`);
      }
      setHasSeniorPastor(Boolean(hasSenior));
      setPortalAccount(null);
    } catch {
      setPortalLookupError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setPortalChecking(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) {
      resolvePortalAccess();
    } else {
      setPortalAccount(null);
      setPortalSchemaMissing(false);
      setPortalLookupError(null);
    }
  }, [session, resolvePortalAccess]);

  const handleClaimSeniorPastor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !session) return;
    setClaimingPastor(true);
    setPortalLookupError(null);
    try {
      const { data, error } = await supabase.rpc('claim_initial_senior_pastor', {
        p_full_name: claimName.trim() || 'ዋና መጋቢ',
      });
      if (error) {
        setPortalLookupError(error.message);
        return;
      }
      const claimed = data as PortalAccount | null;
      if (!claimed || !claimed.id) {
        setPortalLookupError('የዋና መጋቢ ፈቃድን ማግኘት አልተቻለም።');
        return;
      }
      setPortalAccount(claimed);
      showToast('የዋና መጋቢ (Senior Pastor) ፖርታል በተሳካ ሁኔታ ተረክበዋል!');
    } catch {
      setPortalLookupError('የዋና መጋቢ ፈቃድን ማግኘት አልተቻለም።');
    } finally {
      setClaimingPastor(false);
    }
  };

  const fetchMembers = useCallback(async () => {
    if (!supabase || !session || !portalAccount?.is_active) return;
    setLoadingMembers(true);
    setMembersError(null);
    try {
      const { data, error } = await supabase
        .from('members')
        .select(
          'id, full_name, phone, address, gender, age_group, education_level, department, salvation_date, water_baptism_date, notes, created_at'
        )
        .order('created_at', { ascending: false });

      if (error) {
        setMembersError(formatSupabaseTableError('members', error));
        return;
      }
      setMembers((data as ChurchMember[]) ?? []);
    } catch {
      setMembersError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingMembers(false);
    }
  }, [session, portalAccount]);

  const fetchRoster = useCallback(async () => {
    if (!supabase || !session || !portalAccount?.is_active) return;
    setLoadingRoster(true);
    setRosterError(null);
    try {
      const { data, error } = await supabase
        .from('department_roster')
        .select(
          'id, full_name, phone, department, role_title, is_leader, joined_date, notes, created_at'
        )
        .order('is_leader', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        setRosterError(formatSupabaseTableError('department_roster', error));
        return;
      }
      setRoster((data as DepartmentRosterEntry[]) ?? []);
    } catch {
      setRosterError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingRoster(false);
    }
  }, [session, portalAccount]);

  const fetchDeptReports = useCallback(async () => {
    if (!supabase || !session || !portalAccount?.is_active) return;
    setLoadingDeptReports(true);
    setDeptReportsError(null);
    try {
      const { data, error } = await supabase
        .from('department_reports')
        .select(
          'id, department, report_frequency, report_period, report_date, submitted_by, submitter_phone, participants_count, programs_held_count, new_souls_or_members_count, performance_score, planned_activities, activities_summary, pending_activities, budget_and_resources_note, challenges_and_requests, next_period_plan, leadership_feedback, status, created_at'
        )
        .order('report_date', { ascending: false });

      if (error) {
        setDeptReportsError(formatSupabaseTableError('department_reports', error));
        return;
      }
      setDeptReports((data as DepartmentReport[]) ?? []);
    } catch {
      setDeptReportsError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingDeptReports(false);
    }
  }, [session, portalAccount]);

  const fetchMinisters = useCallback(async () => {
    if (!supabase || !session || portalAccount?.role !== 'senior_pastor' || !portalAccount.is_active) {
      return;
    }
    setLoadingMinisters(true);
    setMinistersError(null);
    try {
      const { data, error } = await supabase
        .from('ministers')
        .select(
          'id, full_name, phone, address, gender, minister_category, ministry_sector, occupation_or_support, application_status, start_or_application_date, training_or_spiritual_note, notes, created_at'
        )
        .order('created_at', { ascending: false });

      if (error) {
        setMinistersError(formatSupabaseTableError('ministers', error));
        return;
      }
      setMinisters((data as MinisterRecord[]) ?? []);
    } catch {
      setMinistersError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingMinisters(false);
    }
  }, [session, portalAccount]);

  const fetchPortalAccounts = useCallback(async () => {
    if (!supabase || !session || portalAccount?.role !== 'senior_pastor' || !portalAccount.is_active) {
      return;
    }
    setLoadingPortalAccounts(true);
    setPortalAccountsError(null);
    try {
      const { data, error } = await supabase
        .from('portal_accounts')
        .select('id, user_id, email, full_name, role, department, is_active, created_at')
        .order('role', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        setPortalAccountsError(`የፖርታል መግቢያዎችን ማምጣት አልተቻለም፦ ${error.message}`);
        return;
      }
      setPortalAccounts((data as PortalAccount[]) ?? []);
    } catch {
      setPortalAccountsError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingPortalAccounts(false);
    }
  }, [session, portalAccount]);

  const fetchDiscipleshipGroups = useCallback(async () => {
    if (!supabase || !session || !portalAccount?.is_active) return;
    setLoadingGroups(true);
    setGroupsError(null);
    try {
      const { data, error } = await supabase
        .from('discipleship_groups')
        .select(
          'id, program_type, group_name, teacher_name, teacher_phone, department, schedule, start_date, manual_student_count, status, notes, created_at'
        )
        .order('created_at', { ascending: false });

      if (error) {
        setGroupsError(formatSupabaseTableError('discipleship_groups', error));
        return;
      }
      setDiscipleshipGroups((data as DiscipleshipGroup[]) ?? []);
    } catch {
      setGroupsError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingGroups(false);
    }
  }, [session, portalAccount]);

  const fetchDiscipleshipStudents = useCallback(async () => {
    if (!supabase || !session || !portalAccount?.is_active) return;
    setLoadingStudents(true);
    setStudentsError(null);
    try {
      const { data, error } = await supabase
        .from('discipleship_students')
        .select(
          'id, group_id, full_name, phone, gender, enrolled_date, lesson_progress, status, notes, created_at'
        )
        .order('created_at', { ascending: false });

      if (error) {
        setStudentsError(formatSupabaseTableError('discipleship_students', error));
        return;
      }
      setDiscipleshipStudents((data as DiscipleshipStudent[]) ?? []);
    } catch {
      setStudentsError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingStudents(false);
    }
  }, [session, portalAccount]);

  useEffect(() => {
    if (session && portalAccount?.is_active) {
      fetchMembers();
      fetchRoster();
      fetchDeptReports();
      fetchDiscipleshipGroups();
      fetchDiscipleshipStudents();
      if (portalAccount.role === 'senior_pastor') {
        fetchMinisters();
        fetchPortalAccounts();
      } else {
        setMinisters([]);
        setPortalAccounts([]);
      }
    } else if (!previewMode) {
      setMembers([]);
      setRoster([]);
      setDeptReports([]);
      setDiscipleshipGroups([]);
      setDiscipleshipStudents([]);
      setMinisters([]);
      setPortalAccounts([]);
    }
  }, [
    session,
    portalAccount,
    previewMode,
    fetchMembers,
    fetchRoster,
    fetchDeptReports,
    fetchDiscipleshipGroups,
    fetchDiscipleshipStudents,
    fetchMinisters,
    fetchPortalAccounts,
  ]);

  // Scoped views in Preview Mode (in live Supabase mode, Postgres RLS enforces the exact same scope)
  const visibleMembers = useMemo(
    () => (lockedDepartment ? members.filter((m) => m.department === lockedDepartment) : members),
    [members, lockedDepartment]
  );
  const visibleRoster = useMemo(
    () => (lockedDepartment ? roster.filter((r) => r.department === lockedDepartment) : roster),
    [roster, lockedDepartment]
  );
  const visibleDeptReports = useMemo(
    () =>
      lockedDepartment ? deptReports.filter((r) => r.department === lockedDepartment) : deptReports,
    [deptReports, lockedDepartment]
  );
  const visibleDiscipleshipGroups = useMemo(
    () =>
      lockedDepartment
        ? discipleshipGroups.filter((g) => g.department === lockedDepartment)
        : discipleshipGroups,
    [discipleshipGroups, lockedDepartment]
  );
  const visibleDiscipleshipStudents = useMemo(() => {
    const allowedGroupIds = new Set(visibleDiscipleshipGroups.map((g) => g.id));
    return discipleshipStudents.filter((s) => allowedGroupIds.has(s.group_id));
  }, [discipleshipStudents, visibleDiscipleshipGroups]);

  // CRUD: Members
  const handleSaveMember = async (input: ChurchMemberInput, existingId?: string) => {
    const scopedInput: ChurchMemberInput = {
      ...input,
      department: lockedDepartment ?? input.department,
    };

    if (isActivePreview) {
      if (existingId) {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === existingId ? { ...m, ...scopedInput, updated_at: new Date().toISOString() } : m
          )
        );
        showToast('የምዕመኑ መረጃ በቅድመ-እይታ ሁነታ ተስተካክሏል።');
      } else {
        setMembers((prev) => [
          { id: crypto.randomUUID(), ...scopedInput, created_at: new Date().toISOString() },
          ...prev,
        ]);
        showToast('አዲስ ምዕመን በቅድመ-እይታ ሁነታ ታክሏል።');
      }
      return;
    }

    if (!supabase || !session) throw new Error('እባክዎ መጀመሪያ ወደ ስርዓቱ ይግቡ።');

    if (existingId) {
      const { data, error } = await supabase
        .from('members')
        .update(scopedInput)
        .eq('id', existingId)
        .select(
          'id, full_name, phone, address, gender, age_group, education_level, department, salvation_date, water_baptism_date, notes, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('members', error));
      const updated = data as ChurchMember;
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      showToast('የምዕመኑ መረጃ በተሳካ ሁኔታ ተስተካክሏል።');
    } else {
      const { data, error } = await supabase
        .from('members')
        .insert(scopedInput)
        .select(
          'id, full_name, phone, address, gender, age_group, education_level, department, salvation_date, water_baptism_date, notes, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('members', error));
      setMembers((prev) => [data as ChurchMember, ...prev]);
      showToast('አዲስ ምዕመን በተሳካ ሁኔታ ተመዝግቧል።');
    }
  };

  const handleDeleteMember = async (member: ChurchMember) => {
    if (isActivePreview) {
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      showToast(`የ${member.full_name} መረጃ ተሰርዟል።`);
      return;
    }
    if (!supabase) return;
    const { error } = await supabase.from('members').delete().eq('id', member.id);
    if (error) {
      setMembersError(`መረጃውን መሰረዝ አልተቻለም፦ ${error.message}`);
      return;
    }
    setMembers((prev) => prev.filter((m) => m.id !== member.id));
    showToast(`የ${member.full_name} መረጃ ተሰርዟል።`);
  };

  // CRUD: Department Roster & Leaders
  const handleSaveRoster = async (input: DepartmentRosterInput, existingId?: string) => {
    const payload = {
      ...input,
      department: lockedDepartment ?? input.department,
      joined_date: input.joined_date ? input.joined_date : null,
    };

    if (isActivePreview) {
      if (existingId) {
        setRoster((prev) =>
          prev.map((r) => (r.id === existingId ? { ...r, ...payload } : r))
        );
        showToast('የክፍሉ አባል/ተጠሪ መረጃ ተስተካክሏል።');
      } else {
        setRoster((prev) => [
          { id: crypto.randomUUID(), ...payload, created_at: new Date().toISOString() },
          ...prev,
        ]);
        showToast('አዲስ የክፍል ተጠሪ/አባል ተመዝግቧል።');
      }
      return;
    }

    if (!supabase || !session) throw new Error('እባክዎ መጀመሪያ ወደ ስርዓቱ ይግቡ።');

    if (existingId) {
      const { data, error } = await supabase
        .from('department_roster')
        .update(payload)
        .eq('id', existingId)
        .select(
          'id, full_name, phone, department, role_title, is_leader, joined_date, notes, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('department_roster', error));
      const updated = data as DepartmentRosterEntry;
      setRoster((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      showToast('የክፍሉ አባል/ተጠሪ መረጃ ተስተካክሏል።');
    } else {
      const { data, error } = await supabase
        .from('department_roster')
        .insert(payload)
        .select(
          'id, full_name, phone, department, role_title, is_leader, joined_date, notes, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('department_roster', error));
      setRoster((prev) => [data as DepartmentRosterEntry, ...prev]);
      showToast('አዲስ የክፍል ተጠሪ/አባል ተመዝግቧል።');
    }
  };

  const handleDeleteRoster = async (entry: DepartmentRosterEntry) => {
    if (isActivePreview) {
      setRoster((prev) => prev.filter((r) => r.id !== entry.id));
      showToast(`የ${entry.full_name} መረጃ ተሰርዟል።`);
      return;
    }
    if (!supabase) return;
    const { error } = await supabase.from('department_roster').delete().eq('id', entry.id);
    if (error) {
      setRosterError(`መሰረዝ አልተቻለም፦ ${error.message}`);
      return;
    }
    setRoster((prev) => prev.filter((r) => r.id !== entry.id));
    showToast(`የ${entry.full_name} መረጃ ተሰርዟል።`);
  };

  // CRUD: Department Reports
  const handleSaveDeptReport = async (input: DepartmentReportInput, existingId?: string) => {
    const scopedInput: DepartmentReportInput = {
      ...input,
      department: lockedDepartment ?? input.department,
    };

    if (isActivePreview) {
      if (existingId) {
        setDeptReports((prev) =>
          prev.map((r) => (r.id === existingId ? { ...r, ...scopedInput } : r))
        );
        showToast('ሪፖርቱ ተስተካክሏል።');
      } else {
        setDeptReports((prev) => [
          { id: crypto.randomUUID(), ...scopedInput, created_at: new Date().toISOString() },
          ...prev,
        ]);
        showToast('አዲስ የአገልግሎት ክፍል ሪፖርት ቀርቧል።');
      }
      return;
    }

    if (!supabase || !session) throw new Error('እባክዎ መጀመሪያ ወደ ስርዓቱ ይግቡ።');

    if (existingId) {
      const { data, error } = await supabase
        .from('department_reports')
        .update(scopedInput)
        .eq('id', existingId)
        .select(
          'id, department, report_frequency, report_period, report_date, submitted_by, submitter_phone, participants_count, programs_held_count, new_souls_or_members_count, performance_score, planned_activities, activities_summary, pending_activities, budget_and_resources_note, challenges_and_requests, next_period_plan, leadership_feedback, status, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('department_reports', error));
      const updated = data as DepartmentReport;
      setDeptReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      showToast('የክፍሉ የአፈጻጸም ሪፖርት ተስተካክሏል።');
    } else {
      const { data, error } = await supabase
        .from('department_reports')
        .insert(scopedInput)
        .select(
          'id, department, report_frequency, report_period, report_date, submitted_by, submitter_phone, participants_count, programs_held_count, new_souls_or_members_count, performance_score, planned_activities, activities_summary, pending_activities, budget_and_resources_note, challenges_and_requests, next_period_plan, leadership_feedback, status, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('department_reports', error));
      setDeptReports((prev) => [data as DepartmentReport, ...prev]);
      showToast('የአገልግሎት ዘርፍ የአፈጻጸም ሪፖርት በተሳካ ሁኔታ ቀርቧል።');
    }
  };

  const handleDeleteDeptReport = async (report: DepartmentReport) => {
    if (isActivePreview) {
      setDeptReports((prev) => prev.filter((r) => r.id !== report.id));
      showToast('ሪፖርቱ ተሰርዟል።');
      return;
    }
    if (!supabase) return;
    const { error } = await supabase.from('department_reports').delete().eq('id', report.id);
    if (error) {
      setDeptReportsError(`መሰረዝ አልተቻለም፦ ${error.message}`);
      return;
    }
    setDeptReports((prev) => prev.filter((r) => r.id !== report.id));
    showToast('ሪፖርቱ ተሰርዟል።');
  };

  // CRUD: Ministers & Applicants (Senior Pastor Only)
  const handleSaveMinister = async (input: MinisterInput, existingId?: string) => {
    const payload = {
      ...input,
      start_or_application_date: input.start_or_application_date
        ? input.start_or_application_date
        : null,
    };

    if (isActivePreview) {
      if (existingId) {
        setMinisters((prev) =>
          prev.map((m) => (m.id === existingId ? { ...m, ...payload } : m))
        );
        showToast('የአገልጋዩ መረጃ ተስተካክሏል።');
      } else {
        setMinisters((prev) => [
          { id: crypto.randomUUID(), ...payload, created_at: new Date().toISOString() },
          ...prev,
        ]);
        showToast('አዲስ የአገልጋይ መረጃ ተመዝግቧል።');
      }
      return;
    }

    if (!supabase || !session) throw new Error('እባክዎ መጀመሪያ ወደ ስርዓቱ ይግቡ።');

    if (existingId) {
      const { data, error } = await supabase
        .from('ministers')
        .update(payload)
        .eq('id', existingId)
        .select(
          'id, full_name, phone, address, gender, minister_category, ministry_sector, occupation_or_support, application_status, start_or_application_date, training_or_spiritual_note, notes, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('ministers', error));
      const updated = data as MinisterRecord;
      setMinisters((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      showToast('የአገልጋዩ መረጃ ተስተካክሏል።');
    } else {
      const { data, error } = await supabase
        .from('ministers')
        .insert(payload)
        .select(
          'id, full_name, phone, address, gender, minister_category, ministry_sector, occupation_or_support, application_status, start_or_application_date, training_or_spiritual_note, notes, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('ministers', error));
      setMinisters((prev) => [data as MinisterRecord, ...prev]);
      showToast('አዲስ የአገልጋይ መረጃ በተሳካ ሁኔታ ተመዝግቧል።');
    }
  };

  const handleDeleteMinister = async (record: MinisterRecord) => {
    if (isActivePreview) {
      setMinisters((prev) => prev.filter((m) => m.id !== record.id));
      showToast(`የ${record.full_name} መረጃ ተሰርዟል።`);
      return;
    }
    if (!supabase) return;
    const { error } = await supabase.from('ministers').delete().eq('id', record.id);
    if (error) {
      setMinistersError(`መሰረዝ አልተቻለም፦ ${error.message}`);
      return;
    }
    setMinisters((prev) => prev.filter((m) => m.id !== record.id));
    showToast(`የ${record.full_name} መረጃ ተሰርዟል።`);
  };

  // CRUD: Salvation & Discipleship Groups & Students
  const handleSaveDiscipleshipGroup = async (
    input: DiscipleshipGroupInput,
    existingId?: string
  ) => {
    const payload = {
      ...input,
      department: lockedDepartment ?? input.department,
      start_date: input.start_date ? input.start_date : null,
    };

    if (isActivePreview) {
      if (existingId) {
        setDiscipleshipGroups((prev) =>
          prev.map((g) => (g.id === existingId ? { ...g, ...payload } : g))
        );
        showToast('የመምህር ቡድኑ መረጃ ተስተካክሏል።');
      } else {
        setDiscipleshipGroups((prev) => [
          { id: crypto.randomUUID(), ...payload, created_at: new Date().toISOString() },
          ...prev,
        ]);
        showToast('አዲስ የመምህር ቡድን ተመዝግቧል።');
      }
      return;
    }

    if (!supabase || !session) throw new Error('እባክዎ መጀመሪያ ወደ ስርዓቱ ይግቡ።');

    if (existingId) {
      const { data, error } = await supabase
        .from('discipleship_groups')
        .update(payload)
        .eq('id', existingId)
        .select(
          'id, program_type, group_name, teacher_name, teacher_phone, department, schedule, start_date, manual_student_count, status, notes, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('discipleship_groups', error));
      const updated = data as DiscipleshipGroup;
      setDiscipleshipGroups((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
      showToast('የመምህር ቡድኑ መረጃ ተስተካክሏል።');
    } else {
      const { data, error } = await supabase
        .from('discipleship_groups')
        .insert(payload)
        .select(
          'id, program_type, group_name, teacher_name, teacher_phone, department, schedule, start_date, manual_student_count, status, notes, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('discipleship_groups', error));
      setDiscipleshipGroups((prev) => [data as DiscipleshipGroup, ...prev]);
      showToast('አዲስ የመምህር ቡድን በተሳካ ሁኔታ ተመዝግቧል።');
    }
  };

  const handleDeleteDiscipleshipGroup = async (group: DiscipleshipGroup) => {
    if (isActivePreview) {
      setDiscipleshipGroups((prev) => prev.filter((g) => g.id !== group.id));
      setDiscipleshipStudents((prev) => prev.filter((s) => s.group_id !== group.id));
      showToast(`የ«${group.group_name}» ቡድን ተሰርዟል።`);
      return;
    }
    if (!supabase) return;
    const { error } = await supabase.from('discipleship_groups').delete().eq('id', group.id);
    if (error) {
      setGroupsError(`መሰረዝ አልተቻለም፦ ${error.message}`);
      return;
    }
    setDiscipleshipGroups((prev) => prev.filter((g) => g.id !== group.id));
    setDiscipleshipStudents((prev) => prev.filter((s) => s.group_id !== group.id));
    showToast(`የ«${group.group_name}» ቡድን ተሰርዟል።`);
  };

  const handleSaveDiscipleshipStudent = async (
    input: DiscipleshipStudentInput,
    existingId?: string
  ) => {
    const payload = {
      ...input,
      enrolled_date: input.enrolled_date ? input.enrolled_date : null,
    };

    if (isActivePreview) {
      if (existingId) {
        setDiscipleshipStudents((prev) =>
          prev.map((s) => (s.id === existingId ? { ...s, ...payload } : s))
        );
        showToast('የተማሪው መረጃ ተስተካክሏል።');
      } else {
        setDiscipleshipStudents((prev) => [
          { id: crypto.randomUUID(), ...payload, created_at: new Date().toISOString() },
          ...prev,
        ]);
        showToast('አዲስ ተማሪ በቡድኑ ውስጥ ተመዝግቧል።');
      }
      return;
    }

    if (!supabase || !session) throw new Error('እባክዎ መጀመሪያ ወደ ስርዓቱ ይግቡ።');

    if (existingId) {
      const { data, error } = await supabase
        .from('discipleship_students')
        .update(payload)
        .eq('id', existingId)
        .select(
          'id, group_id, full_name, phone, gender, enrolled_date, lesson_progress, status, notes, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('discipleship_students', error));
      const updated = data as DiscipleshipStudent;
      setDiscipleshipStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      showToast('የተማሪው መረጃ ተስተካክሏል።');
    } else {
      const { data, error } = await supabase
        .from('discipleship_students')
        .insert(payload)
        .select(
          'id, group_id, full_name, phone, gender, enrolled_date, lesson_progress, status, notes, created_at'
        )
        .single();
      if (error) throw new Error(formatSupabaseTableError('discipleship_students', error));
      setDiscipleshipStudents((prev) => [data as DiscipleshipStudent, ...prev]);
      showToast('አዲስ ተማሪ በተሳካ ሁኔታ ተመዝግቧል።');
    }
  };

  const handleDeleteDiscipleshipStudent = async (student: DiscipleshipStudent) => {
    if (isActivePreview) {
      setDiscipleshipStudents((prev) => prev.filter((s) => s.id !== student.id));
      showToast(`የ${student.full_name} መረጃ ተሰርዟል።`);
      return;
    }
    if (!supabase) return;
    const { error } = await supabase
      .from('discipleship_students')
      .delete()
      .eq('id', student.id);
    if (error) {
      setStudentsError(`መሰረዝ አልተቻለም፦ ${error.message}`);
      return;
    }
    setDiscipleshipStudents((prev) => prev.filter((s) => s.id !== student.id));
    showToast(`የ${student.full_name} መረጃ ተሰርዟል።`);
  };

  // CRUD: Portal Accounts (Senior Pastor Only)
  const applyPortalPassword = async (
    targetEmail: string,
    nextPassword: string,
    existingUserId?: string | null
  ): Promise<string | null> => {
    if (!supabase || !session) throw new Error('እባክዎ መጀመሪያ ወደ ስርዓቱ ይግቡ።');

    // If updating the currently logged-in Senior Pastor's own password
    if (existingUserId && existingUserId === session.user.id) {
      const { error: selfErr } = await supabase.auth.updateUser({ password: nextPassword });
      if (selfErr) {
        throw new Error(`የይለፍ ቃልዎን መቀየር አልተቻለም፦ ${selfErr.message}`);
      }
      return existingUserId;
    }

    // First try updating & confirming existing auth.users record via SECURITY DEFINER RPC
    const { data: existingUid, error: rpcErr } = await supabase.rpc('admin_set_portal_password', {
      p_email: targetEmail,
      p_password: nextPassword,
    });

    if (rpcErr) {
      if (rpcErr.code === '42883' || rpcErr.message.includes('admin_set_portal_password')) {
        throw new Error(
          'የይለፍ ቃልን በራስ-ሰር ለማጽደቅ እና ለመቀየር የተዘመነውን የSQL ኮድ (ከ«SQL እና Vercel መመሪያ») በSupabase SQL Editor ውስጥ አንዴ Run ያድርጉ።'
        );
      }
      throw new Error(`የይለፍ ቃል ማስቀመጥ አልተቻለም፦ ${rpcErr.message}`);
    }

    if (existingUid) {
      return existingUid as string;
    }

    // No Auth user exists yet for this email: create via ephemeral client, then immediately confirm & sync
    const ephemeralClient = createEphemeralAuthClient();
    if (!ephemeralClient) {
      throw new Error('የSupabase Auth ግንኙነት አልተገኘም።');
    }

    const { data: authData, error: signUpErr } = await ephemeralClient.auth.signUp({
      email: targetEmail,
      password: nextPassword,
    });

    if (signUpErr) {
      if (signUpErr.message.toLowerCase().includes('rate limit')) {
        throw new Error(
          'Supabase የኢሜይል ገደብ (Rate Limit) ደርሷል። እባክዎ ትንሽ ቆይተው ይሞክሩ ወይም በSupabase Authentication → Users ውስጥ ተጠቃሚውን ይፍጠሩ።'
        );
      }
      if (!signUpErr.message.toLowerCase().includes('already registered')) {
        throw new Error(`የAuth መለያ መፍጠር አልተቻለም፦ ${signUpErr.message}`);
      }
    }

    // Confirm email_confirmed_at immediately so virtual @rehobot.church accounts can log in right away
    const { data: confirmedUid, error: confirmErr } = await supabase.rpc(
      'admin_set_portal_password',
      {
        p_email: targetEmail,
        p_password: nextPassword,
      }
    );
    if (confirmErr) {
      throw new Error(`ኢሜይሉን ማጽደቅ አልተቻለም፦ ${confirmErr.message}`);
    }

    return (confirmedUid as string | null) ?? authData?.user?.id ?? null;
  };

  const handleSavePortalAccount = async (
    input: PortalAccountInput,
    options: { existingId?: string; password?: string }
  ) => {
    if (isActivePreview) {
      if (options.existingId) {
        setPortalAccounts((prev) =>
          prev.map((a) => (a.id === options.existingId ? { ...a, ...input } : a))
        );
        showToast(
          options.password
            ? 'የፖርታል ፈቃዱ እና አዲሱ የይለፍ ቃል በቅድመ-እይታ ተቀምጠዋል።'
            : 'የፖርታል ፈቃዱ ተስተካክሏል።'
        );
      } else {
        setPortalAccounts((prev) => [
          {
            id: crypto.randomUUID(),
            user_id: null,
            ...input,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        showToast('አዲስ የክፍል ፖርታል መግቢያ በቅድመ-እይታ ተፈጥሯል።');
      }
      return;
    }

    if (!supabase || !session) throw new Error('እባክዎ መጀመሪያ ወደ ስርዓቱ ይግቡ።');

    if (options.existingId) {
      const { data, error } = await supabase
        .from('portal_accounts')
        .update({
          full_name: input.full_name,
          role: input.role,
          department: input.department,
          is_active: input.is_active,
        })
        .eq('id', options.existingId)
        .select('id, user_id, email, full_name, role, department, is_active, created_at')
        .single();
      if (error) throw new Error(error.message);
      let updated = data as PortalAccount;

      if (options.password) {
        const linkedUid = await applyPortalPassword(
          updated.email,
          options.password,
          updated.user_id
        );
        if (linkedUid && updated.user_id !== linkedUid) {
          updated = { ...updated, user_id: linkedUid };
        }
        showToast('የፖርታል ፈቃዱ እና አዲሱ የይለፍ ቃል ተቀምጠዋል! አሁን በአዲሱ ፓስወርድ መግባት ይችላሉ።');
      } else {
        showToast('የፖርታል ፈቃዱ በተሳካ ሁኔታ ተስተካክሏል።');
      }

      setPortalAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      return;
    }

    let createdUserId: string | null = null;
    if (options.password) {
      createdUserId = await applyPortalPassword(input.email, options.password, null);
    }

    const { data, error } = await supabase
      .from('portal_accounts')
      .insert({
        user_id: createdUserId,
        email: input.email,
        full_name: input.full_name,
        role: input.role,
        department: input.department,
        is_active: input.is_active,
      })
      .select('id, user_id, email, full_name, role, department, is_active, created_at')
      .single();
    if (error) throw new Error(error.message);
    setPortalAccounts((prev) => [data as PortalAccount, ...prev]);
    showToast(
      options.password
        ? 'የክፍሉ ፖርታል መግቢያ እና የይለፍ ቃል ተፈጥረዋል! ወዲያውኑ መግባት ይችላሉ።'
        : 'የክፍሉ ፖርታል መግቢያ በተሳካ ሁኔታ ተፈጥሯል።'
    );
  };

  const handleSaveRecoveryPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    if (recoveryPassword.length < 6) {
      setRecoveryError('የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት።');
      return;
    }
    if (recoveryPassword !== recoveryConfirm) {
      setRecoveryError('ሁለቱ የይለፍ ቃሎች አይመሳሰሉም።');
      return;
    }
    if (!supabase) return;
    setSavingRecovery(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: recoveryPassword });
      if (error) {
        setRecoveryError(error.message);
        return;
      }
      setRecoveryOpen(false);
      showToast('አዲሱ የይለፍ ቃልዎ በተሳካ ሁኔታ ተቀምጧል!');
    } catch {
      setRecoveryError('የይለፍ ቃሉን ማዘመን አልተቻለም።');
    } finally {
      setSavingRecovery(false);
    }
  };

  const handleDeletePortalAccount = async (account: PortalAccount) => {
    if (isActivePreview) {
      setPortalAccounts((prev) => prev.filter((a) => a.id !== account.id));
      showToast('የፖርታል ፈቃዱ ተሰርዟል።');
      return;
    }
    if (!supabase) return;
    const { error } = await supabase.from('portal_accounts').delete().eq('id', account.id);
    if (error) {
      setPortalAccountsError(`መሰረዝ አልተቻለም፦ ${error.message}`);
      return;
    }
    setPortalAccounts((prev) => prev.filter((a) => a.id !== account.id));
    showToast('የፖርታል ፈቃዱ ተሰርዟል።');
  };

  const handleSignOut = async () => {
    if (isActivePreview) {
      setPreviewMode(false);
      setMobileMenuOpen(false);
      return;
    }
    if (!supabase) return;
    await supabase.auth.signOut();
    setMobileMenuOpen(false);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setDepartmentFilter('all');
    setEducationFilter('all');
    setGenderFilter('all');
    setAgeGroupFilter('all');
  };

  const handleSelectDepartmentFromReport = (department: string) => {
    setDepartmentFilter(department);
    setActiveTab('directory');
  };

  if (authChecking || (session && portalChecking)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="text-center text-sm font-medium text-slate-600">
          በመጫን ላይ... (Loading...)
        </div>
      </div>
    );
  }

  if (!session && !isActivePreview) {
    return (
      <>
        <AuthScreen
          onOpenSetupGuide={() => setSetupGuideOpen(true)}
          onEnterPreview={!isSupabaseConfigured ? () => setPreviewMode(true) : undefined}
        />
        <SetupGuideModal
          isOpen={setupGuideOpen}
          onClose={() => setSetupGuideOpen(false)}
          isConfigured={isSupabaseConfigured}
        />
      </>
    );
  }

  // Gate: Authenticated user in live Supabase mode when portal_accounts schema is missing or access isn't assigned yet
  if (session && !isActivePreview && (portalSchemaMissing || !portalAccount || !portalAccount.is_active)) {
    return (
      <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-rose-50 via-amber-50/40 to-indigo-50/60 px-4 py-10 sm:px-6">
        <div className="mx-auto w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-1.5 w-full bg-gradient-to-r from-rose-800 via-amber-500 to-indigo-700" />
          <div className="p-6 sm:p-8">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-rose-800 to-rose-950 text-amber-200 shadow-xs">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                ርሆቦት ሙሉ ወንጌል — የፖርታል ፈቃድ ማረጋገጫ
              </h1>
              <p className="text-xs text-slate-500">{session.user.email}</p>
            </div>
          </div>

          {portalLookupError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              {portalLookupError}
            </div>
          )}

          {portalSchemaMissing ? (
            <div className="space-y-4 text-sm text-slate-700">
              <p className="leading-relaxed">
                የየአገልግሎት ክፍሉን ፖርታል እና የዋና መጋቢ ፈቃድ የሚያስተዳድረው የ<code className="font-mono">portal_accounts</code> ሠንጠረዥ
                በSupabase ውስጥ ገና አልተፈጠረም። እባክዎ የSQL መመሪያውን ከፍተው አዲሱን SQL ኮድ በSupabase SQL Editor ውስጥ ያስኪዱ።
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setSetupGuideOpen(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-rose-900 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-950"
                >
                  <Database className="h-4 w-4" aria-hidden="true" />
                  <span>SQL እና Vercel መመሪያ</span>
                </button>
                <button
                  type="button"
                  onClick={resolvePortalAccess}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>እንደገና አረጋግጥ</span>
                </button>
              </div>
            </div>
          ) : portalAccount?.id && !portalAccount.is_active ? (
            <div className="space-y-4 text-sm text-slate-700">
              <p className="leading-relaxed text-red-800">
                የዚህ ፖርታል መግቢያ ፈቃድ በዋና መጋቢው ታግዷል። እባክዎ ዋና መጋቢውን ያነጋግሩ።
              </p>
            </div>
          ) : !hasSeniorPastor ? (
            <form onSubmit={handleClaimSeniorPastor} className="space-y-4">
              <p className="text-sm leading-relaxed text-slate-700">
                ስርዓቱ ገና <strong>ዋና መጋቢ (Senior Pastor)</strong> ስላልተመደበለት፣ የመጀመሪያ ተጠቃሚ
                ሆነው የሁሉንም የአገልግሎት ክፍሎች ፖርታል መቆጣጠሪያ መረከብ ይችላሉ።
              </p>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  የዋና መጋቢ ሙሉ ስም
                </label>
                <input
                  type="text"
                  required
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={claimingPastor}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-rose-900 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-950 disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>
                  {claimingPastor
                    ? 'በማረጋገጥ ላይ...'
                    : 'የዋና መጋቢ ፖርታልን ይረከቡ (Claim Senior Pastor)'}
                </span>
              </button>
            </form>
          ) : (
            <div className="space-y-4 text-sm text-slate-700">
              <p className="leading-relaxed">
                መለያዎ (<code className="font-mono text-slate-900">{session.user.email}</code>) ገና
                ለማንኛውም የአገልግሎት ክፍል ፖርታል አልተመደበም። እባክዎ <strong>ዋና መጋቢው</strong> በ«የፖርታል
                መግቢያዎች» ክፍል የአገልግሎት ክፍልዎን እንዲመድቡልዎ ይጠይቁ።
              </p>
              <button
                type="button"
                onClick={resolvePortalAccess}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-rose-900 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-950"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>ፈቃድ መሰጠቱን አረጋግጥ</span>
              </button>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setSetupGuideOpen(true)}
              className="text-xs font-medium text-slate-600 hover:text-rose-900 hover:underline"
            >
              SQL እና Vercel መመሪያ
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ውጣ (Sign Out)</span>
            </button>
          </div>
          </div>
        </div>

        <SetupGuideModal
          isOpen={setupGuideOpen}
          onClose={() => setSetupGuideOpen(false)}
          isConfigured={isSupabaseConfigured}
        />
      </div>
    );
  }

  const allNavItems: {
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: typeof Users;
    seniorOnly?: boolean;
  }[] = [
    {
      id: 'deptReports',
      label: isSeniorPastor ? 'የአገልግሎት ዘርፎች ፖርታል' : 'የክፍሉ ፖርታል እና አፈጻጸም',
      shortLabel: isSeniorPastor ? 'ዘርፎች ፖርታል' : 'የክፍሉ ፖርታል',
      icon: ClipboardList,
    },
    {
      id: 'directory',
      label: isSeniorPastor ? 'ምዕመናን (Members)' : 'የክፍሉ ምዕመናን',
      shortLabel: 'ምዕመናን',
      icon: Users,
    },
    {
      id: 'discipleship',
      label: 'የደህንነት እና ደቀመዝሙር',
      shortLabel: 'ደህንነት/ደቀመዝሙር',
      icon: GraduationCap,
    },
    {
      id: 'deptRoster',
      label: 'የክፍል አባላት እና ተጠሪዎች',
      shortLabel: 'ተጠሪዎች እና አባላት',
      icon: UserCheck,
    },
    {
      id: 'ministers',
      label: 'አገልጋዮች እና አመልካቾች',
      shortLabel: 'አገልጋዮች',
      icon: Briefcase,
      seniorOnly: true,
    },
    {
      id: 'reports',
      label: 'አጠቃላይ ድምር እና Excel',
      shortLabel: 'ድምር ሪፖርት',
      icon: BarChart3,
      seniorOnly: true,
    },
    {
      id: 'portalAccess',
      label: 'የፖርታል መግቢያዎች',
      shortLabel: 'መግቢያዎች',
      icon: KeyRound,
      seniorOnly: true,
    },
  ];

  const navItems = allNavItems.filter((item) => isSeniorPastor || !item.seniorOnly);

  const pageTitleMap: Record<ActiveTab, string> = {
    directory: lockedDepartmentLabel
      ? `የ${lockedDepartmentLabel} — የምዕመናን ዝርዝር`
      : 'ርሆቦት ሙሉ ወንጌል — የምዕመናን ዝርዝር',
    discipleship: 'የደህንነት እና የደቀመዝሙርነት ተማሪዎች መከታተያ',
    deptRoster: lockedDepartmentLabel
      ? `የ${lockedDepartmentLabel} — አባላት እና ተጠሪዎች`
      : 'የአገልግሎት ክፍል አባላት እና ተጠሪዎች',
    deptReports: lockedDepartmentLabel
      ? `የ${lockedDepartmentLabel} ፖርታል እና የስራ አፈጻጸም`
      : 'የአገልግሎት ዘርፎች ፖርታል እና የስራ አፈጻጸም',
    ministers: 'የሙሉ ጊዜ፣ እራስ አገዝ እና አመልካች አገልጋዮች',
    reports: 'አጠቃላይ ድምር እና የExcel (.xlsx) ሪፖርት',
    portalAccess: 'የአገልግሎት ክፍሎች ፖርታል መግቢያ እና ፈቃድ',
  };

  const tabAccentMap: Record<ActiveTab, { badge: string; icon: typeof Users }> = {
    deptReports: { badge: 'bg-rose-50 text-rose-800 border-rose-200/70', icon: ClipboardList },
    directory: { badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/70', icon: Users },
    discipleship: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/70', icon: GraduationCap },
    deptRoster: { badge: 'bg-amber-50 text-amber-700 border-amber-200/70', icon: UserCheck },
    ministers: { badge: 'bg-teal-50 text-teal-700 border-teal-200/70', icon: Briefcase },
    reports: { badge: 'bg-violet-50 text-violet-700 border-violet-200/70', icon: BarChart3 },
    portalAccess: { badge: 'bg-sky-50 text-sky-700 border-sky-200/70', icon: KeyRound },
  };
  const ActiveTabIcon = tabAccentMap[activeTab].icon;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 flex-col bg-gradient-to-b from-[#6b0f2b] via-[#4a0b22] to-[#1e1b2e] text-white shadow-lg lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="h-1 w-full shrink-0 bg-gradient-to-r from-amber-400 via-rose-400 to-indigo-400" />
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-300/30">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M12 3v18M7 8.5h10" strokeLinecap="round" />
            </svg>
          </div>
          <div className="min-w-0">
            <span className="block truncate text-sm font-bold text-white">
              ርሆቦት ሙሉ ወንጌል
            </span>
            <span className="block truncate text-[11px] font-medium text-amber-200/90">
              {isSeniorPastor
                ? 'ዋና መጋቢ (ሁሉም ክፍሎች)'
                : `የ${lockedDepartmentLabel ?? 'ክፍል'} ፖርታል`}
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto p-3.5" aria-label="ዋና ማውጫ">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all ${
                  isSelected
                    ? 'bg-white text-rose-950 shadow-sm font-semibold'
                    : 'text-rose-100/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${isSelected ? 'text-rose-800' : 'text-amber-300/80'}`}
                  aria-hidden="true"
                />
                <span className="truncate leading-snug">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-white/10 bg-black/15 p-4">
          <div
            className="truncate rounded-lg bg-white/5 px-3 py-2 text-xs text-rose-100/85"
            title={session?.user.email ?? 'ቅድመ-እይታ ሁነታ (Preview)'}
          >
            {portalAccount?.full_name
              ? `${portalAccount.full_name} · ${session?.user.email}`
              : session?.user.email ?? 'ቅድመ-እይታ ሁነታ (Preview)'}
          </div>

          {isSeniorPastor && (
            <button
              type="button"
              onClick={() => setSetupGuideOpen(true)}
              className="flex min-h-[38px] w-full items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/15"
            >
              <Database className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
              <span>SQL እና Vercel መመሪያ</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="flex min-h-[38px] w-full items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-rose-100 transition-colors hover:bg-red-500/20 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0 text-rose-200" aria-hidden="true" />
            <span>{isActivePreview ? 'የLogin ገጽ እይ' : 'ውጣ (Sign Out)'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-50 flex w-72 max-w-[85vw] flex-col bg-gradient-to-b from-[#6b0f2b] via-[#4a0b22] to-[#1e1b2e] text-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold text-white">
                  ርሆቦት ሙሉ ወንጌል ዳታቤዝ
                </span>
                <span className="block truncate text-[11px] font-medium text-amber-200/90">
                  {isSeniorPastor
                    ? 'ዋና መጋቢ (ሁሉም ክፍሎች)'
                    : `የ${lockedDepartmentLabel ?? 'ክፍል'} ፖርታል`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-rose-100 hover:bg-white/10"
                aria-label="ዝጋ"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isSelected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium ${
                      isSelected
                        ? 'bg-white text-rose-950 font-semibold'
                        : 'text-rose-100/85 hover:bg-white/10'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isSelected ? 'text-rose-800' : 'text-amber-300/80'}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="space-y-2 border-t border-white/10 bg-black/15 p-4">
              <p className="truncate text-xs text-rose-100/80">
                {session?.user.email ?? 'ቅድመ-እይታ ሁነታ (Preview)'}
              </p>
              {isSeniorPastor && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setSetupGuideOpen(true);
                  }}
                  className="flex min-h-[42px] w-full items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white"
                >
                  <Database className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>SQL እና Vercel መመሪያ</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="flex min-h-[42px] w-full items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-rose-100 hover:bg-red-500/20"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{isActivePreview ? 'የLogin ገጽ እይ' : 'ውጣ (Sign Out)'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="h-1 w-full bg-gradient-to-r from-rose-800 via-amber-500 to-indigo-700" />
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-xs sm:h-16 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-label="ማውጫ ክፈት"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div
              className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border sm:flex ${tabAccentMap[activeTab].badge}`}
            >
              <ActiveTabIcon className="h-4 w-4" aria-hidden="true" />
            </div>
            <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
              {pageTitleMap[activeTab]}
            </h1>
          </div>

          {(activeTab === 'directory' || activeTab === 'reports') && (
            <button
              type="button"
              onClick={() => {
                setEditingMember(null);
                setFormModalOpen(true);
              }}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-800 to-rose-900 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-all hover:from-rose-900 hover:to-rose-950 sm:px-4 sm:text-sm"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>አዲስ ምዕመን</span>
            </button>
          )}
        </header>

        {/* Mobile Horizontal Tab Switcher */}
        <div className="border-b border-slate-200 bg-white px-3 py-2 lg:hidden">
          <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[34px] shrink-0 rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTab === item.id
                    ? 'bg-white text-rose-950 shadow-xs font-semibold'
                    : 'text-slate-600'
                }`}
              >
                {item.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {isActivePreview && (
            <div className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between sm:text-sm">
              <div className="space-y-1">
                <p className="leading-relaxed">
                  <strong>ቅድመ-እይታ ሁነታ (Preview Mode)፦</strong> የዋና መጋቢውን እና የእያንዳንዱን
                  የአገልግሎት ክፍል ፖርታል መሞከር ይችላሉ።
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={previewPersona}
                  onChange={(e) => setPreviewPersona(e.target.value)}
                  aria-label="የቅድመ-እይታ ሚና ይምረጡ"
                  className="min-h-[34px] rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 focus:border-rose-900 focus:outline-none"
                >
                  <option value="senior_pastor">ዋና መጋቢ (Senior Pastor — ሁሉም ክፍሎች)</option>
                  {MINISTRY_DEPARTMENTS.map((d) => (
                    <option key={d.value} value={d.value}>
                      የ{d.label} ፖርታል ብቻ
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setPreviewMode(false)}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  የLogin ገጽ እይ
                </button>
                <button
                  type="button"
                  onClick={() => setSetupGuideOpen(true)}
                  className="rounded-lg bg-rose-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-950"
                >
                  SQL መመሪያ
                </button>
              </div>
            </div>
          )}

          {toastMessage && (
            <div
              role="status"
              className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
            >
              {toastMessage}
            </div>
          )}

          {activeTab === 'directory' && (
            <MemberDirectory
              members={visibleMembers}
              loading={loadingMembers}
              error={membersError}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              departmentFilter={departmentFilter}
              onDepartmentFilterChange={setDepartmentFilter}
              educationFilter={educationFilter}
              onEducationFilterChange={setEducationFilter}
              genderFilter={genderFilter}
              onGenderFilterChange={setGenderFilter}
              ageGroupFilter={ageGroupFilter}
              onAgeGroupFilterChange={setAgeGroupFilter}
              onResetFilters={handleResetFilters}
              onAddNew={() => {
                setEditingMember(null);
                setFormModalOpen(true);
              }}
              onView={(member) => setViewingMember(member)}
              onEdit={(member) => {
                setEditingMember(member);
                setFormModalOpen(true);
              }}
              onDelete={(member) => setDeletingMember(member)}
              onRetry={fetchMembers}
              lockedDepartment={lockedDepartment}
            />
          )}

          {activeTab === 'discipleship' && (
            <DiscipleshipTrackerSection
              groups={visibleDiscipleshipGroups}
              students={visibleDiscipleshipStudents}
              loading={loadingGroups || loadingStudents}
              error={groupsError ?? studentsError}
              onSaveGroup={handleSaveDiscipleshipGroup}
              onDeleteGroup={handleDeleteDiscipleshipGroup}
              onSaveStudent={handleSaveDiscipleshipStudent}
              onDeleteStudent={handleDeleteDiscipleshipStudent}
              onRetry={() => {
                fetchDiscipleshipGroups();
                fetchDiscipleshipStudents();
              }}
              lockedDepartment={lockedDepartment}
            />
          )}

          {activeTab === 'deptRoster' && (
            <DepartmentRosterSection
              roster={visibleRoster}
              loading={loadingRoster}
              error={rosterError}
              onSave={handleSaveRoster}
              onDelete={handleDeleteRoster}
              onRetry={fetchRoster}
              lockedDepartment={lockedDepartment}
            />
          )}

          {activeTab === 'deptReports' && (
            <DepartmentReportsSection
              reports={visibleDeptReports}
              members={visibleMembers}
              roster={visibleRoster}
              loading={loadingDeptReports}
              error={deptReportsError}
              onSave={handleSaveDeptReport}
              onDelete={handleDeleteDeptReport}
              onRetry={fetchDeptReports}
              lockedDepartment={lockedDepartment}
              isSeniorPastor={Boolean(isSeniorPastor)}
            />
          )}

          {activeTab === 'ministers' && isSeniorPastor && (
            <MinistersSection
              ministers={ministers}
              loading={loadingMinisters}
              error={ministersError}
              onSave={handleSaveMinister}
              onDelete={handleDeleteMinister}
              onRetry={fetchMinisters}
            />
          )}

          {activeTab === 'reports' && isSeniorPastor && (
            <MinistryReports
              members={members}
              roster={roster}
              reports={deptReports}
              ministers={ministers}
              loading={
                loadingMembers ||
                loadingRoster ||
                loadingDeptReports ||
                loadingMinisters
              }
              onSelectDepartment={handleSelectDepartmentFromReport}
            />
          )}

          {activeTab === 'portalAccess' && isSeniorPastor && (
            <PortalAccessSection
              accounts={portalAccounts}
              currentUserId={session?.user.id}
              loading={loadingPortalAccounts}
              error={portalAccountsError}
              onSave={handleSavePortalAccount}
              onDelete={handleDeletePortalAccount}
              onRetry={fetchPortalAccounts}
            />
          )}
        </main>
      </div>

      {/* Member Modals */}
      <MemberFormModal
        isOpen={formModalOpen}
        initialMember={editingMember}
        onClose={() => {
          setFormModalOpen(false);
          setEditingMember(null);
        }}
        onSave={handleSaveMember}
        lockedDepartment={lockedDepartment}
      />

      <MemberDetailModal
        member={viewingMember}
        onClose={() => setViewingMember(null)}
        onEdit={(member) => {
          setEditingMember(member);
          setFormModalOpen(true);
        }}
        onRequestDelete={(member) => setDeletingMember(member)}
      />

      <DeleteConfirmModal
        member={deletingMember}
        onCancel={() => setDeletingMember(null)}
        onConfirm={handleDeleteMember}
      />

      <SetupGuideModal
        isOpen={setupGuideOpen}
        onClose={() => setSetupGuideOpen(false)}
        isConfigured={isSupabaseConfigured}
      />

      {recoveryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">
              አዲስ የይለፍ ቃል ያስቀምጡ (Set New Password)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              ለመለያዎ አዲስ የይለፍ ቃል ከዚህ በታች ያስገቡ።
            </p>
            <form onSubmit={handleSaveRecoveryPassword} className="mt-4 space-y-4">
              {recoveryError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  {recoveryError}
                </div>
              )}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  አዲስ የይለፍ ቃል (New Password)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={recoveryPassword}
                  onChange={(e) => setRecoveryPassword(e.target.value)}
                  placeholder="ቢያንስ 6 ፊደላት"
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  የይለፍ ቃሉን ያረጋግጡ (Confirm Password)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={recoveryConfirm}
                  onChange={(e) => setRecoveryConfirm(e.target.value)}
                  placeholder="በድጋሚ ያስገቡ"
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-900 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRecoveryOpen(false)}
                  className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  ዝጋ
                </button>
                <button
                  type="submit"
                  disabled={savingRecovery}
                  className="min-h-[40px] rounded-lg bg-rose-900 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-950 disabled:opacity-60"
                >
                  {savingRecovery ? 'በማስቀመጥ ላይ...' : 'አስቀምጥ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
