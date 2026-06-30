import { useState } from 'react';
import { ReviewHistoryItem } from '../types/reviewer';

type Props = {
  items: ReviewHistoryItem[];
};

export default function ReviewHistoryTable({ items }: Props) {
  const [activeTab, setActiveTab] = useState<'approved' | 'rejected'>('approved');

  const approvedItems = items.filter(
    (item) => item.reviewerRecommendation?.toLowerCase() === 'approve'
  );
  const rejectedItems = items.filter(
    (item) => item.reviewerRecommendation?.toLowerCase() === 'reject'
  );

  const activeItems = activeTab === 'approved' ? approvedItems : rejectedItems;

  return (
    <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
            History
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-950">
            Review History
          </h2>
        </div>

        {/* Tab Controls */}
        <div className="flex rounded-xl bg-slate-100 p-1">
          <button
            onClick={() => setActiveTab('approved')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'approved'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            Approved Requests
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-700">
              {approvedItems.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('rejected')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'rejected'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            Rejected Requests
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-700">
              {rejectedItems.length}
            </span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        {activeItems.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            No {activeTab} requests found in your history.
          </div>
        ) : (
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="pb-3 pt-2">Request</th>
                <th className="pb-3 pt-2">Review Date</th>
                <th className="pb-3 pt-2">Reviewer Comment</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {activeItems.map((item) => (
                <tr key={`${item.requestType}-${item.id}`} className="hover:bg-slate-50/50">
                  <td className="py-4">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {item.studentName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.email} · {item.department}
                      </p>
                      <span className={`inline-block mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        item.requestType === 'ProfileUpdate'
                          ? 'bg-blue-50 text-blue-700 border border-blue-100'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                      }`}>
                        {item.requestType === 'ProfileUpdate' ? 'Profile Update' : 'Aadhaar Verification'}
                      </span>
                    </div>
                  </td>

                  <td className="py-4 text-sm text-slate-700">
                    {item.departmentReviewedAt
                      ? new Date(item.departmentReviewedAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })
                      : item.uploadedAt
                        ? new Date(item.uploadedAt).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })
                        : '—'}
                  </td>

                  <td className="py-4 text-sm text-slate-700 max-w-xs truncate">
                    {item.reviewerRemark ? (
                      <p className="italic text-slate-600 bg-slate-50 rounded-lg px-3 py-1.5 border border-slate-100/50 inline-block">
                        "{item.reviewerRemark}"
                      </p>
                    ) : (
                      <span className="text-slate-400">No comment provided</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}