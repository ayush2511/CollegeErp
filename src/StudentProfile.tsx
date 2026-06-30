import { useEffect, useState } from "react";
import RoleDashboard from "./RoleDashboard";
import { adminApi } from "./api/adminApi";

export default function StudentProfile() {
  const [profile, setProfile] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [verification, setVerification] = useState<any>(null);
  const [profileUpdateStatus, setProfileUpdateStatus] = useState<string>("");
  const [notifications, setNotifications] = useState<any[]>([]);
  const email = localStorage.getItem("userEmail") ?? "";

  const loadVerificationStatus = async (userId: number) => {
  try {
    const response = await fetch(
      `http://localhost:5233/api/DocumentVerification/user/${userId}/student`
    );

    if (response.ok) {
      const data = await response.json();
      setVerification(data);
    }
  } catch {
    setVerification(null);
  }
};

  const loadProfileUpdateStatus = async (studentId: number) => {
    try {
      const response = await fetch("http://localhost:5233/api/Students/update-requests");
      if (!response.ok) return;
      const requests = await response.json();
      const latest = requests
        .filter((r: any) => r.studentId === studentId)
        .sort((a: any, b: any) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime())[0];
      if (latest) {
        setProfileUpdateStatus(latest.status === "Pending" ? "Pending Assignment" : latest.status);
      }
    } catch {
      setProfileUpdateStatus("");
    }
  };

  useEffect(() => {
    fetch(`http://localhost:5233/api/Students/email/${email}`)
      .then(res => res.json())
      .then(data => {
        const profileData = {
  id: data.id,
  name: data.name,
  email: data.email,
  phone: data.phone,
  department: data.department,
  courseOrSubject: data.course,
  semester: data.semester,
  gender: data.gender,
  dateOfBirth: data.dateOfBirth,
  address: data.address,
  photo: data.photo,
};

setProfile(profileData);

loadVerificationStatus(data.id);
loadProfileUpdateStatus(data.id);
      });

    if (email) {
      adminApi.getNotifications(email).then(setNotifications).catch(console.error);
    }
      
  }, []);
const uploadDocument = async () => {
  console.log("Selected File:", selectedFile);
  console.log("Profile:", profile);

  if (!selectedFile || !profile) {
    alert("Select a file first");
    return;
  }

  const formData = new FormData();

  formData.append("document", selectedFile);
  formData.append("userId", profile.id.toString());
  formData.append("userRole", "student");

  try {
    const response = await fetch(
      "http://localhost:5233/api/DocumentVerification/upload",
      {
        method: "POST",
        body: formData,
      }
    );

    console.log("Status:", response.status);

    const result = await response.text();
    console.log("Response:", result);

    if (response.ok) {
      alert("Document uploaded successfully");
      loadVerificationStatus(profile.id);
    } else {
      alert("Upload failed");
    }
  } catch (error) {
    console.error("Upload Error:", error);
  }
};

  if (!profile) return <div>Loading...</div>;

  return (
    <RoleDashboard
      role="Student"
      title="Student Workspace"
      subtitle="Review your profile details and keep your personal information updated."
      profileLabel="Student Profile"
      courseLabel="Course"
      functions={[
        "View own profile",
        "Edit own profile",
        "My Certificates",
      ]}
      initialProfile={profile}
      verification={verification}
      profileUpdateStatus={profileUpdateStatus}
      notifications={notifications}
selectedFile={selectedFile}
setSelectedFile={setSelectedFile}
uploadDocument={uploadDocument}
    />
  );
}