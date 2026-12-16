import { X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  AGE_GROUP_OPTIONS,
  type ChurchMember,
  type ChurchMemberInput,
  EDUCATION_LEVEL_OPTIONS,
  GENDER_OPTIONS,
} from '../types/member';

interface MemberFormModalProps {
  isOpen: boolean;
  initialMember: ChurchMember | null;
  onClose: () => void;
  onSave: (input: ChurchMemberInput, existingId?: string) => Promise<void>;
  lockedDepartment?: string | null;
}

const DEFAULT_FORM: ChurchMemberInput = {
  full_name: '',
  phone: '',
  address: '',
  gender: 'ወንድ',
  age_group: AGE_GROUP_OPTIONS[2].value,
  education_level: '',
  department: 'ሌላ / ምዕመን',
  salvation_date: '',
  water_baptism_date: '',
  notes: '',
};

export function MemberFormModal({
  isOpen,
  initialMember,
  onClose,
  onSave,
  lockedDepartment,
}: MemberFormModalProps) {
  const [form, setForm] = useState<ChurchMemberInput>(DEFAULT_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialMember) {
      setForm({
        full_name: initialMember.full_name,
        phone: initialMember.phone,
        address: initialMember.address ?? '',
        gender: initialMember.gender,
        age_group: initialMember.age_group,
        education_level: initialMember.education_level ?? '',
        department: lockedDepartment ?? initialMember.department ?? DEFAULT_FORM.department,
        salvation_date: initialMember.salvation_date ?? '',
        water_baptism_date: initialMember.water_baptism_date ?? '',
        notes: initialMember.notes ?? '',
      });
    } else {
      setForm({
        ...DEFAULT_FORM,
        department: lockedDepartment ?? DEFAULT_FORM.department,
      });
    }
  }, [isOpen, initialMember, lockedDepartment]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.full_name.trim()) {
      setError('እባክዎ የምዕመኑን ሙሉ ስም ያስገቡ።');
      return;
    }
    if (!form.phone.trim()) {
      setError('እባክዎ የስልክ ቁጥር ያስገቡ።');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          ...form,
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          salvation_date: form.salvation_date.trim(),
          water_baptism_date: form.water_baptism_date.trim(),
          notes: form.notes.trim(),
        },
        initialMember?.id
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'መረጃውን ማስቀመጥ አልተቻለም። እባክዎ እንደገና ይሞክሩ።'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-form-title"
    >
      <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white sm:max-w-2xl sm:rounded-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2 id="member-form-title" className="text-lg font-semibold text-slate-900">
              {initialMember
                ? 'የምዕመን መረጃ ማስተካከያ (Edit Member)'
                : 'አዲስ ምዕመን መመዝገቢያ (Add Member)'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              የሚያስፈልጉትን መረጃዎች በጥንቃቄ ይሙሉ።
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="ዝጋ / Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="member-full-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  ሙሉ ስም (Full Name) <span className="text-rose-800">*</span>
                </label>
                <input
                  id="member-full-name"
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="ለምሳሌ፦ አበበ ከበደ"
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="member-phone"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  ስልክ ቁጥር (Phone) <span className="text-rose-800">*</span>
                </label>
                <input
                  id="member-phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="0911 00 00 00"
                  className="font-mono-tabular min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="member-address"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                አድራሻ (Address)
              </label>
              <input
                id="member-address"
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="ለምሳሌ፦ ቦሌ ክፍለ ከተማ / ወረዳ 03"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <span className="mb-1.5 block text-sm font-medium text-slate-700">
                  ጾታ (Gender)
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                  {GENDER_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm({ ...form, gender: opt.value })}
                      className={`min-h-[36px] rounded-md px-2 py-1.5 text-sm font-medium transition-colors ${
                        form.gender === opt.value
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="member-age-group"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  የእድሜ ክልል (Age Group)
                </label>
                <select
                  id="member-age-group"
                  value={form.age_group}
                  onChange={(e) => setForm({ ...form, age_group: e.target.value })}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                >
                  {AGE_GROUP_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="member-education-level"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  የትምህርት ደረጃ (Education Level)
                </label>
                <select
                  id="member-education-level"
                  value={form.education_level}
                  onChange={(e) => setForm({ ...form, education_level: e.target.value })}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                >
                  <option value="">ይምረጡ / አልተገለጸም</option>
                  {EDUCATION_LEVEL_OPTIONS.map((edu) => (
                    <option key={edu.value} value={edu.value}>
                      {edu.label}
                    </option>
                  ))}
                  {form.education_level &&
                    !EDUCATION_LEVEL_OPTIONS.some((e) => e.value === form.education_level) && (
                      <option value={form.education_level}>{form.education_level}</option>
                    )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="member-salvation-date"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  ጌታን ያገኙበት ቀን (Salvation Date)
                </label>
                <input
                  id="member-salvation-date"
                  type="text"
                  value={form.salvation_date}
                  onChange={(e) => setForm({ ...form, salvation_date: e.target.value })}
                  placeholder="ለምሳሌ፦ መስከረም 2012 ዓ.ም. / 2019-09-20"
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="member-water-baptism-date"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  የውሃ ጥምቀት የወሰዱበት ቀን (Water Baptism Date)
                </label>
                <input
                  id="member-water-baptism-date"
                  type="text"
                  value={form.water_baptism_date}
                  onChange={(e) =>
                    setForm({ ...form, water_baptism_date: e.target.value })
                  }
                  placeholder="ለምሳሌ፦ ጥር 2013 ዓ.ም. / 2021-01-19"
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="member-notes"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                ተጨማሪ ማስታወሻ (Notes)
              </label>
              <textarea
                id="member-notes"
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="የቤተሰብ ሁኔታ፣ የሙያ ዘርፍ ወይም ሌላ ልዩ ማስታወሻ..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-900 focus:ring-2 focus:ring-rose-900/15 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              ሰርዝ (Cancel)
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] rounded-lg bg-rose-900 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-950 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'በማስቀመጥ ላይ...'
                : initialMember
                  ? 'ለውጦችን አስቀምጥ (Save)'
                  : 'ምዕመኑን መዝግብ (Register)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
