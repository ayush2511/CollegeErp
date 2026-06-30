export const COURSES = ['B.Tech', 'M.Tech', 'BCA', 'MCA', 'BBA', 'MBA'] as const;

export type CourseOption = (typeof COURSES)[number];

export type DepartmentOption = {
  value: string;
  label: string;
};

export const DEPARTMENTS_BY_COURSE: Record<CourseOption, DepartmentOption[]> = {
  'B.Tech': [
    { value: 'CSE', label: 'CSE (Computer Science & Engineering)' },
    { value: 'ECE', label: 'ECE (Electronics & Communication Engineering)' },
    { value: 'EE', label: 'EE (Electrical Engineering)' },
    { value: 'ME', label: 'ME (Mechanical Engineering)' },
    { value: 'CE', label: 'CE (Civil Engineering)' },
    { value: 'IT', label: 'IT (Information Technology)' },
    { value: 'AI-DS', label: 'AI-DS (Artificial Intelligence & Data Science)' },
  ],
  'M.Tech': [
    { value: 'CSE', label: 'CSE (Computer Science & Engineering)' },
    { value: 'ECE', label: 'ECE (Electronics & Communication Engineering)' },
    { value: 'EE', label: 'EE (Electrical Engineering)' },
    { value: 'ME', label: 'ME (Mechanical Engineering)' },
    { value: 'CE', label: 'CE (Civil Engineering)' },
    { value: 'IT', label: 'IT (Information Technology)' },
    { value: 'AI-DS', label: 'AI-DS (Artificial Intelligence & Data Science)' },
  ],
  BCA: [{ value: 'Computer Applications', label: 'Computer Applications' }],
  MCA: [{ value: 'Computer Applications', label: 'Computer Applications' }],
  MBA: [
    { value: 'Finance', label: 'Finance' },
    { value: 'Marketing', label: 'Marketing' },
    { value: 'Human Resources', label: 'Human Resources' },
    { value: 'Operations', label: 'Operations' },
  ],
  BBA: [{ value: 'Business Administration', label: 'Business Administration' }],
};

export const REVIEWER_DEPARTMENTS = Array.from(
  new Map(
    Object.values(DEPARTMENTS_BY_COURSE)
      .flat()
      .map((dept) => [dept.value, dept]),
  ).values(),
);

export function getDepartmentsForCourse(course: string): DepartmentOption[] {
  return DEPARTMENTS_BY_COURSE[course as CourseOption] ?? [];
}

export const PROFILE_UPDATE_STATUSES = [
  'Pending Assignment',
  'Assigned To Reviewer',
  'Under Review',
  'Recommended For Approval',
  'Recommended For Rejection',
  'Approved',
  'Rejected',
] as const;

export const AADHAAR_STATUSES = [
  'No Aadhaar Uploaded',
  'Pending Verification',
  'Assigned To Reviewer',
  'Under Review',
  'Recommended For Approval',
  'Recommended For Rejection',
  'Approved',
  'Rejected',
] as const;
