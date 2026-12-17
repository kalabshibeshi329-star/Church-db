import writeXlsxFile, { type Row } from 'write-excel-file/browser';
import type {
  ChurchMember,
  DepartmentReport,
  DepartmentRosterEntry,
  DiscipleshipGroup,
  DiscipleshipStudent,
  MinisterRecord,
} from '../types/member';

function sanitizeStringCell(rawValue: string | number | null | undefined): string {
  const str = (rawValue ?? '').toString();
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.style.display = 'none';
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();

  setTimeout(() => {
    URL.revokeObjectURL(url);
    if (link.parentNode) {
      link.parentNode.removeChild(link);
    }
  }, 15000);
}

function buildFallbackCsvDownload(
  headers: string[],
  rows: (string | number)[][],
  filenamePrefix: string
): void {
  const escapeCsvCell = (val: string | number) => {
    const safe = sanitizeStringCell(val);
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const csvBody = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\r\n');
  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(blob, `${filenamePrefix}-${dateStamp}.csv`);
}

async function downloadExcelWorkbook(
  sheetName: string,
  headers: string[],
  rawRows: (string | number)[][],
  filenamePrefix: string
): Promise<void> {
  const safeSheetName = sheetName.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Data';

  const headerRow: Row = headers.map((header) => ({
    value: header,
    type: String,
    fontWeight: 'bold',
    backgroundColor: '#881337',
    textColor: '#FFFFFF',
    alignVertical: 'center',
    wrap: true,
    height: 28,
  }));

  const dataRows: Row[] = rawRows.map((row, rowIndex) =>
    row.map((cell) => {
      const isAlt = rowIndex % 2 === 1;
      if (typeof cell === 'number' && Number.isFinite(cell)) {
        return {
          value: cell,
          type: Number,
          alignVertical: 'center',
          backgroundColor: isAlt ? '#FFF1F2' : '#FFFFFF',
        };
      }
      return {
        value: sanitizeStringCell(cell),
        type: String,
        alignVertical: 'center',
        wrap: true,
        backgroundColor: isAlt ? '#FFF1F2' : '#FFFFFF',
      };
    })
  );

  const columns = headers.map((header, colIdx) => {
    let maxLen = header.length;
    for (const row of rawRows) {
      const cellStr = (row[colIdx] ?? '').toString();
      const firstLineLen = cellStr.split('\n')[0]?.length ?? 0;
      if (firstLineLen > maxLen) {
        maxLen = firstLineLen;
      }
    }
    return {
      width: Math.min(44, Math.max(15, maxLen + 4)),
    };
  });

  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `${filenamePrefix}-${dateStamp}.xlsx`;

  try {
    const blob = await writeXlsxFile(
      [headerRow, ...dataRows],
      {
        sheet: safeSheetName,
        columns,
        stickyRowsCount: 1,
        showGridLines: true,
      },
      {
        fontFamily: 'Noto Sans Ethiopic',
        fontSize: 11,
        worker: false,
      }
    ).toBlob();

    triggerBlobDownload(blob, filename);
  } catch (err) {
    console.error('Excel export failed, falling back to CSV:', err);
    buildFallbackCsvDownload(headers, rawRows, filenamePrefix);
  }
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
    member.full_name,
    member.phone,
    member.address ?? '',
    member.gender,
    member.age_group,
    member.education_level ?? '',
    member.salvation_date ?? '',
    member.water_baptism_date ?? '',
    member.notes ?? '',
    new Date(member.created_at).toLocaleDateString('en-CA'),
  ]);

  void downloadExcelWorkbook('ምዕመናን (Members)', headers, rows, filenamePrefix);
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
    entry.full_name,
    entry.phone,
    entry.department,
    entry.role_title,
    entry.is_leader ? 'ተጠሪ (Leader)' : 'አባል (Member)',
    entry.joined_date ?? '',
    entry.notes ?? '',
  ]);

  void downloadExcelWorkbook('የክፍል ተጠሪዎች እና አባላት', headers, rows, filenamePrefix);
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
    'የአፈጻጸም መቶኛ % (Score)',
    'የተደረጉ መርሃ ግብሮች (Programs)',
    'የተሳታፊዎች ብዛት (Participants)',
    'አዲስ የተቀላቀሉ / ነፍሳት (New Souls)',
    'የታቀዱ ስራዎች (Planned)',
    'የተከናወኑ ስራዎች (Executed)',
    'ያልተከናወኑ ስራዎች (Pending)',
    'የበጀት እና ንብረት ማስታወሻ (Budget)',
    'ተግዳሮቶች እና ጥያቄዎች (Challenges)',
    'የቀጣይ ጊዜ እቅድ (Next Plan)',
    'የአመራር አስተያየት (Feedback)',
    'ሁኔታ (Status)',
  ];

  const rows = reports.map((r) => [
    r.department,
    r.report_frequency,
    r.report_period,
    r.report_date,
    r.submitted_by,
    r.submitter_phone ?? '',
    r.performance_score ?? 0,
    r.programs_held_count ?? 0,
    r.participants_count ?? 0,
    r.new_souls_or_members_count ?? 0,
    r.planned_activities ?? '',
    r.activities_summary,
    r.pending_activities ?? '',
    r.budget_and_resources_note ?? '',
    r.challenges_and_requests ?? '',
    r.next_period_plan ?? '',
    r.leadership_feedback ?? '',
    r.status,
  ]);

  void downloadExcelWorkbook('የክፍሎች ሪፖርት', headers, rows, filenamePrefix);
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
    'የስራ/የድጋፍ ሁኔታ (Support)',
    'ሁኔታ (Status)',
    'ቀን (Date)',
    'የስልጠና / መንፈሳዊ ማስታወሻ',
    'ተጨማሪ ማስታወሻ (Notes)',
  ];

  const rows = ministers.map((m) => [
    m.full_name,
    m.phone,
    m.address ?? '',
    m.gender,
    m.minister_category,
    m.ministry_sector,
    m.occupation_or_support ?? '',
    m.application_status,
    m.start_or_application_date ?? '',
    m.training_or_spiritual_note ?? '',
    m.notes ?? '',
  ]);

  void downloadExcelWorkbook('አገልጋዮች እና አመልካቾች', headers, rows, filenamePrefix);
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
    'የትምህርት ደረጃ / ምዕራፍ (Progress)',
    'የተማሪ ሁኔታ (Student Status)',
    'የጀመሩበት ቀን (Enrolled Date)',
    'ማስታወሻ (Notes)',
  ];

  const rows: (string | number)[][] = [];

  for (const group of groups) {
    const groupStudents = students.filter((s) => s.group_id === group.id);
    const effectiveCount =
      groupStudents.length > 0 ? groupStudents.length : group.manual_student_count;

    if (groupStudents.length === 0) {
      rows.push([
        group.program_type,
        group.group_name,
        group.teacher_name,
        group.teacher_phone ?? '',
        group.department,
        group.schedule ?? '',
        group.status,
        effectiveCount,
        '— (በቁጥር ብቻ የተመዘገበ)',
        '',
        '',
        '',
        '',
        group.start_date ?? '',
        group.notes ?? '',
      ]);
    } else {
      for (const student of groupStudents) {
        rows.push([
          group.program_type,
          group.group_name,
          group.teacher_name,
          group.teacher_phone ?? '',
          group.department,
          group.schedule ?? '',
          group.status,
          effectiveCount,
          student.full_name,
          student.phone ?? '',
          student.gender,
          student.lesson_progress ?? '',
          student.status,
          student.enrolled_date ?? '',
          student.notes || group.notes || '',
        ]);
      }
    }
  }

  void downloadExcelWorkbook('የደህንነት እና ደቀመዝሙር', headers, rows, filenamePrefix);
}
