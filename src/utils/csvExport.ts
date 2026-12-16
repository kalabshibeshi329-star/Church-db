import type {
  ChurchMember,
  DepartmentReport,
  DepartmentRosterEntry,
  DiscipleshipGroup,
  DiscipleshipStudent,
  MinisterRecord,
} from '../types/member';

function escapeCsvCell(rawValue: string | number | null | undefined): string {
  const str = (rawValue ?? '').toString();
  const safeStr = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = safeStr.replace(/"/g, '""');
  return `"${escaped}"`;
}

function downloadCsvFile(headers: string[], rows: string[][], filenamePrefix: string): void {
  const csvBody = [
    headers.map((h) => escapeCsvCell(h)).join(','),
    ...rows.map((r) => r.join(',')),
  ].join('\r\n');
  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}-${dateStamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportMembersToCsv(
  members: ChurchMember[],
  filenamePrefix = 'rehobot-members'
): void {
  const headers = [
    'ሙሉ ስም (Full Name)',
    'ስልክ (Phone)',
    'አድራሻ (Address)',
    'ጾታ (Gender)',
    'የእድሜ ክልል (Age Group)',
    'የትምህርት ደረጃ (Education Level)',
    'ጌታን ያገኙበት ቀን (Salvation Date)',
    'የውሃ ጥምቀት የወሰዱበት ቀን (Water Baptism Date)',
    'ተጨማሪ ማስታወሻ (Notes)',
    'የተመዘገበበት ቀን (Created At)',
  ];

  const rows = members.map((member) => [
    escapeCsvCell(member.full_name),
    escapeCsvCell(member.phone),
    escapeCsvCell(member.address),
    escapeCsvCell(member.gender),
    escapeCsvCell(member.age_group),
    escapeCsvCell(member.education_level),
    escapeCsvCell(member.salvation_date),
    escapeCsvCell(member.water_baptism_date),
    escapeCsvCell(member.notes),
    escapeCsvCell(new Date(member.created_at).toLocaleDateString('en-CA')),
  ]);

  downloadCsvFile(headers, rows, filenamePrefix);
}

export function exportRosterToCsv(
  roster: DepartmentRosterEntry[],
  filenamePrefix = 'rehobot-department-roster'
): void {
  const headers = [
    'ሙሉ ስም (Full Name)',
    'ስልክ (Phone)',
    'የአገልግሎት ክፍል (Department)',
    'ኃላፊነት / ሚና (Role)',
    'ተጠሪ ነው? (Is Leader)',
    'የገቡበት ቀን (Joined Date)',
    'ማስታወሻ (Notes)',
  ];

  const rows = roster.map((entry) => [
    escapeCsvCell(entry.full_name),
    escapeCsvCell(entry.phone),
    escapeCsvCell(entry.department),
    escapeCsvCell(entry.role_title),
    escapeCsvCell(entry.is_leader ? 'ተጠሪ (Leader)' : 'አባል (Member)'),
    escapeCsvCell(entry.joined_date ?? ''),
    escapeCsvCell(entry.notes),
  ]);

  downloadCsvFile(headers, rows, filenamePrefix);
}

export function exportDepartmentReportsToCsv(
  reports: DepartmentReport[],
  filenamePrefix = 'rehobot-department-reports'
): void {
  const headers = [
    'የአገልግሎት ክፍል (Department)',
    'የሪፖርት ዓይነት (Frequency)',
    'የሪፖርት ወቅት (Report Period)',
    'የሪፖርት ቀን (Report Date)',
    'ሪፖርት አቅራቢ (Submitted By)',
    'ስልክ (Phone)',
    'የአፈጻጸም መቶኛ % (Performance Score)',
    'የተደረጉ መርሃ ግብሮች (Programs Held)',
    'የተሳታፊዎች ብዛት (Participants)',
    'አዲስ የተቀላቀሉ / ነፍሳት (New Souls/Members)',
    'የታቀዱ ስራዎች (Planned Activities)',
    'የተከናወኑ ስራዎች (Executed Activities)',
    'ያልተከናወኑ ስራዎች እና ምክንያት (Pending Activities)',
    'የበጀት እና ንብረት አጠቃቀም (Budget & Resources)',
    'ተግዳሮቶች እና የድጋፍ ጥያቄዎች (Challenges & Requests)',
    'የቀጣይ ጊዜ እቅድ (Next Period Plan)',
    'የአመራር አስተያየት (Leadership Feedback)',
    'ሁኔታ (Status)',
  ];

  const rows = reports.map((r) => [
    escapeCsvCell(r.department),
    escapeCsvCell(r.report_frequency),
    escapeCsvCell(r.report_period),
    escapeCsvCell(r.report_date),
    escapeCsvCell(r.submitted_by),
    escapeCsvCell(r.submitter_phone),
    escapeCsvCell(`${r.performance_score ?? 0}%`),
    escapeCsvCell(r.programs_held_count ?? 0),
    escapeCsvCell(r.participants_count ?? 0),
    escapeCsvCell(r.new_souls_or_members_count ?? 0),
    escapeCsvCell(r.planned_activities),
    escapeCsvCell(r.activities_summary),
    escapeCsvCell(r.pending_activities),
    escapeCsvCell(r.budget_and_resources_note),
    escapeCsvCell(r.challenges_and_requests),
    escapeCsvCell(r.next_period_plan),
    escapeCsvCell(r.leadership_feedback),
    escapeCsvCell(r.status),
  ]);

  downloadCsvFile(headers, rows, filenamePrefix);
}

export function exportMinistersToCsv(
  ministers: MinisterRecord[],
  filenamePrefix = 'rehobot-ministers'
): void {
  const headers = [
    'ሙሉ ስም (Full Name)',
    'ስልክ (Phone)',
    'አድራሻ (Address)',
    'ጾታ (Gender)',
    'የአገልጋይ ምድብ (Category)',
    'የአገልግሎት ዘርፍ (Ministry Sector)',
    'የስራ/የድጋፍ ሁኔታ (Occupation / Support)',
    'ሁኔታ (Status)',
    'ቀን (Date)',
    'የስልጠና / መንፈሳዊ ማስታወሻ (Training / Spiritual Note)',
    'ተጨማሪ ማስታወሻ (Notes)',
  ];

  const rows = ministers.map((m) => [
    escapeCsvCell(m.full_name),
    escapeCsvCell(m.phone),
    escapeCsvCell(m.address),
    escapeCsvCell(m.gender),
    escapeCsvCell(m.minister_category),
    escapeCsvCell(m.ministry_sector),
    escapeCsvCell(m.occupation_or_support),
    escapeCsvCell(m.application_status),
    escapeCsvCell(m.start_or_application_date ?? ''),
    escapeCsvCell(m.training_or_spiritual_note),
    escapeCsvCell(m.notes),
  ]);

  downloadCsvFile(headers, rows, filenamePrefix);
}

export function exportDiscipleshipToCsv(
  groups: DiscipleshipGroup[],
  students: DiscipleshipStudent[],
  filenamePrefix = 'rehobot-salvation-discipleship'
): void {
  const headers = [
    'የትምህርት ዘርፍ (Program Type)',
    'የምድብ / ቡድን ስም (Group Name)',
    'አስተማሪ / መምህር (Teacher)',
    'የመምህር ስልክ (Teacher Phone)',
    'የሚከታተል ክፍል (Department)',
    'መርሃ ግብር / ሰዓት (Schedule)',
    'የቡድን ሁኔታ (Group Status)',
    'የተማሪዎች ብዛት (Student Count)',
    'የተማሪ ስም (Student Name)',
    'የተማሪ ስልክ (Student Phone)',
    'ጾታ (Gender)',
    'የትምህርት ደረጃ / ምዕራፍ (Lesson Progress)',
    'የተማሪ ሁኔታ (Student Status)',
    'የጀመሩበት ቀን (Enrolled Date)',
    'ማስታወሻ (Notes)',
  ];

  const rows: string[][] = [];

  for (const group of groups) {
    const groupStudents = students.filter((s) => s.group_id === group.id);
    const effectiveCount =
      groupStudents.length > 0 ? groupStudents.length : group.manual_student_count;

    if (groupStudents.length === 0) {
      rows.push([
        escapeCsvCell(group.program_type),
        escapeCsvCell(group.group_name),
        escapeCsvCell(group.teacher_name),
        escapeCsvCell(group.teacher_phone),
        escapeCsvCell(group.department),
        escapeCsvCell(group.schedule),
        escapeCsvCell(group.status),
        escapeCsvCell(effectiveCount),
        escapeCsvCell('— (በቁጥር ብቻ የተመዘገበ)'),
        escapeCsvCell(''),
        escapeCsvCell(''),
        escapeCsvCell(''),
        escapeCsvCell(''),
        escapeCsvCell(group.start_date ?? ''),
        escapeCsvCell(group.notes),
      ]);
    } else {
      for (const student of groupStudents) {
        rows.push([
          escapeCsvCell(group.program_type),
          escapeCsvCell(group.group_name),
          escapeCsvCell(group.teacher_name),
          escapeCsvCell(group.teacher_phone),
          escapeCsvCell(group.department),
          escapeCsvCell(group.schedule),
          escapeCsvCell(group.status),
          escapeCsvCell(effectiveCount),
          escapeCsvCell(student.full_name),
          escapeCsvCell(student.phone),
          escapeCsvCell(student.gender),
          escapeCsvCell(student.lesson_progress),
          escapeCsvCell(student.status),
          escapeCsvCell(student.enrolled_date ?? ''),
          escapeCsvCell(student.notes || group.notes),
        ]);
      }
    }
  }

  downloadCsvFile(headers, rows, filenamePrefix);
}
