import { PendingStats } from '../types/admin';

export const CARDS = [
  { key: 'totalPendingRequests', label: 'Total Pending Requests' },
  { key: 'pendingAadhaarRequests', label: 'Pending Aadhaar Requests' },
  { key: 'pendingProfileUpdates', label: 'Pending Profile Updates' },
  { key: 'assignedToReviewers', label: 'Assigned To Reviewers' },
  { key: 'waitingForFinalApproval', label: 'Waiting For Final Approval' },
] as const;

type PendingApprovalsDashboardProps = {
  stats: PendingStats | null;
  loading?: boolean;
  activeFilter: string | null;
  onFilterChange: (filter: string | null) => void;
};

export default function PendingApprovalsDashboard({
  stats,
  loading,
  activeFilter,
  onFilterChange,
}: PendingApprovalsDashboardProps) {
  return (
    <section className="mt-8 rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">Approvals</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-950">Pending Approvals Dashboard</h3>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {CARDS.map((card) => {
          const isActive = activeFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => onFilterChange(isActive ? null : card.key)}
              className={`group relative text-left rounded-[1.5rem] border p-5 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 ${isActive
                  ? 'border-sky-500 bg-sky-50/50 shadow-md ring-2 ring-sky-500/10'
                  : 'border-slate-200 bg-white shadow-sm hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md'
                }`}
            >
              <p
                className={`text-xs font-semibold uppercase tracking-wide transition-colors ${isActive ? 'text-sky-700' : 'text-slate-600 group-hover:text-slate-950'
                  }`}
              >
                {card.label}
              </p>
              <p
                className={`mt-3 text-3xl font-bold transition-colors ${isActive ? 'text-sky-950' : 'text-slate-950'
                  }`}
              >
                {loading || !stats ? '—' : stats[card.key]}
              </p>
              {isActive && (
                <span className="absolute top-3 right-3 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
