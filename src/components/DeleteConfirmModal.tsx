import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import type { ChurchMember } from '../types/member';

interface DeleteConfirmModalProps {
  member: ChurchMember | null;
  onCancel: () => void;
  onConfirm: (member: ChurchMember) => Promise<void>;
}

export function DeleteConfirmModal({
  member,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  const [deleting, setDeleting] = useState(false);

  if (!member) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm(member);
      onCancel();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="delete-confirm-title" className="text-base font-semibold text-slate-900">
              የምዕመን መረጃ መሰረዝ (Confirm Delete)
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              የ<strong>{member.full_name}</strong>ን መረጃ ከዳታቤዝ ላይ ለመሰረዝ እርግጠኛ ነዎት? ይህ እርምጃ
              ወደ ኋላ አይመለስም።
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ተመለስ (Cancel)
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="min-h-[40px] rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
          >
            {deleting ? 'በመሰረዝ ላይ...' : 'አዎ፣ ሰርዝ (Delete)'}
          </button>
        </div>
      </div>
    </div>
  );
}
