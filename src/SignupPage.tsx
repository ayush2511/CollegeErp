import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { signupStudent, signupTeacher } from './api/signupApi';
import { COURSES, DEPARTMENTS_BY_COURSE, REVIEWER_DEPARTMENTS, getDepartmentsForCourse } from './constants/courses';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:5233/api';

// ─── Types ────────────────────────────────────────────────────────────────────

type Role = 'student' | 'teacher';

type StudentFields = {
  studentId: string;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  course: string;
  department: string;
  semester: string;
  gender: string;
  dateOfBirth: string;
  address: string;
};

type TeacherFields = {
  teacherId: string;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  subject: string;
  department: string;
  address: string;
};

type FieldErrors = Partial<Record<string, string>>;

// ─── Validation helpers ───────────────────────────────────────────────────────

const isAlphaOnly  = (v: string) => /^[A-Za-z\s]+$/.test(v.trim());
const isNumericOnly = (v: string) => /^\d+$/.test(v.trim());
const isTenDigits   = (v: string) => /^\d{10}$/.test(v.trim());
const isValidEmail  = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);



function ErrorMsg({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p style={errStyle}>{msg}</p>;
}

function Field({
  id, label, error, children,
}: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label htmlFor={id} style={labelStyle}>{label}</label>
      {children}
      <ErrorMsg msg={error} />
    </div>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <p style={sectionHeadingStyle}>{children}</p>;
}



export default function SignupPage() {
  const [role, setRole] = useState<Role>('student');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [student, setStudent] = useState<StudentFields>({
    studentId: '', name: '', email: '', password: '', confirmPassword: '',
    phone: '', course: '', department: '', semester: '', gender: '', dateOfBirth: '', address: '',
  });

  const [teacher, setTeacher] = useState<TeacherFields>({
    teacherId: '', name: '', email: '', password: '', confirmPassword: '',
    phone: '', subject: '', department: '', address: '',
  });

  useEffect(() => {
    document.title = 'Sign Up – EduPortal';
  }, []);

  // Departments for student: filtered by selected course (same as admin getDepartmentsForCourse)
  const studentDepts = useMemo(() => getDepartmentsForCourse(student.course), [student.course]);

  // Departments for teacher: same merged list as admin reviewerDepts
  const teacherDepts = REVIEWER_DEPARTMENTS;

  // Reset department when course changes (student)
  const handleCourseChange = (course: string) => {
    const depts = getDepartmentsForCourse(course);
    setStudent(prev => ({ ...prev, course, department: depts[0]?.value ?? '' }));
  };

  // Photo handler
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, photo: 'Photo must be under 5MB.' }));
      return;
    }
    setErrors(prev => ({ ...prev, photo: undefined }));
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setPhotoPreview(result);
      setPhotoBase64(result.split(',')[1] ?? '');
    };
    reader.readAsDataURL(file);
  };

  // Validation
  const validate = (): boolean => {
    const errs: FieldErrors = {};
    const fields = role === 'student' ? student : teacher;

    if (!fields.name.trim()) errs.name = 'Name is required.';
    else if (!isAlphaOnly(fields.name)) errs.name = 'Name must contain alphabets only.';

    if (!fields.email.trim()) errs.email = 'Email is required.';
    else if (!isValidEmail(fields.email)) errs.email = 'Enter a valid email address.';

    if (!fields.phone.trim()) errs.phone = 'Phone number is required.';
    else if (!isTenDigits(fields.phone)) errs.phone = 'Phone must be exactly 10 digits.';

    if (!fields.password) errs.password = 'Password is required.';
    else if (fields.password.length < 6) errs.password = 'Password must be at least 6 characters.';

    if (fields.confirmPassword !== fields.password) errs.confirmPassword = 'Passwords do not match.';

    if (!fields.department.trim()) errs.department = 'Department is required.';
    if (!fields.address.trim()) errs.address = 'Address is required.';

    if (role === 'student') {
      if (!student.studentId.trim()) errs.studentId = 'Student ID is required.';
      else if (!isNumericOnly(student.studentId)) errs.studentId = 'Student ID must be numeric.';
      if (!student.course.trim()) errs.course = 'Course is required.';
      if (!student.semester) errs.semester = 'Semester is required.';
      if (!student.gender) errs.gender = 'Gender is required.';
    } else {
      if (!teacher.teacherId.trim()) errs.teacherId = 'Teacher ID is required.';
      else if (!isNumericOnly(teacher.teacherId)) errs.teacherId = 'Teacher ID must be numeric.';
      if (!teacher.subject.trim()) errs.subject = 'Subject is required.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setGlobalError('');
    if (!validate()) return;
    setLoading(true);
    try {
      if (role === 'student') {
        await signupStudent({
          studentId: student.studentId, name: student.name, email: student.email,
          password: student.password, phone: student.phone, course: student.course,
          department: student.department, semester: student.semester, gender: student.gender,
          dateOfBirth: student.dateOfBirth, address: student.address,
          photo: photoBase64 || undefined,
        });
      } else {
        await signupTeacher({
          teacherId: teacher.teacherId, name: teacher.name, email: teacher.email,
          password: teacher.password, phone: teacher.phone, subject: teacher.subject,
          department: teacher.department, address: teacher.address,
          photo: photoBase64 || undefined,
        });
      }
      setSuccess(true);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const setSF = (key: keyof StudentFields) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      let val = e.target.value;
      if (key === 'name') {
        val = val.replace(/[^A-Za-z\s]/g, '');
      } else if (key === 'studentId' || key === 'phone') {
        val = val.replace(/\D/g, '');
      }
      setStudent(prev => ({ ...prev, [key]: val }));
    };

  const setTF = (key: keyof TeacherFields) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      let val = e.target.value;
      if (key === 'name') {
        val = val.replace(/[^A-Za-z\s]/g, '');
      } else if (key === 'teacherId' || key === 'phone') {
        val = val.replace(/\D/g, '');
      }
      setTeacher(prev => ({ ...prev, [key]: val }));
    };

  // ─── Success Screen ─────────────────────────────────────────────────────────
  if (success) {
    return (
      <main style={pageStyle}>
        <div style={centerWrap}>
          <div style={{ ...cardStyle, maxWidth: 420, width: '100%' }}>
            <div style={{ textAlign: 'center', padding: '16px 0 8px' }}>
              <div style={successIconStyle}>
                <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#fff" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </div>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: '16px 0 8px' }}>
                Registration Successful
              </h1>
              <p style={{ fontSize: 14, color: '#6b7280', margin: '0 0 24px' }}>
                Your {role === 'student' ? 'student' : 'teacher'} account has been created. You can now sign in.
              </p>
              <button onClick={() => (window.location.href = '/')} style={submitBtnStyle}>
                Go to Login
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ─── Form ───────────────────────────────────────────────────────────────────
  return (
    <main style={pageStyle}>
      <div style={scrollWrap}>
        {/* Page title */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: '#111827', margin: 0 }}>
            Create Account
          </h1>
          <p style={{ fontSize: 14, color: '#6b7280', marginTop: 6 }}>
            Register as a Student or Teacher
          </p>
        </div>

        {/* Role Toggle */}
        <div style={toggleWrapStyle}>
          <button type="button" id="role-student" onClick={() => setRole('student')}
            style={role === 'student' ? activeTabStyle : inactiveTabStyle}>
            Student
          </button>
          <button type="button" id="role-teacher" onClick={() => setRole('teacher')}
            style={role === 'teacher' ? activeTabStyle : inactiveTabStyle}>
            Teacher
          </button>
        </div>

        {/* Card */}
        <div style={cardStyle}>
          <form onSubmit={handleSubmit} noValidate>

            {/* ── Photo Upload ── */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 24 }}>
              <div style={photoBoxStyle} onClick={() => fileInputRef.current?.click()} title="Click to upload passport size photo">
                {photoPreview ? (
                  <img src={photoPreview} alt="Profile"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                ) : (
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#9ca3af" strokeWidth="1.5">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                )}
              </div>
              <input ref={fileInputRef} id="photo-upload" type="file" accept="image/*"
                style={{ display: 'none' }} onChange={handlePhotoChange} />
              <button type="button" onClick={() => fileInputRef.current?.click()} style={photoLinkStyle}>
                {photoPreview ? 'Change Photo' : 'Upload passport size photo'}
              </button>
              <ErrorMsg msg={errors.photo} />
              <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>JPG, PNG – max 5MB</p>
            </div>

            <SectionHeading>Personal Information</SectionHeading>

            <div style={gridStyle}>
              {/* Name */}
              <Field id="name" label="Full Name" error={errors.name}>
                <input id="name" style={inputStyle} placeholder="Alphabets only"
                  value={role === 'student' ? student.name : teacher.name}
                  onChange={role === 'student' ? setSF('name') : setTF('name')} />
              </Field>

              {/* ID */}
              <Field id="user-id" label={role === 'student' ? 'Student ID' : 'Teacher ID'}
                error={errors.studentId ?? errors.teacherId}>
                <input id="user-id" style={inputStyle} placeholder="Numeric only" inputMode="numeric"
                  value={role === 'student' ? student.studentId : teacher.teacherId}
                  onChange={role === 'student' ? setSF('studentId') : setTF('teacherId')} />
              </Field>

              {/* Email */}
              <Field id="email" label="Email Address" error={errors.email}>
                <input id="email" type="email" style={inputStyle} placeholder="you@example.com"
                  value={role === 'student' ? student.email : teacher.email}
                  onChange={role === 'student' ? setSF('email') : setTF('email')} autoComplete="email" />
              </Field>

              {/* Phone */}
              <Field id="phone" label="Phone Number" error={errors.phone}>
                <input id="phone" style={inputStyle} placeholder="10-digit number"
                  inputMode="numeric" maxLength={10}
                  value={role === 'student' ? student.phone : teacher.phone}
                  onChange={role === 'student' ? setSF('phone') : setTF('phone')} />
              </Field>

              {role === 'student' && (
                <>
                  <Field id="gender" label="Gender" error={errors.gender}>
                    <select id="gender" style={inputStyle} value={student.gender} onChange={setSF('gender')}>
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </Field>

                  <Field id="dob" label="Date of Birth" error={errors.dateOfBirth}>
                    <input id="dob" type="date" style={inputStyle}
                      value={student.dateOfBirth} onChange={setSF('dateOfBirth')} />
                  </Field>
                </>
              )}
            </div>

            <SectionHeading>Academic Information</SectionHeading>

            <div style={gridStyle}>
              {role === 'student' ? (
                <>
                  {/* Course – static list */}
                  <Field id="course" label="Course" error={errors.course}>
                    <select id="course" style={inputStyle} value={student.course}
                      onChange={e => handleCourseChange(e.target.value)}>
                      <option value="">Select course</option>
                      {COURSES.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </Field>

                  {/* Department – auto-filtered by course (same as admin getDepartmentsForCourse) */}
                  <Field id="department" label="Department" error={errors.department}>
                    <select id="department" style={inputStyle} value={student.department}
                      onChange={setSF('department')} disabled={!student.course}>
                      <option value="">Select department</option>
                      {studentDepts.map(d => (
                        <option key={d.value} value={d.value}>{d.label}</option>
                      ))}
                    </select>
                  </Field>

                  {/* Semester */}
                  <Field id="semester" label="Semester" error={errors.semester}>
                    <select id="semester" style={inputStyle} value={student.semester} onChange={setSF('semester')}>
                      <option value="">Select</option>
                      {['1st','2nd','3rd','4th','5th','6th','7th','8th'].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </Field>
                </>
              ) : (
                <>
                  {/* Department – merged list same as admin reviewerDepts */}
                  <Field id="department" label="Department" error={errors.department}>
                    <select id="department" style={inputStyle} value={teacher.department} onChange={setTF('department')}>
                      <option value="">Select department</option>
                      {teacherDepts.map(d => (
                        <option key={d.value} value={d.value}>{d.label}</option>
                      ))}
                    </select>
                  </Field>

                  {/* Subject */}
                  <Field id="subject" label="Subject" error={errors.subject}>
                    <input id="subject" style={inputStyle} placeholder="e.g. Data Structures"
                      value={teacher.subject} onChange={setTF('subject')} />
                  </Field>
                </>
              )}
            </div>

            {/* Address – full width */}
            <Field id="address" label="Address" error={errors.address}>
              <textarea id="address" rows={2}
                style={{ ...inputStyle, height: 'auto', paddingTop: 10, resize: 'vertical' }}
                placeholder="Full address"
                value={role === 'student' ? student.address : teacher.address}
                onChange={role === 'student' ? setSF('address') : setTF('address')} />
            </Field>

            <SectionHeading>Security</SectionHeading>

            <div style={gridStyle}>
              {/* Password */}
              <Field id="password" label="Password" error={errors.password}>
                <div style={{ position: 'relative' }}>
                  <input id="password" type={showPassword ? 'text' : 'password'}
                    style={{ ...inputStyle, paddingRight: 40 }} placeholder="Min. 6 characters"
                    value={role === 'student' ? student.password : teacher.password}
                    onChange={role === 'student' ? setSF('password') : setTF('password')}
                    autoComplete="new-password" />
                  <button type="button" onClick={() => setShowPassword(p => !p)}
                    style={eyeBtnStyle} aria-label="Toggle password">
                    <EyeIcon visible={showPassword} />
                  </button>
                </div>
              </Field>

              {/* Confirm Password */}
              <Field id="confirm-password" label="Confirm Password" error={errors.confirmPassword}>
                <div style={{ position: 'relative' }}>
                  <input id="confirm-password" type={showConfirm ? 'text' : 'password'}
                    style={{ ...inputStyle, paddingRight: 40 }} placeholder="Repeat password"
                    value={role === 'student' ? student.confirmPassword : teacher.confirmPassword}
                    onChange={role === 'student' ? setSF('confirmPassword') : setTF('confirmPassword')} />
                  <button type="button" onClick={() => setShowConfirm(p => !p)}
                    style={eyeBtnStyle} aria-label="Toggle confirm password">
                    <EyeIcon visible={showConfirm} />
                  </button>
                </div>
              </Field>
            </div>

            {/* Global error */}
            {globalError && (
              <div style={globalErrBoxStyle}>{globalError}</div>
            )}

            {/* Submit */}
            <button id="signup-submit" type="submit" disabled={loading}
              style={{ ...submitBtnStyle, opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}>
              {loading ? 'Creating Account...' : `Sign Up as ${role === 'student' ? 'Student' : 'Teacher'}`}
            </button>

            {/* Login link */}
            <p style={{ textAlign: 'center', marginTop: 14, fontSize: 13, color: '#6b7280' }}>
              Already have an account?{' '}
              <a href="/" style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}>Sign In</a>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}

// ─── Eye Icon ─────────────────────────────────────────────────────────────────
function EyeIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const pageStyle: React.CSSProperties = {
  minHeight: '100vh',
  background: '#f3f4f6',
  fontFamily: "'Inter', 'Segoe UI', sans-serif",
  color: '#111827',
};

const scrollWrap: React.CSSProperties = {
  maxWidth: 720,
  margin: '0 auto',
  padding: '40px 16px 60px',
};

const centerWrap: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100vh',
  padding: 16,
};

const cardStyle: React.CSSProperties = {
  background: '#ffffff',
  borderRadius: 12,
  border: '1px solid #e5e7eb',
  padding: '28px 28px 20px',
  boxShadow: '0 1px 4px rgba(0,0,0,0.07)',
};

const toggleWrapStyle: React.CSSProperties = {
  display: 'flex',
  background: '#e5e7eb',
  borderRadius: 8,
  padding: 3,
  marginBottom: 16,
  gap: 3,
};

const activeTabStyle: React.CSSProperties = {
  flex: 1, padding: '9px 0', borderRadius: 6, border: 'none',
  background: '#2563eb', color: '#fff', fontWeight: 600, fontSize: 14,
  cursor: 'pointer', transition: 'background 0.18s',
};

const inactiveTabStyle: React.CSSProperties = {
  flex: 1, padding: '9px 0', borderRadius: 6, border: 'none',
  background: 'transparent', color: '#374151', fontWeight: 500, fontSize: 14,
  cursor: 'pointer', transition: 'background 0.18s',
};

const photoBoxStyle: React.CSSProperties = {
  width: 88, height: 88, borderRadius: '50%',
  border: '2px dashed #d1d5db', background: '#f9fafb',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer', overflow: 'hidden',
};

const photoLinkStyle: React.CSSProperties = {
  marginTop: 8, fontSize: 13, fontWeight: 500, color: '#2563eb',
  background: 'none', border: 'none', cursor: 'pointer', padding: 0, textDecoration: 'underline',
};

const sectionHeadingStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
  letterSpacing: '0.07em', color: '#9ca3af',
  marginBottom: 12, marginTop: 4,
  borderBottom: '1px solid #f3f4f6', paddingBottom: 6,
};

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
  gap: '0 20px',
};

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 5,
};

const inputStyle: React.CSSProperties = {
  display: 'block', width: '100%', height: 38,
  padding: '0 12px', borderRadius: 6,
  border: '1px solid #d1d5db', background: '#fff',
  fontSize: 14, color: '#111827', outline: 'none',
  boxSizing: 'border-box', transition: 'border-color 0.15s',
};

const eyeBtnStyle: React.CSSProperties = {
  position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
  background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0, lineHeight: 1,
};

const submitBtnStyle: React.CSSProperties = {
  display: 'block', width: '100%', padding: '11px', borderRadius: 7,
  border: 'none', background: '#2563eb', color: '#fff',
  fontSize: 14, fontWeight: 600, cursor: 'pointer', marginTop: 20,
  transition: 'background 0.15s',
};

const errStyle: React.CSSProperties = {
  marginTop: 3, fontSize: 12, color: '#dc2626',
};

const globalErrBoxStyle: React.CSSProperties = {
  background: '#fef2f2', border: '1px solid #fecaca',
  borderRadius: 6, padding: '9px 14px',
  marginTop: 14, fontSize: 13, color: '#dc2626',
};

const successIconStyle: React.CSSProperties = {
  width: 60, height: 60, borderRadius: '50%', background: '#16a34a',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
};
