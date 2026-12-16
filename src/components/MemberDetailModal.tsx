import { Pencil, Phone, Trash2, X } from 'lucide-react';
import type { ChurchMember } from '../types/member';

interface MemberDetailModalProps {
  member: ChurchMember | null;
  onClose: () => void;
  onEdit: (member: ChurchMember) => void;
  onRequestDelete: (member: ChurchMember) => void;
}

export function MemberDetailModal({
  member,
  onClose,
  onEdit,
  onRequestDelete,
}: MemberDetailModalProps) {
  if (!member) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-detail-title"
    >
      <div className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white sm:max-w-lg sm:rounded-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="member-detail-title" className="text-lg font-semibold text-slate-900">
              {member.full_name}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {member.education_level || 'የትምህርት ደረጃ አልተገለጸም'} <span aria-hidden="true">·</span> {member.gender}{' '}
              <span aria-hidden="true">·</span> {member.age_group}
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

        <div className="space-y-4 overflow-y-auto px-6 py-5 text-sm">
          <dl className="divide-y divide-slate-100 border-b border-slate-100">
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-slate-500">ስልክ ቁጥር (Phone)</dt>
              <dd className="font-mono-tabular font-medium text-slate-900">
                <a
                  href={`tel:${member.phone}`}
                  className="inline-flex items-center gap-1.5 text-rose-900 hover:underline"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{member.phone}</span>
                </a>
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-slate-500">አድራሻ (Address)</dt>
              <dd className="text-right font-medium text-slate-900">
                {member.address || 'አልተገለጸም'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-slate-500">የትምህርት ደረጃ (Education Level)</dt>
              <dd className="font-medium text-slate-900">
                {member.education_level || 'አልተገለጸም'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-slate-500">ጾታ / የእድሜ ክልል</dt>
              <dd className="font-medium text-slate-900">
                {member.gender} · {member.age_group}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <h3 className="mb-1 text-xs font-semibold text-slate-500">
                ጌታን ያገኙበት ቀን
              </h3>
              <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">
                {member.salvation_date || 'አልተመዘገበም።'}
              </p>
            </div>

            <div>
              <h3 className="mb-1 text-xs font-semibold text-slate-500">
                የውሃ ጥምቀት የወሰዱበት ቀን
              </h3>
              <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">
                {member.water_baptism_date || 'አልተመዘገበም።'}
              </p>
            </div>
          </div>

          <div>
            <h3 className="mb-1 text-xs font-semibold text-slate-500">
              ተጨማሪ ማስታወሻ (Notes)
            </h3>
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed whitespace-pre-wrap text-slate-800">
              {member.notes || 'ተጨማሪ ማስታወሻ የለም።'}
            </p>
          </div>

          <p className="font-mono-tabular text-xs text-slate-400">
            የተመዘገበበት ቀን: {new Date(member.created_at).toLocaleDateString('en-CA')}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestDelete(member);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>ሰርዝ</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              ዝጋ
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(member);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-rose-900 px-4 py-2 text-sm font-medium text-white hover:bg-rose-950"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>አስተካክል</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
