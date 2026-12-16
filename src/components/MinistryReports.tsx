import { ArrowRight, Download } from 'lucide-react';
import { useMemo } from 'react';
import {
  AGE_GROUP_OPTIONS,
  type ChurchMember,
  type DepartmentReport,
  type DepartmentRosterEntry,
  EDUCATION_LEVEL_OPTIONS,
  type MinisterRecord,
  MINISTRY_DEPARTMENTS,
} from '../types/member';
import {
  exportDepartmentReportsToCsv,
  exportMembersToCsv,
  exportMinistersToCsv,
  exportRosterToCsv,
} from '../utils/csvExport';

interface MinistryReportsProps {
  members: ChurchMember[];
  roster: DepartmentRosterEntry[];
  reports: DepartmentReport[];
  ministers: MinisterRecord[];
  loading: boolean;
  onSelectDepartment: (department: string) => void;
}

export function MinistryReports({
  members,
  roster,
  reports,
  ministers,
  loading,
  onSelectDepartment,
}: MinistryReportsProps) {
  const stats = useMemo(() => {
    const total = members.length;
    const maleCount = members.filter((m) => m.gender === 'ወንድ').length;
    const femaleCount = members.filter((m) => m.gender === 'ሴት').length;
    const leadersCount = roster.filter((r) => r.is_leader).length;
    const fullTimeCount = ministers.filter(
      (m) => m.minister_category === 'የሙሉ ጊዜ አገልጋይ'
    ).length;
    const selfSupportingCount = ministers.filter(
      (m) => m.minister_category === 'እራስ አገዝ አገልጋይ'
    ).length;
    const applicantsCount = ministers.filter(
      (m) => m.minister_category === 'ለሙሉ ጊዜ አገልግሎት አመልካች'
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
      const deptLeaders = roster.filter((r) => r.department === name && r.is_leader).length;
      const deptReports = reports.filter((r) => r.department === name).length;
      return {
        name,
        english: meta?.english ?? 'Department',
        members: list,
        count,
        percentage,
        deptLeaders,
        deptReports,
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

    const educationRows = EDUCATION_LEVEL_OPTIONS.map((opt) => {
      const count = members.filter((m) => m.education_level === opt.value).length;
      const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
      return {
        label: opt.label,
        english: opt.english,
        count,
        percentage,
      };
    });

    const unspecifiedEduCount = members.filter((m) => !m.education_level).length;

    return {
      total,
      maleCount,
      femaleCount,
      leadersCount,
      fullTimeCount,
      selfSupportingCount,
      applicantsCount,
      departmentRows,
      ageRows,
      educationRows,
      unspecifiedEduCount,
    };
  }, [members, roster, reports, ministers]);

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
      {/* Top Church-Wide KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            አጠቃላይ ምዕመናን (Total Members)
          </p>
          <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
            {stats.total}
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-slate-500">
            {stats.maleCount} ወ · {stats.femaleCount} ሴ
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            የአገልግሎት ክፍል ተጠሪዎች እና አባላት
          </p>
          <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
            {roster.length}
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-slate-500">
            ተጠሪዎች፦ {stats.leadersCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            የቀረቡ የክፍል ሪፖርቶች (Reports)
          </p>
          <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
            {reports.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            አገልጋዮች (ሙሉ ጊዜ / እራስ አገዝ / አመልካች)
          </p>
          <p className="font-mono-tabular mt-2 text-2xl font-bold text-rose-900">
            {stats.fullTimeCount} / {stats.selfSupportingCount} / {stats.applicantsCount}
          </p>
        </div>
      </div>

      {/* Department Breakdown Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              በእያንዳንዱ የአገልግሎት ክፍል ያሉ ምዕመናን፣ ተጠሪዎች እና ሪፖርቶች
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              የአገልግሎት ክፍሉን በመጫን የክፍሉን ምዕመናን ዝርዝር በቀጥታ ማየት ይችላሉ።
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportMembersToCsv(members, 'rehobot-all-members')}
              disabled={members.length === 0}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-rose-900 px-3.5 py-2 text-xs font-medium whitespace-nowrap text-white hover:bg-rose-950 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ምዕመናን CSV</span>
            </button>
            <button
              type="button"
              onClick={() => exportRosterToCsv(roster)}
              disabled={roster.length === 0}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ተጠሪዎች CSV</span>
            </button>
            <button
              type="button"
              onClick={() => exportDepartmentReportsToCsv(reports)}
              disabled={reports.length === 0}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ሪፖርቶች CSV</span>
            </button>
            <button
              type="button"
              onClick={() => exportMinistersToCsv(ministers)}
              disabled={ministers.length === 0}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>አገልጋዮች CSV</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {stats.departmentRows.map((row) => (
            <div
              key={row.name}
              className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2 sm:justify-start">
                  <button
                    type="button"
                    onClick={() => onSelectDepartment(row.name)}
                    className="inline-flex items-center gap-1.5 text-left text-sm font-semibold text-slate-900 hover:text-rose-900 hover:underline"
                  >
                    <span>{row.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </button>
                  <span className="text-xs text-slate-500">
                    {row.english} · ተጠሪዎች፦ {row.deptLeaders} · ሪፖርቶች፦ {row.deptReports}
                  </span>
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
                      `rehobot-${row.english.toLowerCase().replace(/\s+/g, '-')}`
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

      {/* Education Level Distribution */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            በትምህርት ደረጃ የምዕመናን ክፍፍል (Education Level Distribution)
          </h2>
          {stats.unspecifiedEduCount > 0 && (
            <span className="font-mono-tabular text-xs text-slate-500">
              ያልተገለጸ፦ {stats.unspecifiedEduCount}
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 lg:grid-cols-4">
          {stats.educationRows.map((edu) => (
            <div key={edu.label} className="border-b border-slate-100 p-5 sm:border-r">
              <p className="text-sm font-medium text-slate-900">{edu.label}</p>
              <p className="mt-0.5 text-xs text-slate-500">{edu.english}</p>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="font-mono-tabular text-2xl font-bold text-slate-900">
                  {edu.count}
                </span>
                <span className="font-mono-tabular text-xs font-medium text-slate-500">
                  {edu.percentage}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
