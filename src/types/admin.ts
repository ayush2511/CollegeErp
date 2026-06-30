export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:5233/api';
export const API_ORIGIN = API_BASE.replace(/\/api$/, '');

export type WorkflowInfo = {
  status: string;
  assignedReviewerId?: number;
  assignedReviewerName?: string;
  reviewerRemark?: string;
  reviewerRecommendation?: string;
  departmentReviewedAt?: string;
};

export type AadhaarInfo = {
  status: string;
  documentId?: number;
  documentPath?: string;
  adminRemark?: string;
  uploadedAt?: string;
  reviewedAt?: string;
  workflow: WorkflowInfo;
};

export type ProfileUpdateInfo = {
  status: string;
  requestId?: number;
  oldData?: Record<string, string>;
  newData?: Record<string, string>;
  requestedAt?: string;
  reviewedAt?: string;
  workflow: WorkflowInfo;
};

export type ActivityEntry = {
  label: string;
  timestamp: string;
};

export type StudentListItem = {
  id: number;
  studentId: string;
  name: string;
  email: string;
  phone: string;
  course: string;
  department: string;
  semester: string;
  gender: string;
  dateOfBirth: string;
  address: string;
  lastActivity: string;
  photo?: string;
  aadhaarStatus?: string;
  profileUpdateStatus?: string;
};

export type TeacherListItem = {
  id: number;
  teacherId: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  subject: string;
  address: string;
  lastActivity: string;
  photo?: string;
  aadhaarStatus?: string;
  profileUpdateStatus?: string;
};

export type StudentAdminDetail = StudentListItem & {
  aadhaar: AadhaarInfo;
  profileUpdate: ProfileUpdateInfo;
  latestActivity: ActivityEntry[];
};

export type TeacherAdminDetail = TeacherListItem & {
  aadhaar: AadhaarInfo;
  profileUpdate: ProfileUpdateInfo;
  latestActivity: ActivityEntry[];
};

export type AdminDetail = StudentAdminDetail | TeacherAdminDetail;

export type StudentFormData = Omit<StudentListItem, 'id' | 'lastActivity'> & {
  password: string;
};

export type TeacherFormData = Omit<TeacherListItem, 'id' | 'lastActivity'> & {
  password: string;
};

export type DepartmentUser = {
  id: number;
  name: string;
  email: string;
  department: string;
  role: string;
};

export type PendingStats = {
  totalPendingRequests: number;
  pendingAadhaarRequests: number;
  pendingProfileUpdates: number;
  assignedToReviewers: number;
  waitingForFinalApproval: number;
};

export type AppNotification = {
  id: number;
  recipientEmail: string;
  recipientRole: string;
  title: string;
  message: string;
  type: string;
  relatedEntityType?: string;
  relatedEntityId?: number;
  isRead: boolean;
  createdAt: string;
};

export type DepartmentReviewItem = {
  id: number;
  requestType: 'ProfileUpdate' | 'Aadhaar';
  userRole: string;
  userId: number;
  userDisplayId: string;
  userName: string;
  userEmail: string;
  department: string;
  status: string;
  requestedAt: string;
  documentPath?: string;
  oldData?: Record<string, string>;
  newData?: Record<string, string>;
};
