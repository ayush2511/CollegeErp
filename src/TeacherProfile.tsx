import { useEffect, useState } from 'react';
import RoleDashboard from './RoleDashboard';
import { adminApi } from './api/adminApi';

export default function TeacherProfile() {
  const [teacher, setTeacher] = useState({
    id: 0,
    name: '',
    email: '',
    phone: '',
    department: '',
    courseOrSubject: '',
    address: '',
    semester: '',
    gender: '',
    dateOfBirth: '',
    photo: '',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [verification, setVerification] = useState<any>(null);
  const [profileUpdateStatus, setProfileUpdateStatus] = useState('');
  const [notifications, setNotifications] = useState<any[]>([]);
  const email = localStorage.getItem('userEmail') ?? '';

  const loadVerificationStatus = async (userId: number) => {
    try {
      const response = await fetch(
        `http://localhost:5233/api/DocumentVerification/user/${userId}/teacher`,
      );

      if (response.ok) {
        const data = await response.json();
        setVerification(data);
      }
    } catch {
      setVerification(null);
    }
  };

  const loadProfileUpdateStatus = async (teacherId: number) => {
    try {
      const response = await fetch('http://localhost:5233/api/Teachers/update-requests');
      if (!response.ok) return;
      const requests = await response.json();
      const latest = requests
        .filter((r: any) => r.teacherId === teacherId)
        .sort((a: any, b: any) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime())[0];
      if (latest) {
        setProfileUpdateStatus(latest.status === 'Pending' ? 'Pending Assignment' : latest.status);
      }
    } catch {
      setProfileUpdateStatus('');
    }
  };

  useEffect(() => {
    if (!email) {
      return;
    }

    fetch(`http://localhost:5233/api/Teachers/email/${email}`)
      .then((res) => res.json())
      .then((data) => {
        setTeacher({
          id: data.id,
          name: data.name || '',
          email: data.email || '',
          phone: data.phone || '',
          department: data.department || '',
          courseOrSubject: data.subject || '',
          address: data.address || '',
          semester: '',
          gender: '',
          dateOfBirth: '',
          photo: data.photo || '',
        });

        loadVerificationStatus(data.id);
        loadProfileUpdateStatus(data.id);
      })
      .catch((err) => console.error(err));

    adminApi.getNotifications(email).then(setNotifications).catch(console.error);
  }, []);

  const uploadDocument = async () => {
    if (!selectedFile || !teacher.id) {
      alert('Select a file first');
      return;
    }

    const formData = new FormData();
    formData.append('document', selectedFile);
    formData.append('userId', teacher.id.toString());
    formData.append('userRole', 'teacher');

    try {
      const response = await fetch('http://localhost:5233/api/DocumentVerification/upload', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        alert('Document uploaded successfully');
        loadVerificationStatus(teacher.id);
      } else {
        alert('Upload failed');
      }
    } catch (error) {
      console.error('Upload Error:', error);
    }
  };

  return (
    <RoleDashboard
      role="Teacher"
      title="Teacher Workspace"
      subtitle="Review your teaching profile and manage only the information assigned to your account."
      profileLabel="Teacher profile"
      courseLabel="Subject"
      functions={['View own profile', 'Edit own profile', 'My Certificates']}
      initialProfile={teacher}
      verification={verification}
      profileUpdateStatus={profileUpdateStatus}
      notifications={notifications}
      selectedFile={selectedFile}
      setSelectedFile={setSelectedFile}
      uploadDocument={uploadDocument}
    />
  );
}
