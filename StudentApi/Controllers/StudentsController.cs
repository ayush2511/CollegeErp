using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;
using StudentApi.Services;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StudentsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly NotificationService _notifications;

    private readonly CertificateService _certificateService;

    public StudentsController(AppDbContext context, NotificationService notifications, CertificateService certificateService)
    {
        _context = context;
        _notifications = notifications;
        _certificateService = certificateService;
    }

    private User? GetReviewer(int? id) =>
        id == null ? null : _context.Users.Include(u => u.Role).Include(u => u.Department).FirstOrDefault(u => u.Id == id);

    [HttpGet]
    public async Task<IActionResult> GetStudents()
    {
        var students = await _context.Students
            .Include(s => s.CourseNavigation)
            .Include(s => s.DepartmentNavigation)
            .ToListAsync();
        var documents = await _context.DocumentVerifications
            .Where(d => d.UserRole.ToLower() == "student")
            .ToListAsync();
        var updateRequests = await _context.StudentUpdateRequests.ToListAsync();

        var result = students.Select(student =>
        {
            var document = documents.FirstOrDefault(d => d.UserId == student.Id);
            var studentRequests = updateRequests
                .Where(r => r.StudentId == student.Id)
                .ToList();
            var requests = studentRequests
                .Select(r => (r.Status, r.RequestedAt, r.ReviewedAt, r.DepartmentReviewedAt))
                .ToList();
            var activities = AdminDetailHelper.BuildLatestActivity(document, requests);

            var latestRequest = studentRequests.OrderByDescending(r => r.RequestedAt).FirstOrDefault();
            var profileStatus = latestRequest != null ? AdminDetailHelper.NormalizeProfileStatus(latestRequest.Status) : "No Request";
            var aadhaarStatus = document != null ? AdminDetailHelper.NormalizeAadhaarStatus(document.Status) : AadhaarStatuses.NoUpload;

            return new StudentListItemDto
            {
                Id = student.Id,
                StudentId = student.StudentId,
                Name = student.Name,
                Email = student.Email,
                Phone = student.Phone,
                Course = student.Course,
                Department = student.Department,
                Semester = student.Semester,
                Gender = student.Gender,
                DateOfBirth = student.DateOfBirth,
                Address = student.Address,
                LastActivity = AdminDetailHelper.GetLastActivityLabel(activities),
                AadhaarStatus = aadhaarStatus,
                ProfileUpdateStatus = profileStatus
            };
        }).ToList();

        return Ok(result);
    }

    [HttpGet("{id}/admin-details")]
    public async Task<IActionResult> GetAdminDetails(int id)
    {
        var student = await _context.Students
            .Include(s => s.CourseNavigation)
            .Include(s => s.DepartmentNavigation)
            .FirstOrDefaultAsync(s => s.Id == id);
        if (student == null)
        {
            return NotFound();
        }

        var document = await _context.DocumentVerifications
            .FirstOrDefaultAsync(d => d.UserId == id && d.UserRole.ToLower() == "student");

        var updateRequests = await _context.StudentUpdateRequests
            .Where(r => r.StudentId == id)
            .OrderByDescending(r => r.RequestedAt)
            .ToListAsync();

        var profileUpdate = AdminDetailHelper.BuildProfileUpdateInfo(
            updateRequests,
            r => r.Status,
            r => r.Id,
            r => r.OldData,
            r => r.NewData,
            r => r.RequestedAt,
            r => r.ReviewedAt,
            r => r.AssignedReviewerId,
            r => r.ReviewerRemark,
            r => r.ReviewerRecommendation,
            r => r.DepartmentReviewedAt,
            GetReviewer);

        var docReviewer = document?.AssignedReviewerId != null
            ? GetReviewer(document.AssignedReviewerId)
            : null;

        var activities = AdminDetailHelper.BuildLatestActivity(
            document,
            updateRequests.Select(r => (r.Status, r.RequestedAt, r.ReviewedAt, r.DepartmentReviewedAt)));

        var detail = new StudentAdminDetailDto
        {
            Id = student.Id,
            StudentId = student.StudentId,
            Name = student.Name,
            Email = student.Email,
            Phone = student.Phone,
            Course = student.Course,
            Department = student.Department,
            Semester = student.Semester,
            Gender = student.Gender,
            DateOfBirth = student.DateOfBirth,
            Address = student.Address,
            Photo = student.Photo,
            Aadhaar = AdminDetailHelper.BuildAadhaarInfo(document, docReviewer),
            ProfileUpdate = profileUpdate,
            LatestActivity = activities,
            LastActivity = AdminDetailHelper.GetLastActivityLabel(activities)
        };

        return Ok(detail);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetStudent(int id)
    {
        var student = await _context.Students
            .Include(s => s.CourseNavigation)
            .Include(s => s.DepartmentNavigation)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (student == null)
            return NotFound();

        student.Password = string.Empty;
        return Ok(student);
    }

    [HttpGet("email/{email}")]
    public async Task<IActionResult> GetStudentByEmail(string email)
    {
        var student = await _context.Students
            .Include(s => s.CourseNavigation)
            .Include(s => s.DepartmentNavigation)
            .FirstOrDefaultAsync(s => s.Email == email);

        if (student == null)
            return NotFound();

        student.Password = string.Empty;
        return Ok(student);
    }

    [HttpPost]
    public async Task<IActionResult> AddStudent(Student student)
    {
        if (await _context.Users.AnyAsync(x => x.Email == student.Email))
        {
            return BadRequest("Email already exists.");
        }

        var roleId = await _context.GetOrCreateRoleIdAsync("Student");
        var departmentId = await _context.GetOrCreateDepartmentIdAsync(student.Department);
        var courseId = await _context.GetOrCreateCourseIdAsync(student.Course);

        student.DepartmentId = departmentId;
        student.CourseId = courseId;

        _context.Students.Add(student);
        _context.Users.Add(new User
        {
            Name = student.Name,
            Email = student.Email,
            Password = BCrypt.Net.BCrypt.HashPassword(student.Password),
            RoleId = roleId,
            DepartmentId = departmentId
        });

        await _context.SaveChangesAsync();

        student.Password = string.Empty;
        return Ok(student);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateStudent(int id, Student updatedStudent)
    {
        var student = await _context.Students
            .Include(s => s.CourseNavigation)
            .Include(s => s.DepartmentNavigation)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (student == null)
            return NotFound();

        var user = await _context.Users.FirstOrDefaultAsync(x => x.Email == student.Email);

        if (user != null)
        {
            user.Name = updatedStudent.Name;
            user.DepartmentId = await _context.GetOrCreateDepartmentIdAsync(updatedStudent.Department);
            if (student.Email != updatedStudent.Email)
            {
                if (await _context.Users.AnyAsync(x => x.Email == updatedStudent.Email && x.Id != user.Id))
                {
                    return BadRequest("Email already exists.");
                }

                user.Email = updatedStudent.Email;
            }
        }

        LogChange(student.Email, "Student", "Name", student.Name, updatedStudent.Name);
        LogChange(student.Email, "Student", "Phone", student.Phone, updatedStudent.Phone);
        LogChange(student.Email, "Student", "Course", student.Course, updatedStudent.Course);
        LogChange(student.Email, "Student", "Department", student.Department, updatedStudent.Department);
        LogChange(student.Email, "Student", "Semester", student.Semester, updatedStudent.Semester);
        LogChange(student.Email, "Student", "Gender", student.Gender, updatedStudent.Gender);
        LogChange(student.Email, "Student", "DateOfBirth", student.DateOfBirth, updatedStudent.DateOfBirth);
        LogChange(student.Email, "Student", "Address", student.Address, updatedStudent.Address);

        student.StudentId = updatedStudent.StudentId;
        student.Name = updatedStudent.Name;
        student.Email = updatedStudent.Email;
        student.Phone = updatedStudent.Phone;

        student.DepartmentId = await _context.GetOrCreateDepartmentIdAsync(updatedStudent.Department);
        student.CourseId = await _context.GetOrCreateCourseIdAsync(updatedStudent.Course);
        student.Department = updatedStudent.Department;
        student.Course = updatedStudent.Course;

        student.Semester = updatedStudent.Semester;
        student.Gender = updatedStudent.Gender;
        student.DateOfBirth = updatedStudent.DateOfBirth;
        student.Address = updatedStudent.Address;

        if (!string.IsNullOrWhiteSpace(updatedStudent.Password))
        {
            student.Password = BCrypt.Net.BCrypt.HashPassword(updatedStudent.Password);
            if (user != null)
            {
                user.Password = student.Password;
            }
        }

        await _context.SaveChangesAsync();

        student.Password = string.Empty;
        return Ok(student);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteStudent(int id)
    {
        var student = await _context.Students.FindAsync(id);

        if (student == null)
            return NotFound();

        var user = await _context.Users.FirstOrDefaultAsync(x => x.Email == student.Email);
        if (user != null)
        {
            _context.Users.Remove(user);
        }

        _context.Students.Remove(student);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Student deleted successfully" });
    }

    [HttpPost("request-update")]
    public async Task<IActionResult> RequestUpdate(StudentUpdateDto updatedStudent)
    {
        var student = await _context.Students
            .Include(s => s.CourseNavigation)
            .Include(s => s.DepartmentNavigation)
            .FirstOrDefaultAsync(s => s.Id == updatedStudent.StudentId);

        if (student == null)
            return NotFound();

        updatedStudent.Department = student.Department;

        // Check if there is already a pending update request
        var existingRequest = await _context.StudentUpdateRequests
            .AnyAsync(r => r.StudentId == student.Id && 
                           r.Status != ProfileUpdateStatuses.Approved && 
                           r.Status != ProfileUpdateStatuses.Rejected);
        if (existingRequest)
        {
            return BadRequest("A profile update request is already pending.");
        }

        var request = new StudentUpdateRequest
        {
            StudentId = student.Id,
            OldData = System.Text.Json.JsonSerializer.Serialize(student),
            NewData = System.Text.Json.JsonSerializer.Serialize(updatedStudent),
            Status = ProfileUpdateStatuses.PendingAssignment
        };

        _context.StudentUpdateRequests.Add(request);
        await _context.SaveChangesAsync();

        await _notifications.NotifyAdminsAsync(
            "Profile update submitted",
            $"{student.Name} submitted a profile update request.",
            "ProfileUpdateSubmitted",
            "StudentUpdateRequest",
            request.Id);

        return Ok(request);
    }

    [HttpPut("assign-request/{id}")]
    public async Task<IActionResult> AssignRequest(int id, [FromBody] AssignReviewerDto dto)
    {
        var request = await _context.StudentUpdateRequests.FindAsync(id);
        if (request == null)
        {
            return NotFound();
        }

        var student = await _context.Students
            .Include(s => s.DepartmentNavigation)
            .FirstOrDefaultAsync(s => s.Id == request.StudentId);
        if (student == null)
        {
            return NotFound("Student not found.");
        }

        var reviewer = await _context.Users
            .Include(u => u.Role)
            .Include(u => u.Department)
            .FirstOrDefaultAsync(u => u.Id == dto.ReviewerId);
        if (reviewer == null || reviewer.Role.RoleName != "DepartmentUser" || reviewer.Department?.DepartmentName != student.Department)
        {
            return BadRequest("Invalid department reviewer for this student.");
        }

        request.AssignedReviewerId = reviewer.Id;
        request.Status = ProfileUpdateStatuses.AssignedToReviewer;
        request.ReviewerRemark = null;
        request.ReviewerRecommendation = null;
        request.DepartmentReviewedAt = null;
        await _context.SaveChangesAsync();

        await _notifications.NotifyUserAsync(
            reviewer.Email,
            reviewer.Role.RoleName,
            "New request assigned",
            $"A profile update request from {student.Name} has been assigned to you.",
            "RequestAssigned",
            "StudentUpdateRequest",
            request.Id);

        await _notifications.NotifyUserAsync(
            student.Email,
            "Student",
            "Request assigned to reviewer",
            $"Your profile update request was assigned to {reviewer.Name}.",
            "RequestAssigned",
            "StudentUpdateRequest",
            request.Id);

        return Ok(request);
    }

    [HttpGet("update-requests")]
    public IActionResult GetUpdateRequests()
    {
        return Ok(_context.StudentUpdateRequests.ToList());
    }

    [HttpPut("approve-request/{id}")]
    public async Task<IActionResult> ApproveRequest(int id, [FromBody] AdminApprovalDto dto)
    {
        if (dto == null || string.IsNullOrWhiteSpace(dto.AdminEmail))
        {
            return BadRequest("Admin email is required.");
        }

        var request = await _context.StudentUpdateRequests.FindAsync(id);

        if (request == null)
            return NotFound();

        if (request.Status != ProfileUpdateStatuses.RecommendedForApproval)
            return BadRequest("Request must be recommended for approval before final approval.");

        var student = await _context.Students
            .Include(s => s.CourseNavigation)
            .Include(s => s.DepartmentNavigation)
            .FirstOrDefaultAsync(s => s.Id == request.StudentId);
        if (student == null)
            return NotFound("Student not found.");

        var newData = System.Text.Json.JsonSerializer.Deserialize<StudentUpdateDto>(
            request.NewData,
            new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        if (newData == null)
            return BadRequest("Invalid update data.");

        student.Name = newData.Name;
        student.Phone = newData.Phone;

        student.DepartmentId = await _context.GetOrCreateDepartmentIdAsync(newData.Department);
        student.CourseId = await _context.GetOrCreateCourseIdAsync(newData.Course);
        student.Department = newData.Department;
        student.Course = newData.Course;

        student.Semester = newData.Semester;
        student.Gender = newData.Gender;
        student.DateOfBirth = newData.DateOfBirth;
        student.Address = newData.Address;
        if (!string.IsNullOrWhiteSpace(newData.Photo))
        {
            student.Photo = newData.Photo;
        }

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == student.Email);
        if (user != null)
        {
            user.Name = student.Name;
            user.DepartmentId = student.DepartmentId;
        }

        request.Status = ProfileUpdateStatuses.Approved;
        request.ReviewedAt = DateTime.UtcNow;
        request.AdminRemark = dto.Remark;

        await _context.SaveChangesAsync();

        // Check if Aadhaar is also approved for this student
        var aadhaarApproved = await _context.DocumentVerifications.FirstOrDefaultAsync(d =>
            d.UserId == student.Id &&
            d.UserRole.ToLower() == "student" &&
            d.Status == AadhaarStatuses.Approved);

        if (aadhaarApproved != null)
        {
            // Check if we already generated a combined certificate
            var exists = await _context.Certificates
                .Include(c => c.Role)
                .AnyAsync(c =>
                    c.UserId == student.Id &&
                    c.Role != null &&
                    c.Role.RoleName == "Student" &&
                    c.RequestType == "Aadhaar and Profile Update");

            if (!exists)
            {
                // Resolve reviewer name
                var reviewer = await _context.Users.FindAsync(request.AssignedReviewerId);
                var reviewerName = reviewer?.Name;

                await _certificateService.GenerateCertificateAsync(
                    userId: student.Id,
                    userRole: "Student",
                    userName: student.Name,
                    userDisplayId: student.StudentId,
                    course: student.Course,
                    department: student.Department,
                    requestType: "Aadhaar and Profile Update",
                    requestId: request.Id,
                    reviewerName: reviewerName,
                    reviewerRecommendation: request.ReviewerRecommendation,
                    reviewerDate: request.DepartmentReviewedAt,
                    reviewerRemarks: request.ReviewerRemark,
                    adminEmail: dto.AdminEmail,
                    adminRemarks: dto.Remark,
                    userPhoto: student.Photo
                );
            }
        }

        await _notifications.NotifyUserAsync(
            student.Email,
            "Student",
            "Profile update approved",
            "Your profile update request has been approved.",
            "ProfileUpdateApproved",
            "StudentUpdateRequest",
            request.Id);

        return Ok(request);
    }

    [HttpPut("reject-request/{id}")]
    public async Task<IActionResult> RejectRequest(int id, [FromBody] ReviewerRecommendationDto? dto = null)
    {
        var request = await _context.StudentUpdateRequests.FindAsync(id);

        if (request == null)
            return NotFound();

        var status = AdminDetailHelper.NormalizeProfileStatus(request.Status);
        if (status != ProfileUpdateStatuses.RecommendedForRejection &&
            status != ProfileUpdateStatuses.RecommendedForApproval &&
            status != ProfileUpdateStatuses.PendingAssignment)
        {
            return BadRequest("Request cannot be rejected in its current state.");
        }

        if (dto != null && !string.IsNullOrWhiteSpace(dto.Remark))
        {
            request.AdminRemark = dto.Remark;
        }

        request.Status = ProfileUpdateStatuses.Rejected;
        request.ReviewedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        var student = await _context.Students.FindAsync(request.StudentId);
        if (student != null)
        {
            await _notifications.NotifyUserAsync(
                student.Email,
                "Student",
                "Profile update rejected",
                "Your profile update request has been rejected.",
                "ProfileUpdateRejected",
                "StudentUpdateRequest",
                request.Id);
        }

        return Ok(request);
    }

    private void LogChange(string email, string role, string field,
        string? oldValue, string? newValue)
    {
        if ((oldValue ?? "") != (newValue ?? ""))
        {
            _context.ActivityLogs.Add(new ActivityLog
            {
                UserEmail = email,
                Role = role,
                FieldName = field,
                OldValue = oldValue ?? "",
                NewValue = newValue ?? "",
                ActionDate = DateTime.UtcNow
            });
        }
    }
}
