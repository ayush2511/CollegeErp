export type ReviewerStats = {
  assignedToMe: number;
  pendingMyReview: number;
  approved: number;
  rejected: number;
};

export type ReviewHistoryItem = {
  id: number;
  studentName: string;
  email: string;
  department: string;
  requestType: 'ProfileUpdate' | 'Aadhaar' | string;
  reviewerRecommendation: string | null;
  reviewerRemark: string | null;
  adminStatus: string;
  uploadedAt: string;
  departmentReviewedAt: string | null;
};
