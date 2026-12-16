export type GenderOption = 'ወንድ' | 'ሴት';

export const GENDER_OPTIONS: { value: GenderOption; label: string; english: string }[] = [
  { value: 'ወንድ', label: 'ወንድ', english: 'Male' },
  { value: 'ሴት', label: 'ሴት', english: 'Female' },
];

export const AGE_GROUP_OPTIONS: { value: string; label: string; english: string }[] = [
  { value: 'ህጻናት (0-12)', label: 'ህጻናት (0-12)', english: 'Children (0-12)' },
  { value: 'ወጣቶች (13-29)', label: 'ወጣቶች (13-29)', english: 'Youth (13-29)' },
  { value: 'ጎልማሶች (30-59)', label: 'ጎልማሶች (30-59)', english: 'Adults (30-59)' },
  { value: 'አዛውንት (60+)', label: 'አዛውንት (60+)', english: 'Seniors (60+)' },
];

export const EDUCATION_LEVEL_OPTIONS: { value: string; label: string; english: string }[] = [
  { value: 'መሰረታዊ / ያልተማረ', label: 'መሰረታዊ / ያልተማረ', english: 'Basic / Informal' },
  { value: 'አንደኛ ደረጃ (1-8)', label: 'አንደኛ ደረጃ (1-8)', english: 'Primary (1-8)' },
  { value: 'ሁለተኛ ደረጃ (9-12)', label: 'ሁለተኛ ደረጃ (9-12)', english: 'Secondary (9-12)' },
  { value: 'ቴክኒክና ሙያ / ዲፕሎማ', label: 'ቴክኒክና ሙያ / ዲፕሎማ', english: 'TVET / Diploma' },
  { value: 'የመጀመሪያ ዲግሪ (BA/BSc)', label: 'የመጀመሪያ ዲግሪ (BA/BSc)', english: "Bachelor's Degree" },
  { value: 'ማስተርስ / ዶክትሬት (MA/PhD)', label: 'ማስተርስ / ዶክትሬት (MA/PhD)', english: "Master's / PhD" },
  { value: 'ተማሪ / ህጻን', label: 'ተማሪ / ህጻን', english: 'Student / Child' },
  { value: 'ሌላ', label: 'ሌላ', english: 'Other' },
];

export interface MinistryDepartmentMeta {
  value: string;
  label: string;
  english: string;
  description: string;
  portalEmail: string;
}

export const MINISTRY_DEPARTMENTS: MinistryDepartmentMeta[] = [
  {
    value: 'የሰንበት ትምህርት ቤት',
    label: 'የሰንበት ትምህርት ቤት',
    english: 'Sunday School',
    description: 'የእሁድ መጽሐፍ ቅዱስ ትምህርት እና የክፍል ደረጃ ትምህርቶች',
    portalEmail: 'sunday-school@rehobot.church',
  },
  {
    value: 'መዘምራን',
    label: 'መዘምራን እና አምልኮ',
    english: 'Choir & Worship',
    description: 'የዝማሬ ልምምድ፣ የአምልኮ መሪነት እና መንፈሳዊ ዝግጅቶች',
    portalEmail: 'choir@rehobot.church',
  },
  {
    value: 'ወጣቶች',
    label: 'የወጣቶች አገልግሎት',
    english: 'Youth Ministry',
    description: 'የወጣቶች ህብረት፣ ስልጠና እና የስብከት ፕሮግራሞች',
    portalEmail: 'youth@rehobot.church',
  },
  {
    value: 'የጸሎት እና አገልግሎት ክፍል',
    label: 'የጸሎት እና ምልጃ ክፍል',
    english: 'Prayer & Intercession',
    description: 'የማለዳ፣ የጾም እና የቤተክርስትያን የምልጃ ጸሎት',
    portalEmail: 'prayer@rehobot.church',
  },
  {
    value: 'የስብከተ ወንጌል ክፍል',
    label: 'የስብከተ ወንጌል እና ተልዕኮ ክፍል',
    english: 'Evangelism & Missions',
    description: 'የወንጌል ስርጭት፣ አዲስ አማኞች ክትትል እና ተልዕኮ',
    portalEmail: 'evangelism@rehobot.church',
  },
  {
    value: 'የህጻናት አገልግሎት ክፍል',
    label: 'የህጻናት አገልግሎት ክፍል',
    english: "Children's Ministry",
    description: 'የህጻናት የመጽሐፍ ቅዱስ ትምህርት እና ክብካቤ',
    portalEmail: 'children@rehobot.church',
  },
  {
    value: 'የሴቶች አገልግሎት ክፍል',
    label: 'የሴቶች / የእናቶች አገልግሎት',
    english: "Women's Ministry",
    description: 'የእህቶችና እናቶች ህብረት፣ ጸሎት እና መረዳዳት',
    portalEmail: 'women@rehobot.church',
  },
  {
    value: 'የቤተሰብ እና ምክር ክፍል',
    label: 'የቤተሰብ እና ትዳር ምክር ክፍል',
    english: 'Family & Counseling',
    description: 'የጋብቻ ዝግጅት፣ የቤተሰብ ምክር እና እርቅ አገልግሎት',
    portalEmail: 'family@rehobot.church',
  },
  {
    value: 'ልማት እና በጎ አድራጎት',
    label: 'ልማት፣ ዲያቆናት እና በጎ አድራጎት',
    english: 'Charity & Deacons',
    description: 'የችግረኞች ድጋፍ፣ ጉብኝት እና የቤተክርስትያን ልማት',
    portalEmail: 'charity@rehobot.church',
  },
  {
    value: 'መስተንግዶ እና ሥነ-ሥርዓት ክፍል',
    label: 'መስተንግዶ እና ሥነ-ሥርዓት ክፍል',
    english: 'Ushering & Hospitality',
    description: 'የእንግዳ አቀባበል፣ የመድረክ እና የጉባኤ ሥነ-ሥርዓት',
    portalEmail: 'ushering@rehobot.church',
  },
  {
    value: 'ሚዲያ እና ቴክኒክ ክፍል',
    label: 'ሚዲያ፣ ድምጽ እና ቴክኒክ ክፍል',
    english: 'Media & Technical',
    description: 'የድምጽ መሣሪያዎች፣ ቀረጻ እና የዲጂታል ሚዲያ ስርጭት',
    portalEmail: 'media@rehobot.church',
  },
  {
    value: 'ሌላ / ምዕመን',
    label: 'ሌላ / አጠቃላይ አገልግሎት',
    english: 'General Congregation',
    description: 'ሌሎች ጊዜያዊ እና አጠቃላይ የቤተክርስትያን ስራዎች',
    portalEmail: 'general@rehobot.church',
  },
];

// =============================================================================
// የፖርታል መግቢያ እና ሚናዎች (Portal Accounts & RBAC)
// =============================================================================
export type PortalRole = 'senior_pastor' | 'department_leader';

export interface PortalAccount {
  id: string;
  user_id: string | null;
  email: string;
  full_name: string;
  role: PortalRole;
  department: string | null;
  is_active: boolean;
  created_at: string;
}

export interface PortalAccountInput {
  email: string;
  full_name: string;
  role: PortalRole;
  department: string | null;
  is_active: boolean;
}

export interface ChurchMember {
  id: string;
  full_name: string;
  phone: string;
  address: string;
  gender: GenderOption;
  age_group: string;
  education_level: string;
  department: string;
  salvation_date: string;
  water_baptism_date: string;
  notes: string;
  created_at: string;
  updated_at?: string;
  created_by?: string | null;
}

export interface ChurchMemberInput {
  full_name: string;
  phone: string;
  address: string;
  gender: GenderOption;
  age_group: string;
  education_level: string;
  department: string;
  salvation_date: string;
  water_baptism_date: string;
  notes: string;
}

// =============================================================================
// የአገልግሎት ክፍል አባላት እና ተጠሪዎች (Department Roster & Leaders)
// =============================================================================
export const DEPARTMENT_ROLE_OPTIONS: { value: string; isLeader: boolean; english: string }[] = [
  { value: 'ዋና ተጠሪ', isLeader: true, english: 'Department Head' },
  { value: 'ምክትል ተጠሪ', isLeader: true, english: 'Deputy Coordinator' },
  { value: 'ጸሐፊ / አስተባባሪ', isLeader: true, english: 'Secretary / Coordinator' },
  { value: 'የክፍሉ አባል', isLeader: false, english: 'Department Member' },
];

export interface DepartmentRosterEntry {
  id: string;
  full_name: string;
  phone: string;
  department: string;
  role_title: string;
  is_leader: boolean;
  joined_date: string | null;
  notes: string;
  created_at: string;
}

export interface DepartmentRosterInput {
  full_name: string;
  phone: string;
  department: string;
  role_title: string;
  is_leader: boolean;
  joined_date: string;
  notes: string;
}

// =============================================================================
// የአገልግሎት ክፍል ሪፖርት መቀበያ (Department Reports)
// =============================================================================
export const REPORT_FREQUENCY_OPTIONS = [
  'ሳምንታዊ (Weekly)',
  'ወርሃዊ (Monthly)',
  'ሩብ ዓመት (Quarterly)',
  'ዓመታዊ (Annual)',
] as const;

export const REPORT_STATUS_OPTIONS = [
  'ቀርቧል',
  'ታይቷል',
  'እርምጃ ተወስዷል',
] as const;

export interface DepartmentReport {
  id: string;
  department: string;
  report_frequency: string;
  report_period: string;
  report_date: string;
  submitted_by: string;
  submitter_phone: string;
  participants_count: number;
  programs_held_count: number;
  new_souls_or_members_count: number;
  performance_score: number;
  planned_activities: string;
  activities_summary: string;
  pending_activities: string;
  budget_and_resources_note: string;
  challenges_and_requests: string;
  next_period_plan: string;
  leadership_feedback: string;
  status: string;
  created_at: string;
}

export interface DepartmentReportInput {
  department: string;
  report_frequency: string;
  report_period: string;
  report_date: string;
  submitted_by: string;
  submitter_phone: string;
  participants_count: number;
  programs_held_count: number;
  new_souls_or_members_count: number;
  performance_score: number;
  planned_activities: string;
  activities_summary: string;
  pending_activities: string;
  budget_and_resources_note: string;
  challenges_and_requests: string;
  next_period_plan: string;
  leadership_feedback: string;
  status: string;
}

// =============================================================================
// የሙሉ ጊዜ፣ እራስ አገዝ እና ለሙሉ ጊዜ ያመለከቱ አገልጋዮች (Ministers & Applicants)
// =============================================================================
export type MinisterCategory =
  | 'የሙሉ ጊዜ አገልጋይ'
  | 'እራስ አገዝ አገልጋይ'
  | 'ለሙሉ ጊዜ አገልግሎት አመልካች';

export const MINISTER_CATEGORIES: { value: MinisterCategory; label: string; english: string }[] = [
  { value: 'የሙሉ ጊዜ አገልጋይ', label: 'የሙሉ ጊዜ አገልጋይ', english: 'Full-Time Minister' },
  { value: 'እራስ አገዝ አገልጋይ', label: 'እራስ አገዝ አገልጋይ', english: 'Self-Supporting Minister' },
  { value: 'ለሙሉ ጊዜ አገልግሎት አመልካች', label: 'ለሙሉ ጊዜ አገልግሎት አመልካች', english: 'Full-Time Applicant' },
];

export const MINISTRY_SECTORS: { value: string; english: string }[] = [
  { value: 'መጋቢነት (Pastoral)', english: 'Pastoral' },
  { value: 'ወንጌል ስርጭት (Evangelism)', english: 'Evangelism' },
  { value: 'ትምህርት እና ደቀመዝሙርነት (Teaching)', english: 'Teaching & Discipleship' },
  { value: 'ዝማሬ እና አምልኮ (Worship)', english: 'Worship' },
  { value: 'ወጣቶች እና ህጻናት (Youth & Children)', english: 'Youth & Children' },
  { value: 'ጸሎት እና ምክር (Prayer & Counseling)', english: 'Prayer & Counseling' },
  { value: 'አስተዳደር እና ልማት (Administration)', english: 'Administration' },
];

export const MINISTER_STATUS_OPTIONS = [
  'ንቁ አገልጋይ',
  'በሂደት ላይ (Pending)',
  'በጥናት / በሙከራ ላይ',
  'ተቀባይነት አግኝቷል',
] as const;

export interface MinisterRecord {
  id: string;
  full_name: string;
  phone: string;
  address: string;
  gender: GenderOption;
  minister_category: MinisterCategory;
  ministry_sector: string;
  occupation_or_support: string;
  application_status: string;
  start_or_application_date: string | null;
  training_or_spiritual_note: string;
  notes: string;
  created_at: string;
}

export interface MinisterInput {
  full_name: string;
  phone: string;
  address: string;
  gender: GenderOption;
  minister_category: MinisterCategory;
  ministry_sector: string;
  occupation_or_support: string;
  application_status: string;
  start_or_application_date: string;
  training_or_spiritual_note: string;
  notes: string;
}

// =============================================================================
// የደህንነት እና የደቀመዝሙርነት ተማሪዎች መከታተያ (Salvation & Discipleship Classes)
// =============================================================================
export type DiscipleshipProgramType = 'የደህንነት ትምህርት' | 'የደቀመዝሙርነት ትምህርት';

export const DISCIPLESHIP_PROGRAM_TYPES: {
  value: DiscipleshipProgramType;
  label: string;
  english: string;
  description: string;
}[] = [
  {
    value: 'የደህንነት ትምህርት',
    label: 'የደህንነት ትምህርት (Salvation Class)',
    english: 'Salvation Class',
    description: 'ጌታን አዲስ ለተቀበሉ እና ለውሃ ጥምቀት ለሚዘጋጁ ተማሪዎች በየመምህራን ቡድን የሚሰጥ',
  },
  {
    value: 'የደቀመዝሙርነት ትምህርት',
    label: 'የደቀመዝሙርነት ትምህርት (Discipleship Class)',
    english: 'Discipleship Class',
    description: 'የክርስትና መሰረታዊ እና ጥልቅ እድገት ትምህርት ለሚማሩ ተማሪዎች በየመምህራን ቡድን የሚሰጥ',
  },
];

export const CLASS_GROUP_STATUS_OPTIONS = [
  'በመማር ላይ',
  'ለጥምቀት / ለምርቃት ዝግጁ',
  'ተጠናቋል',
] as const;

export const STUDENT_STATUS_OPTIONS = [
  'በመማር ላይ',
  'አጠናቋል',
  'አቋርጧል / በእረፍት ላይ',
] as const;

export interface DiscipleshipGroup {
  id: string;
  program_type: DiscipleshipProgramType;
  group_name: string;
  teacher_name: string;
  teacher_phone: string;
  department: string;
  schedule: string;
  start_date: string | null;
  manual_student_count: number;
  status: string;
  notes: string;
  created_at: string;
}

export interface DiscipleshipGroupInput {
  program_type: DiscipleshipProgramType;
  group_name: string;
  teacher_name: string;
  teacher_phone: string;
  department: string;
  schedule: string;
  start_date: string;
  manual_student_count: number;
  status: string;
  notes: string;
}

export interface DiscipleshipStudent {
  id: string;
  group_id: string;
  full_name: string;
  phone: string;
  gender: GenderOption;
  enrolled_date: string | null;
  lesson_progress: string;
  status: string;
  notes: string;
  created_at: string;
}

export interface DiscipleshipStudentInput {
  group_id: string;
  full_name: string;
  phone: string;
  gender: GenderOption;
  enrolled_date: string;
  lesson_progress: string;
  status: string;
  notes: string;
}
