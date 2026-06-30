import { FormEvent, useEffect, useState } from 'react';
import StatusBadge from './components/StatusBadge';

type ProfileField =
  | 'name'
  | 'email'
  | 'phone'
  | 'department'
  | 'courseOrSubject'
  | 'semester'
  | 'gender'
  | 'dateOfBirth'
  | 'address'
  | 'photo';

type ProfileForm = {
  id?: number;
  photo?: string;
} & Record<ProfileField, string>;

const formatPhoneNumber = (value: string) => value.replace(/\D/g, '').slice(0, 10);

type RoleDashboardProps = {
  
  role: 'Student' | 'Teacher';
  title: string;
  subtitle: string;
  profileLabel: string;
  courseLabel: string;
  functions: string[];
  initialProfile: ProfileForm;

  verification?: any;
  profileUpdateStatus?: string;
  notifications?: Array<{ id: number; title: string; message: string; createdAt: string }>;
selectedFile?: File | null;
setSelectedFile?: (file: File | null) => void;
uploadDocument?: () => void;
};

export default function RoleDashboard({
  role,
  title,
  subtitle,
  profileLabel,
  courseLabel,
  functions,
  initialProfile,
  verification,
  profileUpdateStatus,
  notifications = [],
  selectedFile,
  setSelectedFile,
  uploadDocument,
}: RoleDashboardProps) {
  const [profile, setProfile] = useState<ProfileForm>(initialProfile);
  const [savedProfile, setSavedProfile] = useState<ProfileForm>(initialProfile);
  const [message, setMessage] = useState('');
  const [certificates, setCertificates] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialProfile?.email) {
      fetch(`http://localhost:5233/api/Certificates/user?email=${encodeURIComponent(initialProfile.email)}&role=${role}`)
        .then((res) => res.json())
        .then((data) => setCertificates(data))
        .catch((err) => console.error('Error fetching certificates:', err));
    }
  }, [initialProfile?.email, role]);
  useEffect(() => {
  setProfile(initialProfile);
  setSavedProfile(initialProfile);
}, [initialProfile]);

  const handleSignOut = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('role');
    window.location.href = '/';
  };

  const handleChange = (field: ProfileField, value: string) => {
    setProfile((current) => ({
      ...current,
      [field]: field === 'phone' ? formatPhoneNumber(value) : value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  if (isSubmitting) return;

  setIsSubmitting(true);
  setMessage("");

  try {
    console.log("PROFILE =", profile);
    const userId = profile.id;

    if (!userId) {
      setMessage("User ID not found.");
      return;
    }

    const payload =
      role === "Student"
        ? {
            studentId: userId,
            name: profile.name,
            email: profile.email,
            phone: profile.phone,
            course: profile.courseOrSubject,
            department: profile.department,
            semester: profile.semester,
            gender: profile.gender,
            dateOfBirth: profile.dateOfBirth,
            address: profile.address,
            photo: profile.photo,
          }
        : {
            teacherId: userId,
            name: profile.name,
            email: profile.email,
            phone: profile.phone,
            department: profile.department,
            subject: profile.courseOrSubject,
            address: profile.address,
            photo: profile.photo,
          };

    const url =
      role === "Student"
        ? "http://localhost:5233/api/Students/request-update"
        : "http://localhost:5233/api/Teachers/request-update";

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || "Update failed");
    }

    setSavedProfile(profile);
    setMessage(
      "Profile update request submitted for admin approval."
    );
  } catch (error) {
    console.error(error);
    setMessage(error instanceof Error ? error.message : "Failed to update profile.");
  } finally {
    setIsSubmitting(false);
  }
};

  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFunctionClick = (item: string) => {
    if (item === 'View own profile') {
      scrollToSection('current-profile');
      setMessage('');
      return;
    }

    if (item === 'Edit own profile') {
      scrollToSection('profile');
      window.setTimeout(() => {
        document.getElementById('profile-name')?.focus();
      }, 350);
      return;
    }

    if (item === 'My Certificates') {
      scrollToSection('certificates-section');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside className="w-full shrink-0 bg-slate-950 text-white lg:w-80">
          <div className="flex h-full min-h-screen flex-col justify-between px-6 py-8">
            <div>
              <div className="mb-10">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-300">Campus Portal</p>
                <h1 className="mt-3 text-2xl font-semibold text-white">{role} Dashboard</h1>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sky-300">{role}</p>
                <div className="mt-4 space-y-2">
                  {functions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleFunctionClick(item)}
                      className="flex w-full items-center rounded-3xl px-4 py-3 text-left text-sm font-semibold text-slate-100 transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-400"
                    >
                      <span>{item}</span>
                    </button>
                  ))}
                </div>
              </div>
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
          <section id="overview" className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.3em] text-sky-600">Welcome back</p>
              <h2 className="mt-3 text-3xl font-semibold text-slate-950">{title}</h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">{subtitle}</p>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Signed in as</p>
              <p className="font-semibold text-slate-900">{role}</p>
            </div>
            {notifications.length > 0 && (
              <div className="rounded-3xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Latest: {notifications[0].title}
              </div>
            )}
          </section>

          <section id="profile" className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="mb-5">
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">{profileLabel}</p>
                <h3 className="mt-2 text-2xl font-semibold text-slate-950">View and edit your profile</h3>
              </div>

              <form className="space-y-5" onSubmit={handleSubmit}>
                {/* Photo Edit field */}
                <div className="flex flex-col items-center gap-2 border-b border-slate-100 pb-4">
                  <div className="relative group cursor-pointer" onClick={() => document.getElementById('dashboard-photo-upload')?.click()}>
                    {profile.photo ? (
                      <img
                        src={profile.photo.startsWith('data:') ? profile.photo : `data:image/jpeg;base64,${profile.photo}`}
                        alt="Profile Preview"
                        className="h-20 w-20 rounded-full object-cover border-2 border-sky-500 shadow-sm"
                      />
                    ) : (
                      <div className="h-20 w-20 rounded-full bg-slate-50 flex items-center justify-center border-2 border-dashed border-slate-200">
                        <svg className="h-8 w-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-150">
                      <span className="text-white text-[10px] font-semibold uppercase tracking-wider">Change</span>
                    </div>
                  </div>
                  <input
                    type="file"
                    id="dashboard-photo-upload"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          const result = reader.result as string;
                          const base64 = result.split(',')[1] ?? '';
                          handleChange('photo', base64);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => document.getElementById('dashboard-photo-upload')?.click()}
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700 underline"
                  >
                    Change photo
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <label className="space-y-2 text-sm font-medium text-slate-700">
                    Name
                    <input
                      id="profile-name"
                      value={profile.name}
                      onChange={(event) => handleChange('name', event.target.value)}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
                      required
                    />
                  </label>
                  <label className="space-y-2 text-sm font-medium text-slate-700">
                    Email
                    <input
                      type="email"
                      value={profile.email}
                      readOnly
                      aria-readonly="true"
                      className="w-full cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-500"
                      required
                    />
                    <span className="block text-xs font-medium text-slate-500">Email is managed by the admin.</span>
                  </label>
                  <label className="space-y-2 text-sm font-medium text-slate-700">
                    Phone
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      pattern="[0-9]{10}"
                      title="Phone number must be exactly 10 digits."
                      value={profile.phone}
                      onChange={(event) => handleChange('phone', event.target.value)}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
                      placeholder="10 digit phone number"
                      required
                    />
                  </label>
                  <label className="space-y-2 text-sm font-medium text-slate-700">
                    Department
                    <input
                      value={profile.department}
                      disabled
                      className="w-full rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-500 transition focus:outline-none cursor-not-allowed"
                    />
                    <span className="block text-xs font-medium text-slate-500">Department is managed by the admin.</span>
                  </label>
                </div>

              {role === "Student" && (
  <div className="grid gap-4 md:grid-cols-3">
  <label className="space-y-2 text-sm font-medium text-slate-700">
    Semester
    <input
      value={profile.semester || ''}
      onChange={(e) => handleChange('semester', e.target.value)}
      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3"
    />
  </label>

  <label className="space-y-2 text-sm font-medium text-slate-700">
    Gender
    <select
      value={profile.gender || ''}
      onChange={(e) => handleChange('gender', e.target.value)}
      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3"
    >
      <option value="">Select Gender</option>
      <option value="Male">Male</option>
      <option value="Female">Female</option>
    </select>
  </label>

  <label className="space-y-2 text-sm font-medium text-slate-700">
    Date Of Birth
    <input
      type="date"
      value={profile.dateOfBirth || ''}
      onChange={(e) => handleChange('dateOfBirth', e.target.value)}
      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3"
    />
  </label>
</div>
)}

                

                <label className="block space-y-2 text-sm font-medium text-slate-700">
                  {courseLabel}
                  <input
                    value={profile.courseOrSubject}
                    onChange={(event) => handleChange('courseOrSubject', event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
                  />
                </label>

                <label className="block space-y-2 text-sm font-medium text-slate-700">
                  Address
                  <textarea
                    value={profile.address}
                    onChange={(event) => handleChange('address', event.target.value)}
                    rows={4}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
                  />
                </label>

                {(role === "Student" || role === "Teacher") && (
  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
    <h3 className="mb-3 text-lg font-semibold">Aadhaar Verification</h3>
    <div className="mb-3">
      <StatusBadge
        status={
          verification?.status === 'Pending'
            ? 'Pending Verification'
            : verification?.status ?? 'No Aadhaar Uploaded'
        }
      />
    </div>
    {verification?.adminRemark && (
      <p className="mb-3 text-red-600">
        Reason: {verification.adminRemark}
      </p>
    )}

    <input
      type="file"
      accept=".jpg,.jpeg,.png,.pdf"
      onChange={(e) =>
        setSelectedFile?.(
          e.target.files ? e.target.files[0] : null
        )
      }
      className="mb-3"
    />

    <button
      type="button"
      onClick={uploadDocument}
      className="rounded bg-sky-600 px-4 py-2 text-white hover:bg-sky-700"
    >
      Upload Aadhaar
    </button>
  </div>
)}

                {profileUpdateStatus && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <h3 className="mb-3 text-lg font-semibold">Profile Update Request</h3>
                    <StatusBadge status={profileUpdateStatus} />
                  </div>
                )}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-500">Delete profile is disabled for {role.toLowerCase()} accounts.</p>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-3xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>

                {message ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                    {message}
                  </div>
                ) : null}
              </form>
            </div>

            <div id="current-profile" className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">Current Details</p>
              
              {/* Profile Image Display */}
              <div className="mt-5 flex flex-col items-center justify-center border-b border-slate-100 pb-5">
                {savedProfile.photo ? (
                  <img
                    src={savedProfile.photo.startsWith('data:') ? savedProfile.photo : `data:image/jpeg;base64,${savedProfile.photo}`}
                    alt="Profile"
                    className="h-28 w-28 rounded-full object-cover border-2 border-slate-200 shadow-sm"
                  />
                ) : (
                  <div className="h-28 w-28 rounded-full bg-slate-100 flex items-center justify-center border-2 border-slate-200 border-dashed">
                    <svg className="h-10 w-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                )}
                <span className="mt-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">{role} Photo</span>
              </div>

              <dl className="mt-5 space-y-4 text-sm">
                {Object.entries(savedProfile)
                  .filter(([key]) =>
                    role === 'Student'
                      ? key !== 'photo'
                      : !['semester', 'gender', 'dateOfBirth', 'photo'].includes(key)
                  )
                  .map(([key, value]) => (
                    <div key={key}>
                      <dt className="font-semibold capitalize text-slate-500">
                        {key === 'courseOrSubject' ? courseLabel : key}
                      </dt>
                      <dd className="mt-1 text-slate-900">{value || 'Not provided'}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          </section>

          <section id="certificates-section" className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="mb-5">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">Certificates</p>
              <h3 className="mt-2 text-2xl font-semibold text-slate-950">Approved Certificates</h3>
              <p className="mt-1 text-sm text-slate-500">Here is a list of all your officially generated and approved certificates.</p>
            </div>

            {certificates.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-slate-500 text-sm">
                No approved certificates found. A combined certificate is generated automatically once both your profile update and Aadhaar verification are approved by the admin.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-100">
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
                          {new Date(cert.adminApprovalDate).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <a
                            href={`http://localhost:5233/api/Certificates/download/${cert.id}?email=${encodeURIComponent(initialProfile.email)}&role=${role}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 transition duration-200"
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

        </main>
      </div>
    </div>
  );
}
