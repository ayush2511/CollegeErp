namespace StudentApi.Models;

public class WorkflowInfoDto
{
    public string Status { get; set; } = string.Empty;
    public int? AssignedReviewerId { get; set; }
    public string? AssignedReviewerName { get; set; }
    public string? ReviewerRemark { get; set; }
    public string? ReviewerRecommendation { get; set; }
    public DateTime? DepartmentReviewedAt { get; set; }
}

public class AadhaarInfoDto
{
    public string Status { get; set; } = AadhaarStatuses.NoUpload;
    public int? DocumentId { get; set; }
    public string? DocumentPath { get; set; }
    public string? AdminRemark { get; set; }
    public DateTime? UploadedAt { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public WorkflowInfoDto Workflow { get; set; } = new();
}

public class ProfileUpdateInfoDto
{
    public string Status { get; set; } = "No Request";
    public int? RequestId { get; set; }
    public Dictionary<string, string>? OldData { get; set; }
    public Dictionary<string, string>? NewData { get; set; }
    public DateTime? RequestedAt { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public WorkflowInfoDto Workflow { get; set; } = new();
}

public class ActivityEntryDto
{
    public string Label { get; set; } = "";
    public DateTime Timestamp { get; set; }
}

public class StudentAdminDetailDto
{
    public int Id { get; set; }
    public string StudentId { get; set; } = "";
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Course { get; set; } = "";
    public string Department { get; set; } = "";
    public string Semester { get; set; } = "";
    public string Gender { get; set; } = "";
    public string DateOfBirth { get; set; } = "";
    public string Address { get; set; } = "";
    public string LastActivity { get; set; } = "No activity";
    public string? Photo { get; set; }
    public AadhaarInfoDto Aadhaar { get; set; } = new();
    public ProfileUpdateInfoDto ProfileUpdate { get; set; } = new();
    public List<ActivityEntryDto> LatestActivity { get; set; } = [];
}

public class TeacherAdminDetailDto
{
    public int Id { get; set; }
    public string TeacherId { get; set; } = "";
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Department { get; set; } = "";
    public string Subject { get; set; } = "";
    public string Address { get; set; } = "";
    public string LastActivity { get; set; } = "No activity";
    public string? Photo { get; set; }
    public AadhaarInfoDto Aadhaar { get; set; } = new();
    public ProfileUpdateInfoDto ProfileUpdate { get; set; } = new();
    public List<ActivityEntryDto> LatestActivity { get; set; } = [];
}

public class StudentListItemDto
{
    public int Id { get; set; }
    public string StudentId { get; set; } = "";
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Course { get; set; } = "";
    public string Department { get; set; } = "";
    public string Semester { get; set; } = "";
    public string Gender { get; set; } = "";
    public string DateOfBirth { get; set; } = "";
    public string Address { get; set; } = "";
    public string LastActivity { get; set; } = "No activity";
    public string AadhaarStatus { get; set; } = "";
    public string ProfileUpdateStatus { get; set; } = "";
}

public class TeacherListItemDto
{
    public int Id { get; set; }
    public string TeacherId { get; set; } = "";
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Department { get; set; } = "";
    public string Subject { get; set; } = "";
    public string Address { get; set; } = "";
    public string LastActivity { get; set; } = "No activity";
    public string AadhaarStatus { get; set; } = "";
    public string ProfileUpdateStatus { get; set; } = "";
}

public class DepartmentReviewItemDto
{
    public int Id { get; set; }
    public string RequestType { get; set; } = string.Empty;
    public string UserRole { get; set; } = string.Empty;
    public int UserId { get; set; }
    public string UserDisplayId { get; set; } = string.Empty;
    public string UserName { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime RequestedAt { get; set; }
    public string? DocumentPath { get; set; }
    public Dictionary<string, string>? OldData { get; set; }
    public Dictionary<string, string>? NewData { get; set; }
}


