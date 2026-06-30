import { useEffect, useState } from 'react';
import { departmentApi } from './api/departmentApi';
import { adminApi } from './api/adminApi';
import { API_ORIGIN } from './types/admin';
import { DepartmentReviewItem, AppNotification } from './types/admin';
import StatusBadge from './components/StatusBadge';
import ReviewerStats from './components/ReviewerStats';
import ReviewHistoryTable from './components/ReviewHistoryTable';

import {
  ReviewerStats as ReviewerStatsType,
  ReviewHistoryItem,
} from './types/reviewer';

export default function DepartmentDashboard() {
  const email = localStorage.getItem('userEmail') ?? '';
  const name = localStorage.getItem('userName') ?? 'Department User';
  const department = localStorage.getItem('department') ?? '';
  
  const [requests, setRequests] = useState<DepartmentReviewItem[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [stats, setStats] = useState<ReviewerStatsType | null>(null);
  const [history, setHistory] = useState<ReviewHistoryItem[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [error, setError] = useState<string>('');

  // Modals state
  const [isPendingModalOpen, setIsPendingModalOpen] = useState(false);
  const [selectedReviewItem, setSelectedReviewItem] = useState<DepartmentReviewItem | null>(null);
  const [reviewerComment, setReviewerComment] = useState('');
  const [selectedUserProfile, setSelectedUserProfile] = useState<any | null>(null);
  const [loadingUserProfile, setLoadingUserProfile] = useState(false);
  const [actionError, setActionError] = useState('');

  const loadData = async () => {
    setLoadingStats(true);
    setError('');
    
    console.log('🔍 AUDIT: DepartmentDashboard mounted');
    console.log('Email:', email);
    console.log('Name:', name);
    console.log('Department:', department);
    
    if (!email) {
      const errorMsg = 'No email found in localStorage. User not properly authenticated.';
      console.error('❌', errorMsg);
      setError(errorMsg);
      setLoadingStats(false);
      return;
    }

    try {
      const [pending, notes, dashboardStats, reviewHistory] =
        await Promise.all([
          departmentApi.getPendingReviews(email),
          adminApi.getNotifications(email),
          departmentApi.getDashboardStats(email),
          departmentApi.getReviewHistory(email),
        ]);

      console.log('✅ Stats response:', dashboardStats);
      console.log('✅ Pending reviews response:', pending);
      console.log('✅ History response:', reviewHistory);
      console.log('✅ Notifications response:', notes);

      setRequests(pending);
      setNotifications(notes);
      setStats(dashboardStats);
      setHistory(reviewHistory);
      setLoadingStats(false);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to load data';
      console.error('❌ Error loading data:', errorMsg);
      setError(errorMsg);
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [email]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleSignOut = () => {
    localStorage.clear();
    window.location.href = '/';
  };

  const openReviewDetails = async (item: DepartmentReviewItem) => {
    setSelectedReviewItem(item);
    setReviewerComment('');
    setSelectedUserProfile(null);
    setActionError('');
    
    // Set status to Under Review if it is currently Assigned To Reviewer
    if (item.status === 'Assigned To Reviewer') {
      try {
        if (item.requestType === 'Aadhaar') {
          await departmentApi.startAadhaarReview(item.id, email);
        } else {
          if (item.userRole.toLowerCase() === 'student') {
            await departmentApi.startStudentProfileReview(item.id, email);
          } else {
            await departmentApi.startTeacherProfileReview(item.id, email);
          }
        }
        // Reload dashboard data so the list reflects Under Review state
        await loadData();
      } catch (err) {
        console.error("Error setting request status to Under Review:", err);
      }
    }

    // If Aadhaar request, fetch the user's current profile to display on screen
    if (item.requestType === 'Aadhaar') {
      setLoadingUserProfile(true);
      try {
        let profile = null;
        if (item.userRole.toLowerCase() === 'student') {
          profile = await departmentApi.getStudentProfile(item.userId);
        } else {
          profile = await departmentApi.getTeacherProfile(item.userId);
        }
        setSelectedUserProfile(profile);
      } catch (err) {
        console.error("Error loading user profile for Aadhaar request:", err);
      } finally {
        setLoadingUserProfile(false);
      }
    }
  };

  const handleRecommendation = async (approve: boolean) => {
    if (!selectedReviewItem) return;
    if (!reviewerComment.trim()) {
      setActionError('Please provide a reviewer comment/remark before submitting a recommendation.');
      return;
    }

    const key = `${selectedReviewItem.requestType}-${selectedReviewItem.id}`;
    setBusyId(key);
    setActionError('');
    setMessage('');
    
    try {
      if (selectedReviewItem.requestType === 'Aadhaar') {
        if (approve) {
          await departmentApi.recommendAadhaarApproval(selectedReviewItem.id, email, reviewerComment);
        } else {
          await departmentApi.recommendAadhaarRejection(selectedReviewItem.id, email, reviewerComment);
        }
      } else {
        if (selectedReviewItem.userRole.toLowerCase() === 'student') {
          if (approve) {
            await departmentApi.recommendStudentProfileApproval(selectedReviewItem.id, email, reviewerComment);
          } else {
            await departmentApi.recommendStudentProfileRejection(selectedReviewItem.id, email, reviewerComment);
          }
        } else {
          if (approve) {
            await departmentApi.recommendTeacherProfileApproval(selectedReviewItem.id, email, reviewerComment);
          } else {
            await departmentApi.recommendTeacherProfileRejection(selectedReviewItem.id, email, reviewerComment);
          }
        }
      }

      setMessage('Recommendation submitted successfully.');
      setSelectedReviewItem(null); // Close details modal
      await loadData(); // Reload all stats and tables
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to submit recommendation.');
    } finally {
      setBusyId(null);
    }
  };

  // Profile fields helper for side-by-side comparison
  const renderComparisonFields = () => {
    if (!selectedReviewItem) return null;

    const oldData = selectedReviewItem.oldData || {};
    const newData = selectedReviewItem.newData || {};

    const isStudent = selectedReviewItem.userRole.toLowerCase() === 'student';
    const profileFields = isStudent
      ? ['Name', 'Email', 'Phone', 'Course', 'Department', 'Semester', 'Gender', 'DateOfBirth', 'Address', 'Photo']
      : ['Name', 'Email', 'Phone', 'Department', 'Subject', 'Address', 'Photo'];

    const allKeys = Array.from(
      new Set([...Object.keys(oldData), ...Object.keys(newData)])
    ).filter((key) =>
      profileFields.some((field) => field.toLowerCase() === key.toLowerCase())
    );

    return (
      <div className="overflow-hidden border border-slate-200 rounded-2xl bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-6 py-3.5 text-left font-bold uppercase tracking-wider text-xs">Field</th>
                <th className="px-6 py-3.5 text-left font-bold uppercase tracking-wider text-xs">Original Value</th>
                <th className="px-6 py-3.5 text-left font-bold uppercase tracking-wider text-xs">Proposed Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allKeys.map((key) => {
                const oldVal = oldData[key] ?? '—';
                const newVal = newData[key] ?? '—';
                const isChanged = oldVal !== newVal;
                const isPhoto = key.toLowerCase() === 'photo';

                return (
                  <tr
                    key={key}
                    className={`transition-colors duration-150 ${
                      isChanged ? 'bg-amber-50/50 hover:bg-amber-50' : 'hover:bg-slate-50/40'
                    }`}
                  >
                    <td className="px-6 py-4 font-semibold text-slate-900">{key}</td>
                    <td className="px-6 py-4 text-slate-600 font-mono break-all">
                      {isPhoto ? (
                        oldVal !== '—' && oldVal ? (
                          <img
                            src={oldVal.startsWith('data:') ? oldVal : `data:image/jpeg;base64,${oldVal}`}
                            alt="Original Profile"
                            className="h-12 w-12 rounded-full object-cover border border-slate-200 shadow-sm"
                          />
                        ) : (
                          '—'
                        )
                      ) : (
                        oldVal
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {isPhoto ? (
                          newVal !== '—' && newVal ? (
                            <img
                              src={newVal.startsWith('data:') ? newVal : `data:image/jpeg;base64,${newVal}`}
                              alt="Proposed Profile"
                              className="h-12 w-12 rounded-full object-cover border border-slate-200 shadow-sm"
                            />
                          ) : (
                            <span className="font-mono break-all text-slate-800">—</span>
                          )
                        ) : (
                          <span className={`font-mono break-all ${isChanged ? 'text-amber-800 font-bold' : 'text-slate-800'}`}>
                            {newVal}
                          </span>
                        )}
                        {isChanged && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 uppercase tracking-wide">
                            Changed
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Render Aadhaar Side-By-Side Layout
  const renderAadhaarLayout = () => {
    if (!selectedReviewItem) return null;

    const profile = selectedUserProfile;
    const isStudent = selectedReviewItem.userRole.toLowerCase() === 'student';

    return (
      <div className="grid gap-6 md:grid-cols-2">
        {/* Left column - profile details */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h4 className="mb-4 text-md font-bold uppercase tracking-wider text-slate-900 border-b pb-2">
            User Profile Information
          </h4>
          {loadingUserProfile ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              Loading profile details...
            </div>
          ) : profile ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100 text-sm">
                <span className="font-semibold text-slate-500 col-span-1">Name</span>
                <span className="text-slate-950 font-medium col-span-2">{profile.name}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100 text-sm">
                <span className="font-semibold text-slate-500 col-span-1">ID</span>
                <span className="text-slate-950 font-medium col-span-2">
                  {isStudent ? profile.studentId : profile.teacherId}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100 text-sm">
                <span className="font-semibold text-slate-500 col-span-1">Email</span>
                <span className="text-slate-950 font-medium col-span-2 break-all">{profile.email}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100 text-sm">
                <span className="font-semibold text-slate-500 col-span-1">Phone</span>
                <span className="text-slate-950 font-medium col-span-2">{profile.phone || '—'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100 text-sm">
                <span className="font-semibold text-slate-500 col-span-1">Department</span>
                <span className="text-slate-950 font-medium col-span-2">{profile.department}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100 text-sm">
                <span className="font-semibold text-slate-500 col-span-1">
                  {isStudent ? 'Course' : 'Subject'}
                </span>
                <span className="text-slate-950 font-medium col-span-2">
                  {isStudent ? profile.course : profile.subject || '—'}
                </span>
              </div>
              {isStudent && (
                <>
                  <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100 text-sm">
                    <span className="font-semibold text-slate-500 col-span-1">Semester</span>
                    <span className="text-slate-950 font-medium col-span-2">{profile.semester}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100 text-sm">
                    <span className="font-semibold text-slate-500 col-span-1">Gender</span>
                    <span className="text-slate-950 font-medium col-span-2">{profile.gender}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100 text-sm">
                    <span className="font-semibold text-slate-500 col-span-1">DOB</span>
                    <span className="text-slate-950 font-medium col-span-2">{profile.dateOfBirth}</span>
                  </div>
                </>
              )}
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-slate-100 text-sm">
                <span className="font-semibold text-slate-500 col-span-1">Address</span>
                <span className="text-slate-950 font-medium col-span-2 break-words">{profile.address || '—'}</span>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 text-sm">
              Failed to load profile details.
            </div>
          )}
        </div>

        {/* Right column - document view */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col">
          <h4 className="mb-4 text-md font-bold uppercase tracking-wider text-slate-900 border-b pb-2">
            Uploaded Aadhaar Document
          </h4>
          <div className="flex-1 flex flex-col justify-between">
            <div className="flex flex-col items-center justify-center border border-slate-200 rounded-xl p-4 bg-slate-50 min-h-[300px]">
              {selectedReviewItem.documentPath ? (
                selectedReviewItem.documentPath.toLowerCase().endsWith('.pdf') ? (
                  <iframe
                    src={`${API_ORIGIN}${selectedReviewItem.documentPath}`}
                    className="w-full h-[320px] rounded-lg border bg-white shadow-sm"
                    title="Aadhaar Document"
                  />
                ) : (
                  <img
                    src={`${API_ORIGIN}${selectedReviewItem.documentPath}`}
                    alt="Aadhaar Document"
                    className="max-w-full max-h-[320px] object-contain rounded-lg border shadow-sm bg-white"
                  />
                )
              ) : (
                <p className="text-slate-400 text-sm">No document uploaded</p>
              )}
            </div>
            {selectedReviewItem.documentPath && (
              <a
                href={`${API_ORIGIN}${selectedReviewItem.documentPath}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 text-xs text-sky-600 hover:text-sky-800 font-semibold self-center flex items-center gap-1"
              >
                Open Document in New Tab ↗
              </a>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        
        {/* DEBUG INFO */}
        <div className="mb-4 rounded-lg border border-purple-200 bg-purple-50 p-3 text-xs text-purple-900">
          <strong>🔍 DEPARTMENT INFO:</strong> Email: {email}, Department: {department}, Role: {localStorage.getItem('role')}
        </div>

        {/* HEADER */}
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">Department Portal</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">{name}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {department} Department Reviewer · Review same-department requests only
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={async () => {
                setShowNotifications((v) => !v);
                if (!showNotifications) {
                  await adminApi.markNotificationsRead(email);
                  setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                }
              }}
              className="relative rounded-full border bg-white p-3 shadow"
            >
              🔔
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 rounded-full bg-red-500 px-2 text-xs text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={handleSignOut}
              className="rounded-3xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white hover:bg-sky-700 transition"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <strong>❌ Error:</strong> {error}
          </div>
        )}

        {/* SUCCESS MESSAGE */}
        {message && (
          <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {message}
          </div>
        )}

        {/* NOTIFICATIONS PANEL */}
        {showNotifications && (
          <div className="mb-6 rounded-2xl border bg-white p-4 shadow">
            <h3 className="font-bold">Notifications</h3>
            {notifications.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No notifications</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="border-b py-2 text-sm">
                  <strong>{n.title}</strong>
                  <p>{n.message}</p>
                  <span className="text-xs text-slate-500">{new Date(n.createdAt).toLocaleString()}</span>
                </div>
              ))
            )}
          </div>
        )}

        {/* STATS SECTION */}
        <div className="mb-8">
          <ReviewerStats
            stats={stats}
            loading={loadingStats}
            onPendingClick={() => setIsPendingModalOpen(true)}
          />
        </div>

        {/* REVIEW HISTORY SECTION */}
        <div className="mt-8">
          <ReviewHistoryTable items={history} />
        </div>
      </div>

      {/* MODAL 1: PENDING REVIEWS LIST */}
      {isPendingModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="relative w-full max-w-4xl max-h-[85vh] rounded-[2rem] border border-slate-200 bg-white p-6 shadow-2xl overflow-y-auto flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b pb-4 mb-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-900">Pending Requests</h3>
                <p className="text-xs text-slate-500 mt-1">
                  List of student and teacher update requests assigned to your department.
                </p>
              </div>
              <button
                onClick={() => setIsPendingModalOpen(false)}
                className="h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-lg flex items-center justify-center transition font-bold"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto pr-1">
              {requests.length === 0 ? (
                <div className="py-16 text-center text-slate-500">
                  <span className="text-3xl block mb-2">🎉</span>
                  <p className="text-sm font-semibold">All caught up!</p>
                  <p className="text-xs text-slate-400 mt-1">There are no pending requests assigned to you.</p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {requests.map((item) => {
                    const key = `${item.requestType}-${item.id}`;
                    return (
                      <div
                        key={key}
                        className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 hover:border-slate-300 transition-all flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-3">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                              item.requestType === 'ProfileUpdate'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-indigo-100 text-indigo-800'
                            }`}>
                              {item.requestType === 'ProfileUpdate' ? 'Profile Update' : 'Aadhaar Verification'}
                            </span>
                            <StatusBadge status={item.status} />
                          </div>

                          <h4 className="text-lg font-bold text-slate-900">{item.userName}</h4>
                          
                          <div className="space-y-1.5 mt-3 text-xs text-slate-600">
                            <p>
                              <strong className="text-slate-800 font-semibold">ID: </strong> 
                              {item.userDisplayId || '—'}
                            </p>
                            <p>
                              <strong className="text-slate-800 font-semibold">Role: </strong> 
                              {item.userRole}
                            </p>
                            <p>
                              <strong className="text-slate-800 font-semibold">Department: </strong> 
                              {item.department}
                            </p>
                            <p>
                              <strong className="text-slate-800 font-semibold">Submission Date: </strong>
                              {new Date(item.requestedAt).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => openReviewDetails(item)}
                            className="w-full rounded-xl bg-sky-600 hover:bg-sky-700 py-2.5 text-center text-xs font-semibold text-white transition"
                          >
                            View Profile
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            
            {/* Modal Footer */}
            <div className="border-t pt-4 mt-6 flex justify-end">
              <button
                onClick={() => setIsPendingModalOpen(false)}
                className="rounded-xl border bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* MODAL 2: VIEW PROFILE COMPARISON */}
      {selectedReviewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-5xl rounded-[2.5rem] border border-slate-200 bg-white p-6 md:p-8 shadow-2xl overflow-y-auto max-h-[90vh] flex flex-col">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b pb-4 mb-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-2xl font-bold text-slate-900">
                    Review Request
                  </h3>
                  <span className="rounded-full bg-slate-100 border px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {selectedReviewItem.requestType === 'ProfileUpdate' ? 'Profile Update' : 'Aadhaar Verification'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1.5">
                  Review submitted documents or field updates for {selectedReviewItem.userName} ({selectedReviewItem.userRole})
                </p>
              </div>
              <button
                onClick={() => setSelectedReviewItem(null)}
                className="h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-lg flex items-center justify-center transition font-bold"
              >
                ✕
              </button>
            </div>

            {/* Error alerts inside modal */}
            {actionError && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                <strong>⚠️ Warning:</strong> {actionError}
              </div>
            )}

            {/* Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto pr-1">
              
              {/* Dynamic comparison views */}
              {selectedReviewItem.requestType === 'ProfileUpdate'
                ? renderComparisonFields()
                : renderAadhaarLayout()
              }

              {/* Remarks/Comment Box */}
              <div className="mt-8">
                <label
                  htmlFor="modalReviewerComment"
                  className="block text-xs font-bold text-slate-950 mb-2 uppercase tracking-wider"
                >
                  Reviewer Comments / Remarks <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="modalReviewerComment"
                  rows={4}
                  value={reviewerComment}
                  onChange={(e) => setReviewerComment(e.target.value)}
                  placeholder="Provide details about your recommendation. Remarks are required."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/20 px-4 py-3.5 text-sm outline-none focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-100 transition duration-150"
                />
              </div>

            </div>

            {/* Footer Buttons */}
            <div className="border-t pt-5 mt-6 flex flex-wrap gap-3 justify-between items-center">
              <button
                type="button"
                onClick={() => setSelectedReviewItem(null)}
                className="rounded-xl border bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Back to Pending List
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => handleRecommendation(false)}
                  className="rounded-xl bg-rose-600 hover:bg-rose-700 px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60 transition shadow-sm"
                >
                  Recommend Reject
                </button>
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => handleRecommendation(true)}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60 transition shadow-sm"
                >
                  Recommend Approve
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
