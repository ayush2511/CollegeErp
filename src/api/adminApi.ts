import {
  API_BASE,
  AdminDetail,
  AppNotification,
  DepartmentUser,
  PendingStats,
  StudentFormData,
  StudentListItem,
  TeacherFormData,
  TeacherListItem,
} from '../types/admin';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || 'Request failed');
  }
  return response.json();
}

export const adminApi = {
  getStudents: () => request<StudentListItem[]>(`${API_BASE}/Students?t=${Date.now()}`),
  getTeachers: () => request<TeacherListItem[]>(`${API_BASE}/Teachers?t=${Date.now()}`),
  getStudentDetails: (id: number) => request<AdminDetail>(`${API_BASE}/Students/${id}/admin-details?t=${Date.now()}`),
  getTeacherDetails: (id: number) => request<AdminDetail>(`${API_BASE}/Teachers/${id}/admin-details?t=${Date.now()}`),
  getPendingStats: () => request<PendingStats>(`${API_BASE}/Admin/pending-stats?t=${Date.now()}`),

  saveStudent: (data: StudentFormData, id?: number) =>
    request<StudentListItem>(id ? `${API_BASE}/Students/${id}` : `${API_BASE}/Students`, {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),

  saveTeacher: (data: TeacherFormData, id?: number) =>
    request<TeacherListItem>(id ? `${API_BASE}/Teachers/${id}` : `${API_BASE}/Teachers`, {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),

  deleteStudent: (id: number) => request(`${API_BASE}/Students/${id}`, { method: 'DELETE' }),
  deleteTeacher: (id: number) => request(`${API_BASE}/Teachers/${id}`, { method: 'DELETE' }),

  assignStudentProfile: (requestId: number, reviewerId: number) =>
    request(`${API_BASE}/Students/assign-request/${requestId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewerId }),
    }),

  assignTeacherProfile: (requestId: number, reviewerId: number) =>
    request(`${API_BASE}/Teachers/assign-request/${requestId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewerId }),
    }),

  assignAadhaar: (documentId: number, reviewerId: number) =>
    request(`${API_BASE}/DocumentVerification/assign/${documentId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewerId }),
    }),

  approveAadhaar: (documentId: number, adminEmail: string, remark: string) =>
    request(`${API_BASE}/DocumentVerification/approve/${documentId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminEmail, remark }),
    }),

  rejectAadhaar: (documentId: number, remark?: string) =>
    request<any>(
      `${API_BASE}/DocumentVerification/reject/${documentId}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          remark: remark ?? '',
        }),
      }
    ),

  approveStudentProfileUpdate: (requestId: number, adminEmail: string, remark: string) =>
    request(`${API_BASE}/Students/approve-request/${requestId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminEmail, remark }),
    }),

  rejectStudentProfileUpdate: (requestId: number, remark?: string) =>
    request(`${API_BASE}/Students/reject-request/${requestId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ remark: remark ?? '' }),
    }),

  approveTeacherProfileUpdate: (requestId: number, adminEmail: string, remark: string) =>
    request(`${API_BASE}/Teachers/approve-request/${requestId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminEmail, remark }),
    }),

  rejectTeacherProfileUpdate: (requestId: number, remark?: string) =>
    request(`${API_BASE}/Teachers/reject-request/${requestId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ remark: remark ?? '' }),
    }),

  getDepartmentUsers: () => request<DepartmentUser[]>(`${API_BASE}/DepartmentUsers?t=${Date.now()}`),
  getDepartmentUsersByDepartment: (department: string) =>
    request<DepartmentUser[]>(`${API_BASE}/DepartmentUsers/by-department/${encodeURIComponent(department)}?t=${Date.now()}`),

  createDepartmentUser: (data: {
    name: string;
    email: string;
    password: string;
    department: string;
  }) =>
    request<DepartmentUser>(`${API_BASE}/DepartmentUsers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),

  deleteDepartmentUser: (id: number) =>
    request(`${API_BASE}/DepartmentUsers/${id}`, { method: 'DELETE' }),

  getNotifications: (email: string) =>
    request<AppNotification[]>(`${API_BASE}/Notifications/${encodeURIComponent(email)}?t=${Date.now()}`),

  markNotificationsRead: (email: string) =>
    request(`${API_BASE}/Notifications/mark-all-read/${encodeURIComponent(email)}`, { method: 'PUT' }),

  getActivityLogs: () => request<any[]>(`${API_BASE}/ActivityLogs?t=${Date.now()}`),
  markAllLogsRead: () => request(`${API_BASE}/ActivityLogs/mark-all-read`, { method: 'PUT' }),
};
