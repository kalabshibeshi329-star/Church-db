import { ArrowRight, Download } from 'lucide-react';
import { useMemo } from 'react';
import {
  AGE_GROUP_OPTIONS,
  type ChurchMember,
  MINISTRY_DEPARTMENTS,
} from '../types/member';
import { exportMembersToCsv } from '../utils/csvExport';

interface MinistryReportsProps {
  members: ChurchMember[];
  loading: boolean;
  onSelectDepartment: (department: string) => void;
}

export function MinistryReports({
  members,
  loading,
  onSelectDepartment,
}: MinistryReportsProps) {
  const stats = useMemo(() => {
    const total = members.length;
    const maleCount = members.filter((m) => m.gender === 'ወንድ').length;
    const femaleCount = members.filter((m) => m.gender === 'ሴት').length;
    const withNotesCount = members.filter(
      (m) => Boolean(m.confession_or_baptism_note?.trim())
    ).length;

    const departmentMap = new Map<string, ChurchMember[]>();
    for (const dept of MINISTRY_DEPARTMENTS) {
      departmentMap.set(dept.value, []);
    }
    for (const member of members) {
      const list = departmentMap.get(member.department) ?? [];
      list.push(member);
      departmentMap.set(member.department, list);
    }

    const departmentRows = Array.from(departmentMap.entries()).map(([name, list]) => {
      const meta = MINISTRY_DEPARTMENTS.find((d) => d.value === name);
      const count = list.length;
      const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
      return {
        name,
        english: meta?.english ?? 'Department',
        members: list,
        count,
        percentage,
      };
    });

    const ageRows = AGE_GROUP_OPTIONS.map((opt) => {
      const count = members.filter((m) => m.age_group === opt.value).length;
      const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
      return {
        label: opt.label,
        english: opt.english,
        count,
        percentage,
      };
    });

    const activeDepartmentsCount = departmentRows.filter((r) => r.count > 0).length;

    return {
      total,
      maleCount,
      femaleCount,
      withNotesCount,
      activeDepartmentsCount,
      departmentRows,
      ageRows,
    };
  }, [members]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            አጠቃላይ ምዕመናን (Total Members)
          </p>
          <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
            {stats.total}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            ንቁ የአገልግሎት ክፍሎች (Active Departments)
          </p>
          <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
            {stats.activeDepartmentsCount}{' '}
            <span className="text-base font-normal text-slate-400">
              / {MINISTRY_DEPARTMENTS.length}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            ወንድ / ሴት (Gender Split)
          </p>
          <p className="font-mono-tabular mt-2 text-2xl font-bold text-slate-900">
            {stats.maleCount}{' '}
            <span className="text-sm font-normal text-slate-400">ወ</span>{' '}
            <span className="text-slate-300">/</span> {stats.femaleCount}{' '}
            <span className="text-sm font-normal text-slate-400">ሴ</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            የንስሐ/ጥምቀት ማስታወሻ (Spiritual Notes)
          </p>
          <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
            {stats.withNotesCount}
          </p>
        </div>
      </div>

      {/* Department Breakdown Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              በእያንዳንዱ የአገልግሎት ክፍል ያሉ ምዕመናን ብዛት
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              የአገልግሎት ክፍሉን በመጫን የክፍሉን አባላት ዝርዝር በቀጥታ ማየት ይችላሉ።
            </p>
          </div>
          <button
            type="button"
            onClick={() => exportMembersToCsv(members, 'ruhobot-all-members')}
            disabled={members.length === 0}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-rose-900 px-4 py-2 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-rose-950 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>ሁሉንም ወደ Excel (CSV) አውርድ</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {stats.departmentRows.map((row) => (
            <div
              key={row.name}
              className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-4 sm:justify-start">
                  <button
                    type="button"
                    onClick={() => onSelectDepartment(row.name)}
                    className="inline-flex items-center gap-1.5 text-left text-sm font-semibold text-slate-900 hover:text-rose-900 hover:underline"
                  >
                    <span>{row.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </button>
                  <span className="text-xs text-slate-500">{row.english}</span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-rose-900 transition-all duration-300"
                      style={{ width: `${row.percentage}%` }}
                    />
                  </div>
                  <span className="font-mono-tabular w-12 text-right text-xs font-medium text-slate-600">
                    {row.percentage}%
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className="font-mono-tabular text-base font-bold text-slate-900">
                  {row.count}{' '}
                  <span className="text-xs font-normal text-slate-500">ምዕመን</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    exportMembersToCsv(
                      row.members,
                      `ruhobot-${row.english.toLowerCase().replace(/\s+/g, '-')}`
                    )
                  }
                  disabled={row.count === 0}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>CSV</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Age Group Distribution */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            በእድሜ ክልል የምዕመናን ክፍፍል (Age Group Distribution)
          </h2>
        </div>
        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          {stats.ageRows.map((age) => (
            <div key={age.label} className="p-5">
              <p className="text-sm font-medium text-slate-900">{age.label}</p>
              <p className="mt-0.5 text-xs text-slate-500">{age.english}</p>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="font-mono-tabular text-2xl font-bold text-slate-900">
                  {age.count}
                </span>
                <span className="font-mono-tabular text-xs font-medium text-slate-500">
                  {age.percentage}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
