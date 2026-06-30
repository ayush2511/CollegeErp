const BASE_URL = 'http://localhost:5233';

export interface StudentSignupPayload {
  studentId: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  course: string;
  department: string;
  semester: string;
  gender: string;
  dateOfBirth: string;
  address: string;
  photo?: string; 
}

export interface TeacherSignupPayload {
  teacherId: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  subject: string;
  department: string;
  address: string;
  photo?: string;
}

export interface SignupResponse {
  id?: number;
  name?: string;
  email?: string;
  message?: string;
  success?: boolean;
  [key: string]: unknown;
}

export async function signupStudent(payload: StudentSignupPayload): Promise<SignupResponse> {
  const response = await fetch(`${BASE_URL}/api/Students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      studentId: payload.studentId,
      name: payload.name,
      email: payload.email,
      password: payload.password,
      phone: payload.phone,
      course: payload.course,
      department: payload.department,
      semester: payload.semester,
      gender: payload.gender,
      dateOfBirth: payload.dateOfBirth || null,
      address: payload.address,
      photo: payload.photo,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as SignupResponse;

  if (!response.ok) {
    throw new Error(typeof data === 'string' ? data : (data.message ?? 'Registration failed.'));
  }

  return data;
}

export async function signupTeacher(payload: TeacherSignupPayload): Promise<SignupResponse> {
  const response = await fetch(`${BASE_URL}/api/Teachers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      teacherId: payload.teacherId,
      name: payload.name,
      email: payload.email,
      password: payload.password,
      phone: payload.phone,
      subject: payload.subject,
      department: payload.department,
      address: payload.address,
      photo: payload.photo,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as SignupResponse;

  if (!response.ok) {
    throw new Error(typeof data === 'string' ? data : (data.message ?? 'Registration failed.'));
  }

  return data;
}
