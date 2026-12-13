import type { Session } from '@supabase/supabase-js';
import {
  BarChart3,
  Briefcase,
  ClipboardList,
  Database,
  LogOut,
  Menu,
  Plus,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { DepartmentReportsSection } from './components/DepartmentReportsSection';
import { DepartmentRosterSection } from './components/DepartmentRosterSection';
import { MemberDetailModal } from './components/MemberDetailModal';
import { MemberDirectory } from './components/MemberDirectory';
import { MemberFormModal } from './components/MemberFormModal';
import { MinistersSection } from './components/MinistersSection';
import { MinistryReports } from './components/MinistryReports';
import { SetupGuideModal } from './components/SetupGuideModal';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import type {
  ChurchMember,
  ChurchMemberInput,
  DepartmentReport,
  DepartmentReportInput,
  DepartmentRosterEntry,
  DepartmentRosterInput,
  MinisterInput,
  MinisterRecord,
} from './types/member';

type ActiveTab = 'directory' | 'deptRoster' | 'deptReports' | 'ministers' | 'reports';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(isSupabaseConfigured);
  const [previewMode, setPreviewMode] = useState<boolean>(!isSupabaseConfigured);

  const [activeTab, setActiveTab] = useState<ActiveTab>('directory');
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

  // Member directory filters
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [genderFilter, setGenderFilter] = useState('all');
  const [ageGroupFilter, setAgeGroupFilter] = useState('all');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<ChurchMember | null>(null);
  const [viewingMember, setViewingMember] = useState<ChurchMember | null>(null);
  const [deletingMember, setDeletingMember] = useState<ChurchMember | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  }, []);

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
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const fetchMembers = useCallback(async () => {
    if (!supabase || !session) return;
    setLoadingMembers(true);
    setMembersError(null);
    try {
      const { data, error } = await supabase
        .from('members')
        .select(
          'id, full_name, phone, address, gender, age_group, department, salvation_date, water_baptism_date, notes, created_at'
        )
        .order('created_at', { ascending: false });

      if (error) {
        if (error.code === '42703' || error.message.includes('salvation_date')) {
          setMembersError(
            'አዲሶቹ አምዶች (salvation_date, water_baptism_date) በSupabase ውስጥ ገና አልተጨመሩም። እባክዎ የSQL መመሪያውን ከፍተው ያስኪዱ።'
          );
        } else if (error.message.includes('members') || error.code === '42P01') {
          setMembersError(
            'የ"members" ሠንጠረዥ በSupabase ውስጥ ገና አልተፈጠረም። እባክዎ የSQL መመሪያውን ከፍተው ያስኪዱ።'
          );
        } else {
          setMembersError(`ዳታውን ማምጣት አልተቻለም፦ ${error.message}`);
        }
        return;
      }
      setMembers((data as ChurchMember[]) ?? []);
    } catch {
      setMembersError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingMembers(false);
    }
  }, [session]);

  const fetchRoster = useCallback(async () => {
    if (!supabase || !session) return;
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
        setRosterError(
          error.message.includes('department_roster') || error.code === '42P01'
            ? 'የ"department_roster" ሠንጠረዥ በSupabase ውስጥ ገና አልተፈጠረም። እባክዎ የSQL መመሪያውን ከፍተው ያስኪዱ።'
            : `መረጃውን ማምጣት አልተቻለም፦ ${error.message}`
        );
        return;
      }
      setRoster((data as DepartmentRosterEntry[]) ?? []);
    } catch {
      setRosterError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingRoster(false);
    }
  }, [session]);

  const fetchDeptReports = useCallback(async () => {
    if (!supabase || !session) return;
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
        if (error.code === '42703' || error.message.includes('performance_score')) {
          setDeptReportsError(
            'አዲሶቹ የአፈጻጸም ሪፖርት አምዶች በSupabase ውስጥ ገና አልተጨመሩም። እባክዎ "SQL እና Vercel መመሪያ" ውስጥ ያለውን የSQL ማሻሻያ ኮድ ያስኪዱ።'
          );
        } else if (error.message.includes('department_reports') || error.code === '42P01') {
          setDeptReportsError(
            'የ"department_reports" ሠንጠረዥ በSupabase ውስጥ ገና አልተፈጠረም። እባክዎ የSQL መመሪያውን ከፍተው ያስኪዱ።'
          );
        } else {
          setDeptReportsError(`ሪፖርቶችን ማምጣት አልተቻለም፦ ${error.message}`);
        }
        return;
      }
      setDeptReports((data as DepartmentReport[]) ?? []);
    } catch {
      setDeptReportsError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingDeptReports(false);
    }
  }, [session]);

  const fetchMinisters = useCallback(async () => {
    if (!supabase || !session) return;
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
        setMinistersError(
          error.message.includes('ministers') || error.code === '42P01'
            ? 'የ"ministers" ሠንጠረዥ በSupabase ውስጥ ገና አልተፈጠረም። እባክዎ የSQL መመሪያውን ከፍተው ያስኪዱ።'
            : `የአገልጋዮች መረጃ ማምጣት አልተቻለም፦ ${error.message}`
        );
        return;
      }
      setMinisters((data as MinisterRecord[]) ?? []);
    } catch {
      setMinistersError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingMinisters(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) {
      fetchMembers();
      fetchRoster();
      fetchDeptReports();
      fetchMinisters();
    } else if (!previewMode) {
      setMembers([]);
      setRoster([]);
      setDeptReports([]);
      setMinisters([]);
    }
  }, [session, previewMode, fetchMembers, fetchRoster, fetchDeptReports, fetchMinisters]);

  const isActivePreview = !isSupabaseConfigured && previewMode && !session;

  // CRUD: Members
  const handleSaveMember = async (input: ChurchMemberInput, existingId?: string) => {
    if (isActivePreview) {
      if (existingId) {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === existingId ? { ...m, ...input, updated_at: new Date().toISOString() } : m
          )
        );
        showToast('የምዕመኑ መረጃ በቅድመ-እይታ ሁነታ ተስተካክሏል።');
      } else {
        setMembers((prev) => [
          { id: crypto.randomUUID(), ...input, created_at: new Date().toISOString() },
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
        .update(input)
        .eq('id', existingId)
        .select(
          'id, full_name, phone, address, gender, age_group, department, salvation_date, water_baptism_date, notes, created_at'
        )
        .single();
      if (error) throw new Error(error.message);
      const updated = data as ChurchMember;
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      showToast('የምዕመኑ መረጃ በተሳካ ሁኔታ ተስተካክሏል።');
    } else {
      const { data, error } = await supabase
        .from('members')
        .insert(input)
        .select(
          'id, full_name, phone, address, gender, age_group, department, salvation_date, water_baptism_date, notes, created_at'
        )
        .single();
      if (error) throw new Error(error.message);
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
      if (error) throw new Error(error.message);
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
      if (error) throw new Error(error.message);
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
    if (isActivePreview) {
      if (existingId) {
        setDeptReports((prev) =>
          prev.map((r) => (r.id === existingId ? { ...r, ...input } : r))
        );
        showToast('ሪፖርቱ ተስተካክሏል።');
      } else {
        setDeptReports((prev) => [
          { id: crypto.randomUUID(), ...input, created_at: new Date().toISOString() },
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
        .update(input)
        .eq('id', existingId)
        .select(
          'id, department, report_frequency, report_period, report_date, submitted_by, submitter_phone, participants_count, programs_held_count, new_souls_or_members_count, performance_score, planned_activities, activities_summary, pending_activities, budget_and_resources_note, challenges_and_requests, next_period_plan, leadership_feedback, status, created_at'
        )
        .single();
      if (error) throw new Error(error.message);
      const updated = data as DepartmentReport;
      setDeptReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      showToast('የክፍሉ የአፈጻጸም ሪፖርት ተስተካክሏል።');
    } else {
      const { data, error } = await supabase
        .from('department_reports')
        .insert(input)
        .select(
          'id, department, report_frequency, report_period, report_date, submitted_by, submitter_phone, participants_count, programs_held_count, new_souls_or_members_count, performance_score, planned_activities, activities_summary, pending_activities, budget_and_resources_note, challenges_and_requests, next_period_plan, leadership_feedback, status, created_at'
        )
        .single();
      if (error) throw new Error(error.message);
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

  // CRUD: Ministers & Applicants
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
      if (error) throw new Error(error.message);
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
      if (error) throw new Error(error.message);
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
    setGenderFilter('all');
    setAgeGroupFilter('all');
  };

  const handleSelectDepartmentFromReport = (department: string) => {
    setDepartmentFilter(department);
    setActiveTab('directory');
  };

  if (authChecking) {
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

  const navItems: { id: ActiveTab; label: string; shortLabel: string; icon: typeof Users }[] = [
    { id: 'directory', label: 'ምዕመናን (Members)', shortLabel: 'ምዕመናን', icon: Users },
    {
      id: 'deptRoster',
      label: 'የክፍል አባላት እና ተጠሪዎች',
      shortLabel: 'ተጠሪዎች እና አባላት',
      icon: UserCheck,
    },
    {
      id: 'deptReports',
      label: 'የአገልግሎት ዘርፎች ፖርታል',
      shortLabel: 'ዘርፎች ፖርታል',
      icon: ClipboardList,
    },
    {
      id: 'ministers',
      label: 'አገልጋዮች እና አመልካቾች',
      shortLabel: 'አገልጋዮች',
      icon: Briefcase,
    },
    {
      id: 'reports',
      label: 'አጠቃላይ ድምር እና CSV',
      shortLabel: 'ድምር ሪፖርት',
      icon: BarChart3,
    },
  ];

  const pageTitleMap: Record<ActiveTab, string> = {
    directory: 'ሩሆቦት ሙሉ ወንጌል — የምዕመናን ዝርዝር',
    deptRoster: 'የአገልግሎት ክፍል አባላት እና ተጠሪዎች',
    deptReports: 'የአገልግሎት ዘርፎች ፖርታል እና የስራ አፈጻጸም',
    ministers: 'የሙሉ ጊዜ፣ እራስ አገዝ እና አመልካች አገልጋዮች',
    reports: 'አጠቃላይ ድምር እና የExcel (CSV) ሪፖርት',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-900 text-white">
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
          <span className="truncate text-sm font-bold text-slate-900">
            ሩሆቦት ሙሉ ወንጌል
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="ዋና ማውጫ">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                  activeTab === item.id
                    ? 'bg-rose-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-200 p-4">
          <div
            className="truncate text-xs text-slate-500"
            title={session?.user.email ?? 'ቅድመ-እይታ ሁነታ (Preview)'}
          >
            {session?.user.email ?? 'ቅድመ-እይታ ሁነታ (Preview)'}
          </div>

          <button
            type="button"
            onClick={() => setSetupGuideOpen(true)}
            className="flex min-h-[38px] w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>SQL እና Vercel መመሪያ</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex min-h-[38px] w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isActivePreview ? 'የLogin ገጽ እይ' : 'ውጣ (Sign Out)'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-50 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <span className="truncate text-sm font-bold text-slate-900">
                ሩሆቦት ሙሉ ወንጌል ዳታቤዝ
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="ዝጋ"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium ${
                      activeTab === item.id
                        ? 'bg-rose-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="space-y-2 border-t border-slate-200 p-4">
              <p className="truncate text-xs text-slate-500">
                {session?.user.email ?? 'ቅድመ-እይታ ሁነታ (Preview)'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSetupGuideOpen(true);
                }}
                className="flex min-h-[42px] w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700"
              >
                <Database className="h-4 w-4" aria-hidden="true" />
                <span>SQL እና Vercel መመሪያ</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex min-h-[42px] w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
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
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:h-16 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-label="ማውጫ ክፈት"
            >
              <Menu className="h-5 w-5" />
            </button>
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
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-rose-900 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-rose-950 sm:px-4 sm:text-sm"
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
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                {item.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {isActivePreview && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:text-sm">
              <p className="leading-relaxed">
                <strong>ቅድመ-እይታ ሁነታ (Preview Mode)፦</strong> የአፑን ገጽታና አሰራር እዚህ መሞከር
                ይችላሉ። ከSupabase ዳታቤዝ ጋር ለማገናኘት{' '}
                <code className="font-mono">VITE_SUPABASE_URL</code> እና{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> ያስገቡ።
              </p>
              <div className="flex items-center gap-2">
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
              members={members}
              loading={loadingMembers}
              error={membersError}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              departmentFilter={departmentFilter}
              onDepartmentFilterChange={setDepartmentFilter}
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
            />
          )}

          {activeTab === 'deptRoster' && (
            <DepartmentRosterSection
              roster={roster}
              loading={loadingRoster}
              error={rosterError}
              onSave={handleSaveRoster}
              onDelete={handleDeleteRoster}
              onRetry={fetchRoster}
            />
          )}

          {activeTab === 'deptReports' && (
            <DepartmentReportsSection
              reports={deptReports}
              members={members}
              roster={roster}
              loading={loadingDeptReports}
              error={deptReportsError}
              onSave={handleSaveDeptReport}
              onDelete={handleDeleteDeptReport}
              onRetry={fetchDeptReports}
            />
          )}

          {activeTab === 'ministers' && (
            <MinistersSection
              ministers={ministers}
              loading={loadingMinisters}
              error={ministersError}
              onSave={handleSaveMinister}
              onDelete={handleDeleteMinister}
              onRetry={fetchMinisters}
            />
          )}

          {activeTab === 'reports' && (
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
    </div>
  );
}
