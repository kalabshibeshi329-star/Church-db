import type { ChurchMember } from '../types/member';

function escapeCsvCell(rawValue: string | null | undefined): string {
  const str = (rawValue ?? '').toString();
  // Prevent CSV formula injection when opened in Excel
  const safeStr = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = safeStr.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportMembersToCsv(
  members: ChurchMember[],
  filenamePrefix = 'ruhobot-members'
): void {
  const headers = [
    'ሙሉ ስም (Full Name)',
    'ስልክ (Phone)',
    'አድራሻ (Address)',
    'ጾታ (Gender)',
    'የእድሜ ክልል (Age Group)',
    'የአገልግሎት ክፍል (Department)',
    'የንስሐ / የጥምቀት ማስታወሻ (Confession / Baptism Note)',
    'ተጨማሪ ማስታወሻ (Notes)',
    'የተመዘገበበት ቀን (Created At)',
  ];

  const rows = members.map((member) => [
    escapeCsvCell(member.full_name),
    escapeCsvCell(member.phone),
    escapeCsvCell(member.address),
    escapeCsvCell(member.gender),
    escapeCsvCell(member.age_group),
    escapeCsvCell(member.department),
    escapeCsvCell(member.confession_or_baptism_note),
    escapeCsvCell(member.notes),
    escapeCsvCell(new Date(member.created_at).toLocaleDateString('en-CA')),
  ]);

  const csvBody = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  // Prefix UTF-8 BOM so Microsoft Excel renders Amharic Ethiopic characters cleanly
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
