type StatusBadgeProps = {
  status: string;
  showIcon?: boolean;
};

const statusConfig: Record<string, { className: string; icon: string }> = {
  'No Aadhaar Uploaded': { className: 'bg-slate-100 text-slate-600 ring-slate-200', icon: '' },
  'No Request': { className: 'bg-slate-100 text-slate-600 ring-slate-200', icon: '' },
  'Pending Assignment': { className: 'bg-amber-50 text-amber-700 ring-amber-200', icon: '⚠️' },
  'Pending Verification': { className: 'bg-amber-50 text-amber-700 ring-amber-200', icon: '⚠️' },
  Pending: { className: 'bg-amber-50 text-amber-700 ring-amber-200', icon: '⚠️' },
  'Assigned To Reviewer': { className: 'bg-blue-50 text-blue-700 ring-blue-200', icon: '📌' },
  'Under Review': { className: 'bg-purple-50 text-purple-700 ring-purple-200', icon: '🔍' },
  'Recommended For Approval': { className: 'bg-emerald-50 text-emerald-700 ring-emerald-200', icon: '✅' },
  'Recommended For Rejection': { className: 'bg-rose-50 text-rose-700 ring-rose-200', icon: '❌' },
  Approved: { className: 'bg-emerald-50 text-emerald-700 ring-emerald-200', icon: '✅' },
  Rejected: { className: 'bg-rose-50 text-rose-700 ring-rose-200', icon: '❌' },
};

export default function StatusBadge({ status, showIcon = true }: StatusBadgeProps) {
  const config = statusConfig[status] ?? {
    className: 'bg-slate-100 text-slate-600 ring-slate-200',
    icon: '',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${config.className}`}
    >
      {showIcon && config.icon ? <span>{config.icon}</span> : null}
      {status}
    </span>
  );
}

export function StatusCard({
  title,
  status,
  reviewerName,
  reviewerRemark,
  recommendation,
}: {
  title: string;
  status: string;
  reviewerName?: string;
  reviewerRemark?: string;
  recommendation?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-sm font-bold uppercase tracking-wide text-slate-800">{title}</h4>
        <StatusBadge status={status} />
      </div>
      {reviewerName ? (
        <p className="mt-3 text-sm text-slate-600">
          <span className="font-semibold text-slate-800">Assigned Reviewer:</span> {reviewerName}
        </p>
      ) : null}
      {reviewerRemark ? (
        <p className="mt-2 text-sm text-slate-600">
          <span className="font-semibold text-slate-800">Reviewer Remark:</span> {reviewerRemark}
        </p>
      ) : null}
      {recommendation ? (
        <p className="mt-2 text-sm text-slate-600">
          <span className="font-semibold text-slate-800">Recommendation:</span> {recommendation}
        </p>
      ) : null}
    </div>
  );
}
