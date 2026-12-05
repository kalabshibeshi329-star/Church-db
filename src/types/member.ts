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

export const MINISTRY_DEPARTMENTS: { value: string; label: string; english: string }[] = [
  { value: 'የሰንበት ትምህርት ቤት', label: 'የሰንበት ትምህርት ቤት', english: 'Sunday School' },
  { value: 'መዘምራን', label: 'መዘምራን', english: 'Choir' },
  { value: 'ወጣቶች', label: 'ወጣቶች', english: 'Youth Ministry' },
  { value: 'የጸሎት እና አገልግሎት ክፍል', label: 'የጸሎት እና አገልግሎት ክፍል', english: 'Prayer & Service' },
  { value: 'የስብከተ ወንጌል ክፍል', label: 'የስብከተ ወንጌል ክፍል', english: 'Evangelism' },
  { value: 'ልማት እና በጎ አድራጎት', label: 'ልማት እና በጎ አድራጎት', english: 'Charity & Development' },
  { value: 'ሌላ / ምዕመን', label: 'ሌላ / ምዕመን', english: 'General Congregation' },
];

export interface ChurchMember {
  id: string;
  full_name: string;
  phone: string;
  address: string;
  gender: GenderOption;
  age_group: string;
  department: string;
  confession_or_baptism_note: string;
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
  confession_or_baptism_note: string;
  notes: string;
}
