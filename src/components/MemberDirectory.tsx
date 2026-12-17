import {
  Download,
  Eye,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo } from 'react';
import {
  AGE_GROUP_OPTIONS,
  type ChurchMember,
  EDUCATION_LEVEL_OPTIONS,
  GENDER_OPTIONS,
  MINISTRY_DEPARTMENTS,
} from '../types/member';
import { exportMembersToCsv } from '../utils/csvExport';

interface MemberDirectoryProps {
  members: ChurchMember[];
  loading: boolean;
  error: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  departmentFilter: string;
  onDepartmentFilterChange: (value: string) => void;
  educationFilter: string;
  onEducationFilterChange: (value: string) => void;
  genderFilter: string;
  onGenderFilterChange: (value: string) => void;
  ageGroupFilter: string;
  onAgeGroupFilterChange: (value: string) => void;
  onResetFilters: () => void;
  onAddNew: () => void;
  onView: (member: ChurchMember) => void;
  onEdit: (member: ChurchMember) => void;
  onDelete: (member: ChurchMember) => void;
  onRetry: () => void;
  lockedDepartment?: string | null;
}

export function MemberDirectory({
  members,
  loading,
  error,
  searchQuery,
  onSearchChange,
  departmentFilter,
  educationFilter,
  onEducationFilterChange,
  genderFilter,
  onGenderFilterChange,
  ageGroupFilter,
  onAgeGroupFilterChange,
  onResetFilters,
  onAddNew,
  onView,
  onEdit,
  onDelete,
  onRetry,
  lockedDepartment,
}: MemberDirectoryProps) {
  const effectiveDepartmentFilter = lockedDepartment ?? departmentFilter;
  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return members.filter((member) => {
      const matchesQuery =
        !query ||
        member.full_name.toLowerCase().includes(query) ||
        member.phone.toLowerCase().includes(query) ||
        (member.address ?? '').toLowerCase().includes(query);

      const matchesDepartment =
        effectiveDepartmentFilter === 'all' || member.department === effectiveDepartmentFilter;
      const matchesEducation =
        educationFilter === 'all' ||
        (educationFilter === 'unspecified'
          ? !member.education_level
          : member.education_level === educationFilter);
      const matchesGender = genderFilter === 'all' || member.gender === genderFilter;
      const matchesAge = ageGroupFilter === 'all' || member.age_group === ageGroupFilter;

      return (
        matchesQuery &&
        matchesDepartment &&
        matchesEducation &&
        matchesGender &&
        matchesAge
      );
    });
  }, [
    members,
    searchQuery,
    effectiveDepartmentFilter,
    educationFilter,
    genderFilter,
    ageGroupFilter,
  ]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    (!lockedDepartment && departmentFilter !== 'all') ||
    educationFilter !== 'all' ||
    genderFilter !== 'all' ||
    ageGroupFilter !== 'all';

  return (
    <div className="space-y-5">
      {/* Search, Filters & Export Bar */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative sm:col-span-2 lg:col-span-4">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="በስም ወይም በስልክ ቁጥር ይፈልጉ..."
                aria-label="በስም ወይም በስልክ ቁጥር ይፈልጉ"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-4">
              <select
                value={educationFilter}
                onChange={(e) => onEducationFilterChange(e.target.value)}
                aria-label="በትምህርት ደረጃ አጣራ"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              >
                <option value="all">የትምህርት ደረጃ (ሁሉም)</option>
                {EDUCATION_LEVEL_OPTIONS.map((edu) => (
                  <option key={edu.value} value={edu.value}>
                    {edu.label}
                  </option>
                ))}
                <option value="unspecified">ያልተገለጸ (Unspecified)</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={genderFilter}
                onChange={(e) => onGenderFilterChange(e.target.value)}
                aria-label="በጾታ አጣራ"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              >
                <option value="all">ጾታ (ሁሉም)</option>
                {GENDER_OPTIONS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={ageGroupFilter}
                onChange={(e) => onAgeGroupFilterChange(e.target.value)}
                aria-label="በእድሜ ክልል አጣራ"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              >
                <option value="all">እድሜ (ሁሉም)</option>
                {AGE_GROUP_OPTIONS.map((age) => (
                  <option key={age.value} value={age.value}>
                    {age.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => exportMembersToCsv(filteredMembers)}
              disabled={filteredMembers.length === 0}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold whitespace-nowrap text-emerald-900 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 xl:w-auto"
            >
              <Download className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>Excel (.xlsx) አውርድ</span>
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
            <span>
              የሚታዩ ምዕመናን፦ <strong className="text-slate-900">{filteredMembers.length}</strong> ከ{' '}
              <strong className="text-slate-900">{members.length}</strong> አጠቃላይ
            </span>
            {lockedDepartment && (
              <span>
                · ክፍል፦{' '}
                <strong className="text-slate-700">
                  {MINISTRY_DEPARTMENTS.find((d) => d.value === lockedDepartment)?.label ??
                    lockedDepartment}
                </strong>
              </span>
            )}
            {!lockedDepartment && departmentFilter !== 'all' && (
              <span>
                · የተመረጠ ክፍል፦{' '}
                <strong className="text-rose-900">
                  {MINISTRY_DEPARTMENTS.find((d) => d.value === departmentFilter)?.label ??
                    departmentFilter}
                </strong>
              </span>
            )}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 font-medium text-rose-900 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ማጣሪያዎችን አጽዳ (Reset)</span>
            </button>
          )}
        </div>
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

      {/* Loading Skeleton */}
      {loading ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="space-y-2">
                  <div className="h-4 w-44 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="h-4 w-28 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      ) : members.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
            <Users className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            እስካሁን የተመዘገበ ምዕመን የለም
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            የመጀመሪያውን ምዕመን መረጃ በመመዝገብ የርሆቦት ሙሉ ወንጌል ቤተክርስትያንን ዳታቤዝ ማደራጀት ይጀምሩ።
          </p>
          <button
            type="button"
            onClick={onAddNew}
            className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-rose-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-950"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>የመጀመሪያ ምዕመን መዝግብ</span>
          </button>
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-900">
            ከፍለጋዎ ወይም ከማጣሪያዎ ጋር የሚዛመድ ምዕመን አልተገኘም።
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>ሁሉንም አሳይ</span>
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-gradient-to-r from-rose-50/70 via-slate-50 to-amber-50/60 text-xs font-semibold text-slate-700">
                    <th className="px-4 py-3.5 whitespace-nowrap">ሙሉ ስም</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">ስልክ ቁጥር</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">የትምህርት ደረጃ</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">ጾታ / እድሜ</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">አድራሻ</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">እርምጃዎች</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMembers.map((member, index) => {
                    const avatarPalettes = [
                      'bg-rose-100 text-rose-800',
                      'bg-indigo-100 text-indigo-800',
                      'bg-emerald-100 text-emerald-800',
                      'bg-amber-100 text-amber-800',
                      'bg-teal-100 text-teal-800',
                    ];
                    const avatarTone = avatarPalettes[index % avatarPalettes.length];
                    const initial = member.full_name.trim().charAt(0) || 'ም';
                    return (
                      <tr
                        key={member.id}
                        className="transition-colors hover:bg-rose-50/35"
                      >
                        <td className="px-4 py-3.5 font-medium text-slate-900">
                          <button
                            type="button"
                            onClick={() => onView(member)}
                            className="inline-flex items-center gap-2.5 text-left hover:text-rose-900 hover:underline"
                          >
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${avatarTone}`}
                              aria-hidden="true"
                            >
                              {initial}
                            </span>
                            <span className="min-w-0 font-semibold">{member.full_name}</span>
                          </button>
                        </td>
                        <td className="font-mono-tabular px-4 py-3.5 whitespace-nowrap text-slate-700">
                          {member.phone}
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">
                          {member.education_level ? (
                            <span className="font-medium text-indigo-900">
                              {member.education_level}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">
                          <span
                            className={
                              member.gender === 'ወንድ'
                                ? 'font-medium text-sky-800'
                                : 'font-medium text-rose-800'
                            }
                          >
                            {member.gender}
                          </span>{' '}
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>{' '}
                          <span className="text-slate-600">{member.age_group}</span>
                        </td>
                        <td className="max-w-[220px] truncate px-4 py-3.5 text-slate-600">
                          {member.address || '—'}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onView(member)}
                              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                              title="ዝርዝር እይ (View)"
                              aria-label={`${member.full_name} ዝርዝር እይ`}
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEdit(member)}
                              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-900"
                              title="አስተካክል (Edit)"
                              aria-label={`${member.full_name} አስተካክል`}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(member)}
                              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                              title="ሰርዝ (Delete)"
                              aria-label={`${member.full_name} ሰርዝ`}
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

          {/* Mobile Card List View */}
          <div className="space-y-3 md:hidden">
            {filteredMembers.map((member) => (
              <div
                key={member.id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onView(member)}
                      className="block truncate text-left text-base font-semibold text-slate-900 hover:text-rose-900"
                    >
                      {member.full_name}
                    </button>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {member.education_level || 'የትምህርት ደረጃ አልተገለጸም'}{' '}
                      <span aria-hidden="true">·</span> {member.gender}{' '}
                      <span aria-hidden="true">·</span> {member.age_group}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700">
                  <a
                    href={`tel:${member.phone}`}
                    className="font-mono-tabular inline-flex items-center gap-1.5 font-medium text-rose-900"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{member.phone}</span>
                  </a>
                  {member.address && (
                    <span className="truncate text-xs text-slate-500">{member.address}</span>
                  )}
                </div>

                {(member.salvation_date || member.water_baptism_date || member.notes) && (
                  <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                    {[
                      member.salvation_date ? `ጌታን ያገኙበት፦ ${member.salvation_date}` : '',
                      member.water_baptism_date ? `የውሃ ጥምቀት፦ ${member.water_baptism_date}` : '',
                      member.notes,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onView(member)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>ዝርዝር</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(member)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>አስተካክል</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(member)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>ሰርዝ</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
