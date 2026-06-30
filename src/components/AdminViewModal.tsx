import { useEffect, useState } from 'react';
import { adminApi } from '../api/adminApi';
import { API_ORIGIN } from '../types/admin';
import { AdminDetail, DepartmentUser } from '../types/admin';
import StatusBadge, { StatusCard } from './StatusBadge';

type AdminViewModalProps = {
  role: 'student' | 'teacher';
  detail: AdminDetail | null;
  loading: boolean;
  department: string;
  onClose: () => void;
  onRefresh: () => Promise<void>;
onApproveAadhaar: (documentId: number, adminEmail: string, remark: string) => Promise<any>;
onRejectAadhaar: (documentId: number, remark?: string) => Promise<any>;

onApproveProfileUpdate: (requestId: number, adminEmail: string, remark: string) => Promise<any>;
onRejectProfileUpdate: (requestId: number, remark?: string) => Promise<any>;

onAssignAadhaar: (documentId: number, reviewerId: number) => Promise<any>;

onAssignProfileUpdate: (requestId: number, reviewerId: number) => Promise<any>;
};

function ProfileField({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">{value || '—'}</p>
    </div>
  );
}

function DiffField({
  label,
  oldValue,
  newValue,
  changed,
}: {
  label: string;
  oldValue?: string;
  newValue?: string;
  changed: boolean;
}) {
  const isPhoto = label.toLowerCase() === 'photo';
  return (
    <div className={`rounded-2xl px-4 py-3 ${changed ? 'bg-amber-50 ring-1 ring-amber-200' : 'bg-slate-50'}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div>
          <p className="text-[10px] font-bold uppercase text-slate-400">Old</p>
          {isPhoto ? (
            oldValue && oldValue !== '—' ? (
              <img
                src={oldValue.startsWith('data:') ? oldValue : `data:image/jpeg;base64,${oldValue}`}
                alt="Old Profile"
                className="mt-1 h-12 w-12 rounded-full object-cover border border-slate-200 shadow-sm"
              />
            ) : (
              <span className="text-sm text-slate-500">—</span>
            )
          ) : (
            <p className="text-sm text-slate-700">{oldValue || '—'}</p>
          )}
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase text-slate-400">New</p>
          {isPhoto ? (
            newValue && newValue !== '—' ? (
              <img
                src={newValue.startsWith('data:') ? newValue : `data:image/jpeg;base64,${newValue}`}
                alt="New Profile"
                className="mt-1 h-12 w-12 rounded-full object-cover border border-slate-200 shadow-sm"
              />
            ) : (
              <span className="text-sm text-slate-500">—</span>
            )
          ) : (
            <p className={`text-sm ${changed ? 'font-semibold text-amber-800' : 'text-slate-700'}`}>
              {newValue || '—'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminViewModal({
  role,
  detail,
  loading,
  department,
  onClose,
  onRefresh,
  onApproveAadhaar,
  onRejectAadhaar,
  onApproveProfileUpdate,
  onRejectProfileUpdate,
  onAssignAadhaar,
  onAssignProfileUpdate,
}: AdminViewModalProps) {
  const [busy, setBusy] = useState(false);
  const [reviewers, setReviewers] = useState<DepartmentUser[]>([]);
  const [selectedAadhaarReviewer, setSelectedAadhaarReviewer] = useState('');
  const [selectedProfileReviewer, setSelectedProfileReviewer] = useState('');
  const adminEmail = localStorage.getItem('userEmail') ?? '';
  const [certificates, setCertificates] = useState<any[]>([]);

  const loadCertificates = async () => {
    if (!detail?.id) return;
    try {
      const response = await fetch(`http://localhost:5233/api/Certificates/by-user-id/${detail.id}/${role}`);
      if (response.ok) {
        const data = await response.json();
        setCertificates(data);
      }
    } catch (error) {
      console.error('Failed to load certificates:', error);
    }
  };

  useEffect(() => {
    if (detail?.id) {
      loadCertificates();
    }
  }, [detail?.id, role]);

  useEffect(() => {
    if (!department) return;
    adminApi.getDepartmentUsersByDepartment(department).then(setReviewers).catch(console.error);
  }, [department]);

  if (!detail && !loading) return null;

  const handleAction = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
      await onRefresh();
      await loadCertificates();
    } finally {
      setBusy(false);
    }
  };

  const profileFields =
    role === 'student'
      ? ['Name', 'Email', 'Phone', 'Course', 'Department', 'Semester', 'Gender', 'DateOfBirth', 'Address', 'Photo']
      : ['Name', 'Email', 'Phone', 'Department', 'Subject', 'Address', 'Photo'];

  const oldData = detail?.profileUpdate.oldData ?? {};
  const newData = detail?.profileUpdate.newData ?? {};
  const allKeys = Array.from(new Set([...Object.keys(oldData), ...Object.keys(newData)]));

  const aadhaarStatus = detail?.aadhaar.status ?? 'No Aadhaar Uploaded';
  const profileStatus = detail?.profileUpdate.status ?? 'No Request';

  const canAssignAadhaar = aadhaarStatus === 'Pending Verification';
  const canAssignProfile = profileStatus === 'Pending Assignment';
  const canFinalApproveAadhaar = aadhaarStatus === 'Recommended For Approval';
  const canFinalRejectAadhaar =
    aadhaarStatus === 'Recommended For Rejection' || aadhaarStatus === 'Recommended For Approval';
  const canFinalApproveProfile = profileStatus === 'Recommended For Approval';
  const canFinalRejectProfile =
    profileStatus === 'Recommended For Rejection' || profileStatus === 'Recommended For Approval';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-600">
              {role === 'student' ? 'Student Profile' : 'Teacher Profile'}
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-950">
              {loading ? 'Loading...' : detail?.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-500">Loading details...</div>
          ) : detail ? (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                {profileStatus !== 'No Request' && (
                  <StatusCard
                    title="Profile Update Status"
                    status={profileStatus}
                    reviewerName={detail.profileUpdate.workflow.assignedReviewerName}
                    reviewerRemark={detail.profileUpdate.workflow.reviewerRemark}
                    recommendation={detail.profileUpdate.workflow.reviewerRecommendation}
                  />
                )}
                {aadhaarStatus !== 'No Aadhaar Uploaded' && (
                  <StatusCard
                    title="Aadhaar Verification Status"
                    status={aadhaarStatus}
                    reviewerName={detail.aadhaar.workflow.assignedReviewerName}
                    reviewerRemark={detail.aadhaar.workflow.reviewerRemark}
                    recommendation={detail.aadhaar.workflow.reviewerRecommendation}
                  />
                )}
              </div>

              <section className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <h3 className="text-lg font-semibold text-slate-900">Profile Information</h3>
                  {detail.photo && (
                    <img
                      src={detail.photo.startsWith('data:') ? detail.photo : `data:image/jpeg;base64,${detail.photo}`}
                      alt="Profile"
                      className="h-16 w-16 rounded-full object-cover border-2 border-slate-200 shadow-sm"
                    />
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <ProfileField label="Name" value={detail.name} />
                  <ProfileField label="Email" value={detail.email} />
                  <ProfileField label="Phone" value={detail.phone} />
                  {role === 'student' ? (
                    <>
                      <ProfileField label="Course" value={(detail as any).course} />
                      <ProfileField label="Department" value={detail.department} />
                      <ProfileField label="Semester" value={(detail as any).semester} />
                      <ProfileField label="Gender" value={(detail as any).gender} />
                      <ProfileField label="Date of Birth" value={(detail as any).dateOfBirth} />
                      <ProfileField label="Address" value={detail.address} />
                    </>
                  ) : (
                    <>
                      <ProfileField label="Department" value={detail.department} />
                      <ProfileField label="Subject" value={(detail as any).subject} />
                      <ProfileField label="Address" value={detail.address} />
                    </>
                  )}
                </div>
              </section>

              <section className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold text-slate-900">Aadhaar Verification</h3>
                  <StatusBadge status={aadhaarStatus} />
                </div>

                {canAssignAadhaar && detail.aadhaar.documentId && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <select
                      value={selectedAadhaarReviewer}
                      onChange={(e) => setSelectedAadhaarReviewer(e.target.value)}
                      className="rounded-2xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      <option value="">Select department reviewer</option>
                      {reviewers.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.department})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy || !selectedAadhaarReviewer}
                      onClick={() =>
                        handleAction(() =>
                          onAssignAadhaar(detail.aadhaar.documentId!, Number(selectedAadhaarReviewer)),
                        )
                      }
                      className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      Assign Reviewer
                    </button>
                  </div>
                )}

                {detail.aadhaar.documentPath && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      href={`${API_ORIGIN}${detail.aadhaar.documentPath}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-2xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white"
                    >
                      View Aadhaar
                    </a>
                    {canFinalApproveAadhaar && detail.aadhaar.documentId && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction(() => onApproveAadhaar(detail.aadhaar.documentId!, adminEmail, ''))}
                        className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        Final Approve
                      </button>
                    )}
                    {canFinalRejectAadhaar && detail.aadhaar.documentId && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          const remark = window.prompt('Reason for rejection');
                          if (!remark) return;
                          await handleAction(() => onRejectAadhaar(detail.aadhaar.documentId!, remark));
                        }}
                        className="rounded-2xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        Final Reject
                      </button>
                    )}
                  </div>
                )}
              </section>

              <section className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold text-slate-900">Profile Update Request</h3>
                  <StatusBadge status={profileStatus} />
                </div>

                {canAssignProfile && detail.profileUpdate.requestId && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <select
                      value={selectedProfileReviewer}
                      onChange={(e) => setSelectedProfileReviewer(e.target.value)}
                      className="rounded-2xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      <option value="">Select department reviewer</option>
                      {reviewers.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.department})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy || !selectedProfileReviewer}
                      onClick={() =>
                        handleAction(() =>
                          onAssignProfileUpdate(
                            detail.profileUpdate.requestId!,
                            Number(selectedProfileReviewer),
                          ),
                        )
                      }
                      className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      Assign Reviewer
                    </button>
                  </div>
                )}

                {profileStatus !== 'No Request' && (
                  <div className="mt-4 space-y-3">
                    {allKeys
                      .filter((key) =>
                        profileFields.some((field) => field.toLowerCase() === key.toLowerCase()),
                      )
                      .map((key) => (
                        <DiffField
                          key={key}
                          label={key}
                          oldValue={oldData[key]}
                          newValue={newData[key]}
                          changed={(oldData[key] ?? '') !== (newData[key] ?? '')}
                        />
                      ))}

                    {(canFinalApproveProfile || canFinalRejectProfile) && detail.profileUpdate.requestId && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {canFinalApproveProfile && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleAction(() =>
                                onApproveProfileUpdate(detail.profileUpdate.requestId!, adminEmail, ''),
                              )
                            }
                            className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                          >
                            Final Approve
                          </button>
                        )}
                        {canFinalRejectProfile && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              const remark = window.prompt('Reason for rejection (optional)') ?? '';
                              await handleAction(() =>
                                onRejectProfileUpdate(detail.profileUpdate.requestId!, remark),
                              );
                            }}
                            className="rounded-2xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                          >
                            Final Reject
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>

              <section className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-900">Approved Certificates</h3>
                {certificates.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">No certificates generated yet.</p>
                ) : (
                  <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-100">
                    <table className="w-full border-collapse text-left text-sm text-slate-600">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Certificate Number</th>
                          <th className="px-4 py-3">Request Type</th>
                          <th className="px-4 py-3">Approval Date</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {certificates.map((cert) => (
                          <tr key={cert.id} className="hover:bg-slate-50/50">
                            <td className="px-4 py-3 font-semibold text-slate-900">{cert.certificateNumber}</td>
                            <td className="px-4 py-3">{cert.requestType}</td>
                            <td className="px-4 py-3">
                              {new Date(cert.adminApprovalDate).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <a
                                href={`http://localhost:5233/api/Certificates/download/${cert.id}?email=${encodeURIComponent(adminEmail)}&role=Admin`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                              >
                                Download PDF
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-900">Latest Activity</h3>
                {detail.latestActivity.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">No activity recorded yet.</p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {detail.latestActivity.map((activity, index) => (
                      <li
                        key={`${activity.label}-${activity.timestamp}-${index}`}
                        className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3"
                      >
                        <span className="text-sm font-medium text-slate-800">{activity.label}</span>
                        <span className="text-xs text-slate-500">
                          {new Date(activity.timestamp).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
