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

export const MINISTRY_DEPARTMENTS: { value: string; label: string; english: string; description: string }[] = [
  {
    value: 'የሰንበት ትምህርት ቤት',
    label: 'የሰንበት ትምህርት ቤት',
    english: 'Sunday School',
    description: 'የእሁድ መጽሐፍ ቅዱስ ትምህርት እና የክፍል ደረጃ ትምህርቶች',
  },
  {
    value: 'መዘምራን',
    label: 'መዘምራን እና አምልኮ',
    english: 'Choir & Worship',
    description: 'የዝማሬ ልምምድ፣ የአምልኮ መሪነት እና መንፈሳዊ ዝግጅቶች',
  },
  {
    value: 'ወጣቶች',
    label: 'የወጣቶች አገልግሎት',
    english: 'Youth Ministry',
    description: 'የወጣቶች ህብረት፣ ስልጠና እና የስብከት ፕሮግራሞች',
  },
  {
    value: 'የጸሎት እና አገልግሎት ክፍል',
    label: 'የጸሎት እና ምልጃ ክፍል',
    english: 'Prayer & Intercession',
    description: 'የማለዳ፣ የጾም እና የቤተክርስትያን የምልጃ ጸሎት',
  },
  {
    value: 'የስብከተ ወንጌል ክፍል',
    label: 'የስብከተ ወንጌል እና ተልዕኮ ክፍል',
    english: 'Evangelism & Missions',
    description: 'የወንጌል ስርጭት፣ አዲስ አማኞች ክትትል እና ተልዕኮ',
  },
  {
    value: 'የህጻናት አገልግሎት ክፍል',
    label: 'የህጻናት አገልግሎት ክፍል',
    english: "Children's Ministry",
    description: 'የህጻናት የመጽሐፍ ቅዱስ ትምህርት እና ክብካቤ',
  },
  {
    value: 'የሴቶች አገልግሎት ክፍል',
    label: 'የሴቶች / የእናቶች አገልግሎት',
    english: "Women's Ministry",
    description: 'የእህቶችና እናቶች ህብረት፣ ጸሎት እና መረዳዳት',
  },
  {
    value: 'የቤተሰብ እና ምክር ክፍል',
    label: 'የቤተሰብ እና ትዳር ምክር ክፍል',
    english: 'Family & Counseling',
    description: 'የጋብቻ ዝግጅት፣ የቤተሰብ ምክር እና እርቅ አገልግሎት',
  },
  {
    value: 'ልማት እና በጎ አድራጎት',
    label: 'ልማት፣ ዲያቆናት እና በጎ አድራጎት',
    english: 'Charity & Deacons',
    description: 'የችግረኞች ድጋፍ፣ ጉብኝት እና የቤተክርስትያን ልማት',
  },
  {
    value: 'መስተንግዶ እና ሥነ-ሥርዓት ክፍል',
    label: 'መስተንግዶ እና ሥነ-ሥርዓት ክፍል',
    english: 'Ushering & Hospitality',
    description: 'የእንግዳ አቀባበል፣ የመድረክ እና የጉባኤ ሥነ-ሥርዓት',
  },
  {
    value: 'ሚዲያ እና ቴክኒክ ክፍል',
    label: 'ሚዲያ፣ ድምጽ እና ቴክኒክ ክፍል',
    english: 'Media & Technical',
    description: 'የድምጽ መሣሪያዎች፣ ቀረጻ እና የዲጂታል ሚዲያ ስርጭት',
  },
  {
    value: 'ሌላ / ምዕመን',
    label: 'ሌላ / አጠቃላይ አገልግሎት',
    english: 'General Congregation',
    description: 'ሌሎች ጊዜያዊ እና አጠቃላይ የቤተክርስትያን ስራዎች',
  },
];

export interface ChurchMember {
  id: string;
  full_name: string;
  phone: string;
  address: string;
  gender: GenderOption;
  age_group: string;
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
