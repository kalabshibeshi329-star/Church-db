import type { Session } from '@supabase/supabase-js';
import {
  BarChart3,
  Database,
  LogOut,
  Menu,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { MemberDetailModal } from './components/MemberDetailModal';
import { MemberDirectory } from './components/MemberDirectory';
import { MemberFormModal } from './components/MemberFormModal';
import { MinistryReports } from './components/MinistryReports';
import { SetupGuideModal } from './components/SetupGuideModal';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import type { ChurchMember, ChurchMemberInput } from './types/member';

type ActiveTab = 'directory' | 'reports';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(isSupabaseConfigured);

  const [activeTab, setActiveTab] = useState<ActiveTab>('directory');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [setupGuideOpen, setSetupGuideOpen] = useState(false);

  const [members, setMembers] = useState<ChurchMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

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
    setFetchError(null);

    try {
      const { data, error } = await supabase
        .from('members')
        .select(
          'id, full_name, phone, address, gender, age_group, department, confession_or_baptism_note, notes, created_at'
        )
        .order('created_at', { ascending: false });

      if (error) {
        if (error.message.includes('members') || error.code === '42P01') {
          setFetchError(
            'የ"members" ሠንጠረዥ በSupabase ውስጥ ገና አልተፈጠረም ወይም አልተገኘም። እባክዎ የSQL መመሪያውን ከፍተው ያረጋግጡ።'
          );
        } else {
          setFetchError(`ዳታውን ማምጣት አልተቻለም፦ ${error.message}`);
        }
        return;
      }

      setMembers((data as ChurchMember[]) ?? []);
    } catch {
      setFetchError('ከSupabase ዳታቤዝ ጋር መገናኘት አልተቻለም።');
    } finally {
      setLoadingMembers(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) {
      fetchMembers();
    } else {
      setMembers([]);
    }
  }, [session, fetchMembers]);

  const handleSaveMember = async (input: ChurchMemberInput, existingId?: string) => {
    if (!supabase || !session) {
      throw new Error('እባክዎ መጀመሪያ ወደ ስርዓቱ ይግቡ።');
    }

    if (existingId) {
      const { data, error } = await supabase
        .from('members')
        .update({
          full_name: input.full_name,
          phone: input.phone,
          address: input.address,
          gender: input.gender,
          age_group: input.age_group,
          department: input.department,
          confession_or_baptism_note: input.confession_or_baptism_note,
          notes: input.notes,
        })
        .eq('id', existingId)
        .select(
          'id, full_name, phone, address, gender, age_group, department, confession_or_baptism_note, notes, created_at'
        )
        .single();

      if (error) {
        throw new Error(error.message);
      }

      const updated = data as ChurchMember;
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      showToast('የምዕመኑ መረጃ በተሳካ ሁኔታ ተስተካክሏል።');
    } else {
      const { data, error } = await supabase
        .from('members')
        .insert({
          full_name: input.full_name,
          phone: input.phone,
          address: input.address,
          gender: input.gender,
          age_group: input.age_group,
          department: input.department,
          confession_or_baptism_note: input.confession_or_baptism_note,
          notes: input.notes,
        })
        .select(
          'id, full_name, phone, address, gender, age_group, department, confession_or_baptism_note, notes, created_at'
        )
        .single();

      if (error) {
        throw new Error(error.message);
      }

      const created = data as ChurchMember;
      setMembers((prev) => [created, ...prev]);
      showToast('አዲስ ምዕመን በተሳካ ሁኔታ ተመዝግቧል።');
    }
  };

  const handleDeleteMember = async (member: ChurchMember) => {
    if (!supabase) return;
    const { error } = await supabase.from('members').delete().eq('id', member.id);

    if (error) {
      setFetchError(`መረጃውን መሰረዝ አልተቻለም፦ ${error.message}`);
      return;
    }

    setMembers((prev) => prev.filter((m) => m.id !== member.id));
    showToast(`የ${member.full_name} መረጃ ተሰርዟል።`);
  };

  const handleSignOut = async () => {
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

  if (!session) {
    return (
      <>
        <AuthScreen onOpenSetupGuide={() => setSetupGuideOpen(true)} />
        <SetupGuideModal
          isOpen={setupGuideOpen}
          onClose={() => setSetupGuideOpen(false)}
          isConfigured={isSupabaseConfigured}
        />
      </>
    );
  }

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
          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === 'directory'
                ? 'bg-rose-900 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">ምዕመናን (Members)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === 'reports'
                ? 'bg-rose-900 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">የአገልግሎት ክፍሎች እና ሪፖርት</span>
          </button>
        </nav>

        <div className="space-y-2 border-t border-slate-200 p-4">
          <div className="truncate text-xs text-slate-500" title={session.user.email ?? ''}>
            {session.user.email}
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
            <span>ውጣ (Sign Out)</span>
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
              <button
                type="button"
                onClick={() => {
                  setActiveTab('directory');
                  setMobileMenuOpen(false);
                }}
                className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                  activeTab === 'directory'
                    ? 'bg-rose-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>ምዕመናን (Members)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('reports');
                  setMobileMenuOpen(false);
                }}
                className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                  activeTab === 'reports'
                    ? 'bg-rose-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
                <span>የአገልግሎት ክፍሎች እና ሪፖርት</span>
              </button>
            </nav>

            <div className="space-y-2 border-t border-slate-200 p-4">
              <p className="truncate text-xs text-slate-500">{session.user.email}</p>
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
                <span>ውጣ (Sign Out)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (Strictly concise single-row) */}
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
              {activeTab === 'directory'
                ? 'ሩሆቦት ሙሉ ወንጌል — የምዕመናን ዝርዝር'
                : 'ሩሆቦት ሙሉ ወንጌል — የአገልግሎት ክፍሎች እና ሪፖርት'}
            </h1>
          </div>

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
        </header>

        {/* Mobile Segmented Switcher */}
        <div className="border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('directory')}
              className={`min-h-[36px] rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'directory'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              ምዕመናን ({members.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className={`min-h-[36px] rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'reports'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              ድምር እና ሪፖርት
            </button>
          </div>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {toastMessage && (
            <div
              role="status"
              className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
            >
              {toastMessage}
            </div>
          )}

          {activeTab === 'directory' ? (
            <MemberDirectory
              members={members}
              loading={loadingMembers}
              error={fetchError}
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
          ) : (
            <MinistryReports
              members={members}
              loading={loadingMembers}
              onSelectDepartment={handleSelectDepartmentFromReport}
            />
          )}
        </main>
      </div>

      {/* Modals */}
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
