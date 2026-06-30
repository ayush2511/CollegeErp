import AiAssistant from './AiAssistant';
import AdminViewModal from './components/AdminViewModal';
import PendingApprovalsDashboard from './components/PendingApprovalsDashboard';
import { adminApi } from './api/adminApi';
import { COURSES, getDepartmentsForCourse, REVIEWER_DEPARTMENTS } from './constants/courses';
import {
  AdminDetail,
  AppNotification,
  DepartmentUser,
  PendingStats,
  StudentFormData,
  StudentListItem,
  TeacherFormData,
  TeacherListItem,
} from './types/admin';
import React, { useEffect, useMemo, useState } from 'react';

const initialStudentForm: StudentFormData = {
  studentId: '',
  name: '',
  email: '',
  password: '',
  phone: '',
  course: '',
  department: '',
  semester: '',
  gender: '',
  dateOfBirth: '',
  address: '',
};

const initialTeacherForm: TeacherFormData = {
  teacherId: '',
  name: '',
  email: '',
  password: '',
  phone: '',
  department: '',
  subject: '',
  address: '',
};

type ViewModalState = {
  open: boolean;
  role: 'student' | 'teacher';
  id: number | null;
  detail: AdminDetail | null;
  loading: boolean;
};

export default function AdminDashboard() {
  const adminEmail = localStorage.getItem('userEmail') ?? '';
  const [activeTab, setActiveTab] = useState<'students' | 'teachers' | 'departmentUsers'>('students');
  const [students, setStudents] = useState<StudentListItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherListItem[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [pendingStats, setPendingStats] = useState<PendingStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [departmentUsers, setDepartmentUsers] = useState<DepartmentUser[]>([]);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [deptUserForm, setDeptUserForm] = useState({
    name: '',
    email: '',
    password: '',
    department: REVIEWER_DEPARTMENTS[0]?.value ?? '',
  });
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showAiAssistant, setShowAiAssistant] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<StudentListItem | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherListItem | null>(null);
  const [studentForm, setStudentForm] = useState<StudentFormData>(initialStudentForm);
  const [teacherForm, setTeacherForm] = useState<TeacherFormData>(initialTeacherForm);
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [viewModal, setViewModal] = useState<ViewModalState>({
    open: false,
    role: 'student',
    id: null,
    detail: null,
    loading: false,
  });

  useEffect(() => {
    const handleScroll = () => setShowNotifications(false);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    loadStudents();
    loadTeachers();
    loadLogs();
    loadNotifications();
    loadPendingStats();
    loadDepartmentUsers();
  }, []);

  const loadPendingStats = async () => {
    setStatsLoading(true);
    try {
      setPendingStats(await adminApi.getPendingStats());
    } catch (error) {
      console.error(error);
    } finally {
      setStatsLoading(false);
    }
  };

  const loadDepartmentUsers = async () => {
    try {
      setDepartmentUsers(await adminApi.getDepartmentUsers());
    } catch (error) {
      console.error(error);
    }
  };

  const loadNotifications = async () => {
    if (!adminEmail) return;
    try {
      const data = await adminApi.getNotifications(adminEmail);
      setNotifications(data);
      setUnreadCount(data.filter((x) => !x.isRead).length);
    } catch (error) {
      console.error(error);
    }
  };

  const loadStudents = async () => {
    try {
      setStudents(await adminApi.getStudents());
    } catch (error) {
      console.error(error);
    }
  };

  const loadTeachers = async () => {
    try {
      setTeachers(await adminApi.getTeachers());
    } catch (error) {
      console.error(error);
    }
  };

  const loadLogs = async () => {
    try {
      const data = await adminApi.getActivityLogs();
      setLogs(data);
    } catch (error) {
      console.error(error);
    }
  };

  const refreshLists = async () => {
    await Promise.all([loadStudents(), loadTeachers(), loadPendingStats(), loadNotifications()]);
  };

  const openViewModal = async (role: 'student' | 'teacher', id: number) => {
    setViewModal({ open: true, role, id, detail: null, loading: true });
    try {
      const detail =
        role === 'student'
          ? await adminApi.getStudentDetails(id)
          : await adminApi.getTeacherDetails(id);
      setViewModal({ open: true, role, id, detail, loading: false });
    } catch (error) {
      console.error(error);
      setViewModal((prev) => ({ ...prev, loading: false }));
      setMessage('Unable to load profile details.');
    }
  };

  const refreshViewModal = async () => {
    if (!viewModal.id) return;
    const detail =
      viewModal.role === 'student'
        ? await adminApi.getStudentDetails(viewModal.id)
        : await adminApi.getTeacherDetails(viewModal.id);
    setViewModal((prev) => ({ ...prev, detail }));
    await refreshLists();
    await loadPendingStats();
  };

  const closeViewModal = () => {
    setViewModal({ open: false, role: 'student', id: null, detail: null, loading: false });
  };

  const handleSignOut = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('role');
    window.location.href = '/';
  };

  const handleStudentChange = (field: keyof StudentFormData, value: string) => {
    setStudentForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCourseChange = (course: string) => {
    const departments = getDepartmentsForCourse(course);
    setStudentForm((prev) => ({
      ...prev,
      course,
      department: departments[0]?.value ?? '',
    }));
  };

  const handleTeacherChange = (field: keyof TeacherFormData, value: string) => {
    setTeacherForm((prev) => ({ ...prev, [field]: value }));
  };

  const resetStudentForm = () => {
    setSelectedStudent(null);
    setStudentForm(initialStudentForm);
  };

  const resetTeacherForm = () => {
    setSelectedTeacher(null);
    setTeacherForm(initialTeacherForm);
  };

  const handleStudentSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setIsBusy(true);

    try {
      await adminApi.saveStudent(studentForm, selectedStudent?.id);
      await loadStudents();
      resetStudentForm();
      setMessage(selectedStudent ? 'Student updated successfully.' : 'Student added successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save student');
    } finally {
      setIsBusy(false);
    }
  };

  const handleTeacherSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setIsBusy(true);

    try {
      await adminApi.saveTeacher(teacherForm, selectedTeacher?.id);
      await loadTeachers();
      resetTeacherForm();
      setMessage(selectedTeacher ? 'Teacher updated successfully.' : 'Teacher added successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save teacher');
    } finally {
      setIsBusy(false);
    }
  };

  const handleEditStudent = (student: StudentListItem) => {
    setActiveTab('students');
    setSelectedStudent(student);
    setStudentForm({
      studentId: student.studentId,
      name: student.name,
      email: student.email,
      password: '',
      phone: student.phone,
      course: student.course,
      department: student.department,
      semester: student.semester,
      gender: student.gender,
      dateOfBirth: student.dateOfBirth,
      address: student.address,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditTeacher = (teacher: TeacherListItem) => {
    setActiveTab('teachers');
    setSelectedTeacher(teacher);
    setTeacherForm({
      teacherId: teacher.teacherId,
      name: teacher.name,
      email: teacher.email,
      password: '',
      phone: teacher.phone,
      department: teacher.department,
      subject: teacher.subject,
      address: teacher.address,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteStudent = async (id: number) => {
    if (!window.confirm('Delete this student record?')) return;

    try {
      await adminApi.deleteStudent(id);
      await loadStudents();
      setMessage('Student deleted successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to delete student');
    }
  };

  const handleDeleteTeacher = async (id: number) => {
    if (!window.confirm('Delete this teacher record?')) return;

    try {
      await adminApi.deleteTeacher(id);
      await loadTeachers();
      setMessage('Teacher deleted successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to delete teacher');
    }
  };

  const filteredStudents = useMemo(
    () =>
      students.filter((student) =>
        [student.studentId, student.name, student.email, student.lastActivity]
          .join(' ')
          .toLowerCase()
          .includes(searchTerm.toLowerCase()),
      ),
    [searchTerm, students],
  );

  const filteredTeachers = useMemo(
    () =>
      teachers.filter((teacher) =>
        [teacher.teacherId, teacher.name, teacher.email, teacher.lastActivity]
          .join(' ')
          .toLowerCase()
          .includes(searchTerm.toLowerCase()),
      ),
    [searchTerm, teachers],
  );

  const activeEntities = activeTab === 'students' ? filteredStudents : filteredTeachers;

  const toggleNotifications = async () => {
    const next = !showNotifications;
    setShowNotifications(next);

    if (next && adminEmail) {
      await Promise.all([
        adminApi.markNotificationsRead(adminEmail),
        adminApi.markAllLogsRead(),
      ]);
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setLogs((prev) => prev.map((log) => ({ ...log, isRead: true })));
    }
  };

  const handleCreateDepartmentUser = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    try {
      await adminApi.createDepartmentUser(deptUserForm);
      setDeptUserForm({
        name: '',
        email: '',
        password: '',
        department: REVIEWER_DEPARTMENTS[0]?.value ?? '',
      });
      await loadDepartmentUsers();
      setMessage('Department user created successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to create department user.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteDepartmentUser = async (id: number) => {
    if (!window.confirm('Delete this department user?')) return;
    try {
      await adminApi.deleteDepartmentUser(id);
      await loadDepartmentUsers();
      setMessage('Department user deleted.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to delete department user.');
    }
  };

  const studentDepartments = getDepartmentsForCourse(studentForm.course);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside className="w-full shrink-0 bg-slate-950 text-white lg:w-80">
          <div className="flex h-full min-h-screen flex-col justify-between px-6 py-8">
            <div>
              <div className="mb-10">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-300">Campus Admin</p>
                <h1 className="mt-3 text-2xl font-semibold text-white">Admin Dashboard</h1>
              </div>

              <nav className="space-y-2 text-sm text-slate-300">
                <button
                  type="button"
                  onClick={() => setActiveTab('students')}
                  className={`flex w-full items-center justify-between gap-3 rounded-3xl px-4 py-3 text-left font-semibold transition ${
                    activeTab === 'students' ? 'bg-sky-600 text-white' : 'bg-slate-900/70 hover:bg-slate-800'
                  }`}
                >
                  Student Management
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('teachers')}
                  className={`flex w-full items-center justify-between gap-3 rounded-3xl px-4 py-3 text-left font-semibold transition ${
                    activeTab === 'teachers' ? 'bg-sky-600 text-white' : 'bg-slate-900/70 hover:bg-slate-800'
                  }`}
                >
                  Teacher Management
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('departmentUsers')}
                  className={`flex w-full items-center justify-between gap-3 rounded-3xl px-4 py-3 text-left font-semibold transition ${
                    activeTab === 'departmentUsers' ? 'bg-sky-600 text-white' : 'bg-slate-900/70 hover:bg-slate-800'
                  }`}
                >
                  Department Users
                </button>
              </nav>
            </div>

            <button
              onClick={handleSignOut}
              className="mt-8 rounded-3xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700"
            >
              Sign out
            </button>
          </div>
        </aside>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.3em] text-sky-600">Welcome back</p>
              <h2 className="mt-3 text-3xl font-semibold text-slate-950">Admin Management Dashboard</h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                Manage students and teachers from a single admin dashboard.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={toggleNotifications}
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
                type="button"
                onClick={() => setShowAiAssistant((prev) => !prev)}
                className="rounded-3xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                {showAiAssistant ? 'Hide AI Assistant' : 'Show AI Assistant'}
              </button>

              <div className="rounded-3xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Active section</p>
                <p className="font-semibold text-slate-900">
                  {activeTab === 'students'
                    ? 'Students'
                    : activeTab === 'teachers'
                      ? 'Teachers'
                      : 'Department Users'}
                </p>
                <p className="text-sm text-slate-500">
                  {activeTab === 'departmentUsers'
                    ? `${departmentUsers.length} users`
                    : `${activeEntities.length} records shown`}
                </p>
              </div>
            </div>
          </div>

<PendingApprovalsDashboard 
  stats={pendingStats} 
  loading={statsLoading} 
  activeFilter={activeFilter}
  onFilterChange={setActiveFilter}
/>

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_28rem]">
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-sm transition hover:shadow-md">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
                    {activeTab === 'students'
                      ? 'Student profile'
                      : activeTab === 'teachers'
                        ? 'Teacher profile'
                        : 'Department user'}
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold text-slate-950">
                    {activeTab === 'students'
                      ? selectedStudent
                        ? 'Edit student record'
                        : 'Add new student'
                      : activeTab === 'teachers'
                        ? selectedTeacher
                          ? 'Edit teacher record'
                          : 'Add new teacher'
                        : 'Create department reviewer'}
                  </h3>
                </div>
              </div>

              {message ? (
                <div className="mb-4 rounded-3xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
                  {message}
                </div>
              ) : null}

              {activeTab === 'students' ? (
                <form className="space-y-6" onSubmit={handleStudentSubmit}>
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Student ID
                      <input
                        value={studentForm.studentId}
                        onChange={(event) => handleStudentChange('studentId', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Name
                      <input
                        value={studentForm.name}
                        onChange={(event) => handleStudentChange('name', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Email
                      <input
                        type="email"
                        value={studentForm.email}
                        onChange={(event) => handleStudentChange('email', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Password
                      <input
                        type="password"
                        value={studentForm.password}
                        onChange={(event) => handleStudentChange('password', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required={!selectedStudent}
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Phone
                      <input
                        type="tel"
                        value={studentForm.phone}
                        onChange={(event) =>
                          handleStudentChange('phone', event.target.value.replace(/\D/g, '').slice(0, 10))
                        }
                        maxLength={10}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Course
                      <select
                        value={studentForm.course}
                        onChange={(event) => handleCourseChange(event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                      >
                        <option value="">Select course</option>
                        {COURSES.map((course) => (
                          <option key={course} value={course}>
                            {course}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid gap-4 md:grid-cols-4">
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Department
                      <select
                        value={studentForm.department}
                        onChange={(event) => handleStudentChange('department', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                        disabled={!studentForm.course}
                      >
                        <option value="">Select department</option>
                        {studentDepartments.map((dept) => (
                          <option key={dept.value} value={dept.value}>
                            {dept.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Semester
                      <input
                        value={studentForm.semester}
                        onChange={(event) => handleStudentChange('semester', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Gender
                      <select
                        value={studentForm.gender}
                        onChange={(event) => handleStudentChange('gender', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                      >
                        <option value="">Select gender</option>
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Non-binary">Non-binary</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </label>
                  </div>

                  <label className="space-y-2 text-sm font-medium text-slate-700">
  Date of Birth
  <input
    type="date"
    value={studentForm.dateOfBirth}
    onChange={(event) =>
      handleStudentChange('dateOfBirth', event.target.value)
    }
    className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
  />
</label>

                  <label className="space-y-2 text-sm font-medium text-slate-700">
                    Address
                    <textarea
                      value={studentForm.address}
                      onChange={(event) => handleStudentChange('address', event.target.value)}
                      rows={4}
                      className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                    />
                  </label>

                  <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                    {selectedStudent ? (
                      <button
                        type="button"
                        onClick={resetStudentForm}
                        className="rounded-3xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                    ) : null}
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="rounded-3xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-70"
                    >
                      {selectedStudent ? 'Update Student' : 'Add Student'}
                    </button>
                  </div>
                </form>
              ) : activeTab === 'teachers' ? (
                <form className="space-y-6" onSubmit={handleTeacherSubmit}>
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Teacher ID
                      <input
                        value={teacherForm.teacherId}
                        onChange={(event) => handleTeacherChange('teacherId', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Name
                      <input
                        value={teacherForm.name}
                        onChange={(event) => handleTeacherChange('name', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Email
                      <input
                        type="email"
                        value={teacherForm.email}
                        onChange={(event) => handleTeacherChange('email', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Password
                      <input
                        type="password"
                        value={teacherForm.password}
                        onChange={(event) => handleTeacherChange('password', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required={!selectedTeacher}
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Phone
                      <input
                        type="tel"
                        value={teacherForm.phone}
                        onChange={(event) =>
                          handleTeacherChange('phone', event.target.value.replace(/\D/g, '').slice(0, 10))
                        }
                        maxLength={10}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Department
                      <select
                        value={teacherForm.department}
                        onChange={(event) => handleTeacherChange('department', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                      >
                        <option value="">Select department</option>
                        {REVIEWER_DEPARTMENTS.map((dept) => (
                          <option key={dept.value} value={dept.value}>
                            {dept.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Subject
                      <input
                        value={teacherForm.subject}
                        onChange={(event) => handleTeacherChange('subject', event.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Address
                      <textarea
                        value={teacherForm.address}
                        onChange={(event) => handleTeacherChange('address', event.target.value)}
                        rows={4}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                      />
                    </label>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                    {selectedTeacher ? (
                      <button
                        type="button"
                        onClick={resetTeacherForm}
                        className="rounded-3xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                    ) : null}
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="rounded-3xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-70"
                    >
                      {selectedTeacher ? 'Update Teacher' : 'Add Teacher'}
                    </button>
                  </div>
                </form>
              ) : (
                <form className="space-y-6" onSubmit={handleCreateDepartmentUser}>
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Name
                      <input
                        value={deptUserForm.name}
                        onChange={(e) => setDeptUserForm((p) => ({ ...p, name: e.target.value }))}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Email
                      <input
                        type="email"
                        value={deptUserForm.email}
                        onChange={(e) => setDeptUserForm((p) => ({ ...p, email: e.target.value }))}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Password
                      <input
                        type="password"
                        value={deptUserForm.password}
                        onChange={(e) => setDeptUserForm((p) => ({ ...p, password: e.target.value }))}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      Department
                      <select
                        value={deptUserForm.department}
                        onChange={(e) => setDeptUserForm((p) => ({ ...p, department: e.target.value }))}
                        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                        required
                      >
                        {REVIEWER_DEPARTMENTS.map((dept) => (
                          <option key={dept.value} value={dept.value}>
                            {dept.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="rounded-3xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-70"
                  >
                    Create Department User
                  </button>
                </form>
              )}
            </div>
          </section>

          {showAiAssistant && (
            <section className="mt-8 rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-sm">
              <AiAssistant />
            </section>
          )}

          <section className="mt-8 rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
                  {activeTab === 'students'
                    ? 'Student Records'
                    : activeTab === 'teachers'
                      ? 'Teacher Records'
                      : 'Department Users'}
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-slate-950">
                  {activeTab === 'departmentUsers'
                    ? 'Manage department reviewers'
                    : `Search, view, and manage ${activeTab === 'students' ? 'student' : 'teacher'} profiles`}
                </h3>
              </div>
              {activeTab !== 'departmentUsers' && (
                <input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder={`Search ${activeTab === 'students' ? 'student' : 'teacher'} records`}
                  className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm shadow-sm md:w-80"
                />
              )}
            </div>

            {activeTab === 'departmentUsers' ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold uppercase tracking-[0.2em]">Name</th>
                      <th className="px-4 py-3 font-semibold uppercase tracking-[0.2em]">Email</th>
                      <th className="px-4 py-3 font-semibold uppercase tracking-[0.2em]">Department</th>
                      <th className="px-4 py-3 font-semibold uppercase tracking-[0.2em]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {departmentUsers.length > 0 ? (
                      departmentUsers.map((user) => (
                        <tr key={user.id}>
                          <td className="px-4 py-4 font-semibold">{user.name}</td>
                          <td className="px-4 py-4">{user.email}</td>
                          <td className="px-4 py-4">{user.department}</td>
                          <td className="px-4 py-4">
                            <button
                              type="button"
                              onClick={() => handleDeleteDepartmentUser(user.id)}
                              className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-500">
                          No department users created yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold uppercase tracking-[0.2em]">Name</th>
                    <th className="px-4 py-3 font-semibold uppercase tracking-[0.2em]">Email</th>
                    <th className="px-4 py-3 font-semibold uppercase tracking-[0.2em]">Last Activity</th>
                    <th className="px-4 py-3 font-semibold uppercase tracking-[0.2em]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {activeEntities.length > 0 ? (
                    activeEntities.map((entity) => (
                      <tr key={entity.id} className="transition hover:bg-slate-50">
                        <td className="px-4 py-4">
                          <div className="font-semibold text-slate-900">{entity.name}</div>
                          <div className="text-xs text-slate-500">
                            {activeTab === 'students'
                              ? (entity as StudentListItem).studentId
                              : (entity as TeacherListItem).teacherId}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-slate-700">{entity.email}</td>
                        <td className="px-4 py-4">
                        <span
  className={`rounded-full px-3 py-1 text-xs font-semibold ${
    entity.lastActivity.includes('Pending')
      ? 'bg-yellow-100 text-yellow-800'
      : entity.lastActivity.includes('Approved')
      ? 'bg-green-100 text-green-800'
      : entity.lastActivity.includes('Rejected')
      ? 'bg-red-100 text-red-800'
      : 'bg-slate-100 text-slate-600'
  }`}
>
  {entity.lastActivity.includes('Pending') && '⚠️ '}
  {entity.lastActivity.includes('Approved') && '✅ '}
  {entity.lastActivity.includes('Rejected') && '❌ '}
  {entity.lastActivity}
</span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                openViewModal(activeTab === 'students' ? 'student' : 'teacher', entity.id)
                              }
                              className="rounded-2xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                activeTab === 'students'
                                  ? handleEditStudent(entity as StudentListItem)
                                  : handleEditTeacher(entity as TeacherListItem)
                              }
                              className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-700"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                activeTab === 'students'
                                  ? handleDeleteStudent(entity.id)
                                  : handleDeleteTeacher(entity.id)
                              }
                              className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-500">
                        No {activeTab === 'students' ? 'student' : 'teacher'} records available yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            )}
          </section>
        </main>

        {showNotifications && (
          <div className="fixed right-10 top-20 z-50 max-h-[500px] w-[450px] overflow-y-auto rounded-2xl bg-white p-4 shadow-xl">
            <h3 className="mb-3 text-lg font-bold">Notifications</h3>
            {notifications.length === 0 && logs.length === 0 ? (
              <p>No notifications</p>
            ) : (
              <>
                {notifications.map((note) => (
                  <div key={`note-${note.id}`} className="border-b py-2 text-sm">
                    <strong>{note.title}</strong>
                    <p>{note.message}</p>
                    <span className="text-xs text-gray-500">
                      {new Date(note.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
                {logs.map((log) => (
                  <div key={`log-${log.id}`} className="border-b py-2 text-sm">
                    <strong>{log.userEmail}</strong>
                    <br />
                    Changed <strong>{log.fieldName}</strong>
                    <br />
                    {log.oldValue} ➜ {log.newValue}
                    <br />
                    <span className="text-xs text-gray-500">
                      {new Date(log.actionDate).toLocaleString()}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {viewModal.open && (
          <AdminViewModal
            role={viewModal.role}
            detail={viewModal.detail}
            loading={viewModal.loading}
            department={viewModal.detail?.department ?? ''}
            onClose={closeViewModal}
            onRefresh={refreshViewModal}
            onApproveAadhaar={adminApi.approveAadhaar}
            onRejectAadhaar={adminApi.rejectAadhaar}
            onApproveProfileUpdate={
              viewModal.role === 'student'
                ? adminApi.approveStudentProfileUpdate
                : adminApi.approveTeacherProfileUpdate
            }
            onRejectProfileUpdate={
              viewModal.role === 'student'
                ? adminApi.rejectStudentProfileUpdate
                : adminApi.rejectTeacherProfileUpdate
            }
            onAssignAadhaar={adminApi.assignAadhaar}
            onAssignProfileUpdate={
              viewModal.role === 'student'
                ? adminApi.assignStudentProfile
                : adminApi.assignTeacherProfile
            }
          />
        )}
      </div>
    </div>
  );
}
