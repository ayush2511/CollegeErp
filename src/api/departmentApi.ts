import { API_BASE, DepartmentReviewItem } from '../types/admin';
import {
  ReviewerStats,
  ReviewHistoryItem,
} from '../types/reviewer';

console.log('🔍 API_BASE configured as:', API_BASE);

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  console.log(`📡 Fetching: ${url}`);
  try {
    const response = await fetch(url, options);
    console.log(`📊 Response status: ${response.status}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Error response (${response.status}):`, errorText);
      throw new Error(`${response.status}: ${errorText || 'Request failed'}`);
    }
    
    const data = await response.json();
    console.log(`✅ Response data:`, data);
    return data;
  } catch (error) {
    console.error(`❌ Fetch failed for ${url}:`, error);
    throw error;
  }
}

function emailQuery(email: string) {
  return encodeURIComponent(email);
}

function toNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeStats(payload: Record<string, unknown>): ReviewerStats {
  return {
    assignedToMe: toNumber(payload.assignedToMe ?? payload.AssignedToMe),
    pendingMyReview: toNumber(payload.pendingMyReview ?? payload.PendingMyReview),
    approved: toNumber(payload.approved ?? payload.Approved),
    rejected: toNumber(payload.rejected ?? payload.Rejected),
  };
}

function normalizeHistoryItem(payload: Record<string, unknown>): ReviewHistoryItem {
  return {
    id: toNumber(payload.id ?? payload.Id, 0),
    studentName:
      (payload.studentName as string | undefined) ??
      (payload.StudentName as string | undefined) ??
      (payload.userName as string | undefined) ??
      (payload.UserName as string | undefined) ??
      'Unknown',
    email:
      (payload.email as string | undefined) ??
      (payload.Email as string | undefined) ??
      (payload.userEmail as string | undefined) ??
      (payload.UserEmail as string | undefined) ??
      '',
    department:
      (payload.department as string | undefined) ??
      (payload.Department as string | undefined) ??
      '',
    requestType:
      (payload.requestType as string | undefined) ??
      (payload.RequestType as string | undefined) ??
      'Aadhaar',
    reviewerRecommendation:
      (payload.reviewerRecommendation as string | null | undefined) ??
      (payload.ReviewerRecommendation as string | null | undefined) ??
      null,
    reviewerRemark:
      (payload.reviewerRemark as string | null | undefined) ??
      (payload.ReviewerRemark as string | null | undefined) ??
      null,
    adminStatus:
      (payload.adminStatus as string | undefined) ??
      (payload.AdminStatus as string | undefined) ??
      (payload.status as string | undefined) ??
      (payload.Status as string | undefined) ??
      'Pending',
    uploadedAt:
      (payload.uploadedAt as string | undefined) ??
      (payload.UploadedAt as string | undefined) ??
      (payload.requestedAt as string | undefined) ??
      (payload.RequestedAt as string | undefined) ??
      '',
    departmentReviewedAt:
      (payload.departmentReviewedAt as string | null | undefined) ??
      (payload.DepartmentReviewedAt as string | null | undefined) ??
      null,
  };
}

export const departmentApi = {
  getPendingReviews: async (email: string) => {
    console.log('🔍 Getting pending reviews for:', email);
    const result = await request<DepartmentReviewItem[]>(`${API_BASE}/DepartmentReview/pending?email=${emailQuery(email)}`);
    console.log('✅ Pending reviews:', result);
    return result;
  },

  startStudentProfileReview: (id: number, email: string) =>
    request(`${API_BASE}/DepartmentReview/profile/student/${id}/start-review?email=${emailQuery(email)}`, {
      method: 'PUT',
    }),

  startTeacherProfileReview: (id: number, email: string) =>
    request(`${API_BASE}/DepartmentReview/profile/teacher/${id}/start-review?email=${emailQuery(email)}`, {
      method: 'PUT',
    }),

  startAadhaarReview: (id: number, email: string) =>
    request(`${API_BASE}/DepartmentReview/aadhaar/${id}/start-review?email=${emailQuery(email)}`, {
      method: 'PUT',
    }),

  recommendStudentProfileApproval: (id: number, email: string, remark: string) =>
    request(`${API_BASE}/DepartmentReview/profile/student/${id}/recommend-approval?email=${emailQuery(email)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Remark: remark }),
    }),

  recommendStudentProfileRejection: (id: number, email: string, remark: string) =>
    request(`${API_BASE}/DepartmentReview/profile/student/${id}/recommend-rejection?email=${emailQuery(email)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Remark: remark }),
    }),

  recommendTeacherProfileApproval: (id: number, email: string, remark: string) =>
    request(`${API_BASE}/DepartmentReview/profile/teacher/${id}/recommend-approval?email=${emailQuery(email)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Remark: remark }),
    }),

  recommendTeacherProfileRejection: (id: number, email: string, remark: string) =>
    request(`${API_BASE}/DepartmentReview/profile/teacher/${id}/recommend-rejection?email=${emailQuery(email)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Remark: remark }),
    }),

  recommendAadhaarApproval: (id: number, email: string, remark: string) =>
    request(`${API_BASE}/DepartmentReview/aadhaar/${id}/recommend-approval?email=${emailQuery(email)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Remark: remark }),
    }),

  recommendAadhaarRejection: (id: number, email: string, remark: string) =>
    request(`${API_BASE}/DepartmentReview/aadhaar/${id}/recommend-rejection?email=${emailQuery(email)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Remark: remark }),
    }),

  getDashboardStats: async (email: string) => {
    console.log('🔍 Getting dashboard stats for:', email);
    const payload = await request<Record<string, unknown>>(
      `${API_BASE}/DepartmentReview/stats?email=${emailQuery(email)}`,
    );
    const result = normalizeStats(payload);
    console.log('✅ Dashboard stats:', result);
    return result;
  },

  getReviewHistory: async (email: string) => {
    console.log('🔍 Getting review history for:', email);
    const payload = await request<Record<string, unknown>[]>(
      `${API_BASE}/DepartmentReview/history?email=${emailQuery(email)}`,
    );
    const result = payload.map(normalizeHistoryItem);
    console.log('✅ Review history:', result);
    return result;
  },

  getStudentProfile: (id: number) =>
    request<any>(`${API_BASE}/Students/${id}`),

  getTeacherProfile: (id: number) =>
    request<any>(`${API_BASE}/Teachers/${id}`),
};


