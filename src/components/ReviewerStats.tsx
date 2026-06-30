import type { ReviewerStats } from '../types/reviewer';

type Props = {
  stats: ReviewerStats | null;
  loading: boolean;
  onPendingClick?: () => void;
};

const cards = [
  {
    key: 'assignedToMe',
    label: 'Assigned To Me',
    clickable: false,
    color: 'border-l-sky-500',
  },
  {
    key: 'pendingMyReview',
    label: 'Pending Reviews',
    clickable: true,
    color: 'border-l-amber-500',
  },
  {
    key: 'approved',
    label: 'Approved',
    clickable: false,
    color: 'border-l-emerald-500',
  },
  {
    key: 'rejected',
    label: 'Rejected',
    clickable: false,
    color: 'border-l-rose-500',
  }
] as const;

export default function ReviewerStats({
  stats,
  loading,
  onPendingClick
}: Props) {
  return (
    <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
            Overview
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-950">
            Department Reviewer Dashboard
          </h2>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const isClickable = card.clickable && onPendingClick;
          const displayVal = loading || !stats ? '—' : stats[card.key];
          
          return (
            <div
              key={card.key}
              onClick={isClickable ? onPendingClick : undefined}
              className={`rounded-[1.5rem] border border-slate-200 border-l-4 ${card.color} bg-white p-5 shadow-sm transition-all duration-300 ${
                isClickable
                  ? 'cursor-pointer hover:shadow-lg hover:-translate-y-1 hover:border-amber-400 bg-amber-50/10'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {card.label}
                </p>
                {isClickable && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-100 text-xs text-amber-700">
                    🔍
                  </span>
                )}
              </div>

              <p className="mt-4 text-4xl font-extrabold text-slate-900">
                {displayVal}
              </p>
              
              {isClickable && (
                <p className="mt-2 text-[10px] font-medium text-amber-600 uppercase tracking-wider">
                  Click to view pending
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}