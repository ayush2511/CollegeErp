using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;
using StudentApi.Services;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TeachersController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly NotificationService _notifications;

    private readonly CertificateService _certificateService;

    public TeachersController(AppDbContext context, NotificationService notifications, CertificateService certificateService)
    {
        _context = context;
        _notifications = notifications;
        _certificateService = certificateService;
    }

    private User? GetReviewer(int? id) =>
        id == null ? null : _context.Users.Include(u => u.Role).Include(u => u.Department).FirstOrDefault(u => u.Id == id);

    [HttpGet]
    public async Task<IActionResult> GetTeachers()
    {
        var teachers = await _context.Teachers
            .Include(t => t.DepartmentNavigation)
            .ToListAsync();
        var documents = await _context.DocumentVerifications
            .Where(d => d.UserRole.ToLower() == "teacher")
            .ToListAsync();
        var updateRequests = await _context.TeacherUpdateRequests.ToListAsync();

        var result = teachers.Select(teacher =>
        {
            var document = documents.FirstOrDefault(d => d.UserId == teacher.Id);
            var teacherRequests = updateRequests
                .Where(r => r.TeacherId == teacher.Id)
                .ToList();
            var requests = teacherRequests
                .Select(r => (r.Status, r.RequestedAt, r.ReviewedAt, r.DepartmentReviewedAt))
                .ToList();
            var activities = AdminDetailHelper.BuildLatestActivity(document, requests);

            var latestRequest = teacherRequests.OrderByDescending(r => r.RequestedAt).FirstOrDefault();
            var profileStatus = latestRequest != null ? AdminDetailHelper.NormalizeProfileStatus(latestRequest.Status) : "No Request";
            var aadhaarStatus = document != null ? AdminDetailHelper.NormalizeAadhaarStatus(document.Status) : AadhaarStatuses.NoUpload;

            return new TeacherListItemDto
            {
                Id = teacher.Id,
                TeacherId = teacher.TeacherId,
                Name = teacher.Name,
                Email = teacher.Email,
                Phone = teacher.Phone,
                Department = teacher.Department,
                Subject = teacher.Subject,
                Address = teacher.Address,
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
        var teacher = await _context.Teachers
            .Include(t => t.DepartmentNavigation)
            .FirstOrDefaultAsync(t => t.Id == id);
        if (teacher == null)
        {
            return NotFound();
        }

        var document = await _context.DocumentVerifications
            .FirstOrDefaultAsync(d => d.UserId == id && d.UserRole.ToLower() == "teacher");

        var updateRequests = await _context.TeacherUpdateRequests
            .Where(r => r.TeacherId == id)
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

        var detail = new TeacherAdminDetailDto
        {
            Id = teacher.Id,
            TeacherId = teacher.TeacherId,
            Name = teacher.Name,
            Email = teacher.Email,
            Phone = teacher.Phone,
            Department = teacher.Department,
            Subject = teacher.Subject,
            Address = teacher.Address,
            Photo = teacher.Photo,
            Aadhaar = AdminDetailHelper.BuildAadhaarInfo(document, docReviewer),
            ProfileUpdate = profileUpdate,
            LatestActivity = activities,
            LastActivity = AdminDetailHelper.GetLastActivityLabel(activities)
        };

        return Ok(detail);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetTeacher(int id)
    {
        var teacher = await _context.Teachers
            .Include(t => t.DepartmentNavigation)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (teacher == null)
            return NotFound();

        teacher.Password = string.Empty;
        return Ok(teacher);
    }

    [HttpGet("email/{email}")]
    public async Task<IActionResult> GetTeacherByEmail(string email)
    {
        var teacher = await _context.Teachers
            .Include(t => t.DepartmentNavigation)
            .FirstOrDefaultAsync(t => t.Email == email);

        if (teacher == null)
            return NotFound();

        teacher.Password = string.Empty;
        return Ok(teacher);
    }

    [HttpPost]
    public async Task<IActionResult> AddTeacher(Teacher teacher)
    {
        if (await _context.Users.AnyAsync(x => x.Email == teacher.Email))
        {
            return BadRequest("Email already exists.");
        }

        var roleId = await _context.GetOrCreateRoleIdAsync("Teacher");
        var departmentId = await _context.GetOrCreateDepartmentIdAsync(teacher.Department);

        teacher.DepartmentId = departmentId;

        _context.Teachers.Add(teacher);
        _context.Users.Add(new User
        {
            Name = teacher.Name,
            Email = teacher.Email,
            Password = BCrypt.Net.BCrypt.HashPassword(teacher.Password),
            RoleId = roleId,
            DepartmentId = departmentId
        });

        await _context.SaveChangesAsync();

        teacher.Password = string.Empty;
        return Ok(teacher);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateTeacher(int id, Teacher updatedTeacher)
    {
        var teacher = await _context.Teachers
            .Include(t => t.DepartmentNavigation)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (teacher == null)
            return NotFound();

        var user = await _context.Users.FirstOrDefaultAsync(x => x.Email == teacher.Email);

        if (user != null)
        {
            user.Name = updatedTeacher.Name;
            user.DepartmentId = await _context.GetOrCreateDepartmentIdAsync(updatedTeacher.Department);
            if (teacher.Email != updatedTeacher.Email)
            {
                if (await _context.Users.AnyAsync(x => x.Email == updatedTeacher.Email && x.Id != user.Id))
                {
                    return BadRequest("Email already exists.");
                }

                user.Email = updatedTeacher.Email;
            }
        }

        LogChange(teacher.Email, "Teacher", "Name", teacher.Name, updatedTeacher.Name);
        LogChange(teacher.Email, "Teacher", "Phone", teacher.Phone, updatedTeacher.Phone);
        LogChange(teacher.Email, "Teacher", "Department", teacher.Department, updatedTeacher.Department);
        LogChange(teacher.Email, "Teacher", "Subject", teacher.Subject, updatedTeacher.Subject);
        LogChange(teacher.Email, "Teacher", "Address", teacher.Address, updatedTeacher.Address);

        teacher.TeacherId = updatedTeacher.TeacherId;
        teacher.Name = updatedTeacher.Name;
        teacher.Email = updatedTeacher.Email;
        teacher.Phone = updatedTeacher.Phone;
        teacher.DepartmentId = await _context.GetOrCreateDepartmentIdAsync(updatedTeacher.Department);
        teacher.Department = updatedTeacher.Department;
        teacher.Subject = updatedTeacher.Subject;
        teacher.Address = updatedTeacher.Address;

        if (!string.IsNullOrWhiteSpace(updatedTeacher.Password))
        {
            teacher.Password = BCrypt.Net.BCrypt.HashPassword(updatedTeacher.Password);
            if (user != null)
            {
                user.Password = teacher.Password;
            }
        }

        await _context.SaveChangesAsync();

        teacher.Password = string.Empty;
        return Ok(teacher);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteTeacher(int id)
    {
        var teacher = await _context.Teachers.FindAsync(id);

        if (teacher == null)
            return NotFound();

        var user = await _context.Users.FirstOrDefaultAsync(x => x.Email == teacher.Email);
        if (user != null)
        {
            _context.Users.Remove(user);
        }

        _context.Teachers.Remove(teacher);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Teacher deleted successfully" });
    }

    [HttpPost("request-update")]
    public async Task<IActionResult> RequestUpdate(TeacherUpdateDto updatedTeacher)
    {
        var teacher = await _context.Teachers
            .Include(t => t.DepartmentNavigation)
            .FirstOrDefaultAsync(t => t.Id == updatedTeacher.TeacherId);

        if (teacher == null)
            return NotFound();

        updatedTeacher.Department = teacher.Department;

        // Check if there is already a pending update request
        var existingRequest = await _context.TeacherUpdateRequests
            .AnyAsync(r => r.TeacherId == teacher.Id && 
                           r.Status != ProfileUpdateStatuses.Approved && 
                           r.Status != ProfileUpdateStatuses.Rejected);
        if (existingRequest)
        {
            return BadRequest("A profile update request is already pending.");
        }

        var request = new TeacherUpdateRequest
        {
            TeacherId = teacher.Id,
            OldData = System.Text.Json.JsonSerializer.Serialize(teacher),
            NewData = System.Text.Json.JsonSerializer.Serialize(updatedTeacher),
            Status = ProfileUpdateStatuses.PendingAssignment
        };

        _context.TeacherUpdateRequests.Add(request);
        await _context.SaveChangesAsync();

        await _notifications.NotifyAdminsAsync(
            "Profile update submitted",
            $"{teacher.Name} submitted a profile update request.",
            "ProfileUpdateSubmitted",
            "TeacherUpdateRequest",
            request.Id);

        return Ok(request);
    }

    [HttpPut("assign-request/{id}")]
    public async Task<IActionResult> AssignRequest(int id, [FromBody] AssignReviewerDto dto)
    {
        var request = await _context.TeacherUpdateRequests.FindAsync(id);
        if (request == null)
        {
            return NotFound();
        }

        var teacher = await _context.Teachers
            .Include(t => t.DepartmentNavigation)
            .FirstOrDefaultAsync(t => t.Id == request.TeacherId);
        if (teacher == null)
        {
            return NotFound("Teacher not found.");
        }

        var reviewer = await _context.Users
            .Include(u => u.Role)
            .Include(u => u.Department)
            .FirstOrDefaultAsync(u => u.Id == dto.ReviewerId);
        if (reviewer == null || reviewer.Role.RoleName != "DepartmentUser" || reviewer.Department?.DepartmentName != teacher.Department)
        {
            return BadRequest("Invalid department reviewer for this teacher.");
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
            $"A profile update request from {teacher.Name} has been assigned to you.",
            "RequestAssigned",
            "TeacherUpdateRequest",
            request.Id);

        await _notifications.NotifyUserAsync(
            teacher.Email,
            "Teacher",
            "Request assigned to reviewer",
            $"Your profile update request was assigned to {reviewer.Name}.",
            "RequestAssigned",
            "TeacherUpdateRequest",
            request.Id);

        return Ok(request);
    }

    [HttpGet("update-requests")]
    public IActionResult GetUpdateRequests()
    {
        return Ok(_context.TeacherUpdateRequests.ToList());
    }

    [HttpPut("approve-request/{id}")]
    public async Task<IActionResult> ApproveRequest(int id, [FromBody] AdminApprovalDto dto)
    {
        if (dto == null || string.IsNullOrWhiteSpace(dto.AdminEmail))
        {
            return BadRequest("Admin email is required.");
        }

        var request = await _context.TeacherUpdateRequests.FindAsync(id);

        if (request == null)
            return NotFound();

        if (request.Status != ProfileUpdateStatuses.RecommendedForApproval)
            return BadRequest("Request must be recommended for approval before final approval.");

        var teacher = await _context.Teachers
            .Include(t => t.DepartmentNavigation)
            .FirstOrDefaultAsync(t => t.Id == request.TeacherId);
        if (teacher == null)
            return NotFound("Teacher not found.");

        var newData = System.Text.Json.JsonSerializer.Deserialize<TeacherUpdateDto>(
            request.NewData,
            new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        if (newData == null)
            return BadRequest("Invalid update data.");

        teacher.Name = newData.Name;
        teacher.Phone = newData.Phone;
        teacher.DepartmentId = await _context.GetOrCreateDepartmentIdAsync(newData.Department);
        teacher.Department = newData.Department;
        teacher.Subject = newData.Subject;
        teacher.Address = newData.Address;
        if (!string.IsNullOrWhiteSpace(newData.Photo))
        {
            teacher.Photo = newData.Photo;
        }

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == teacher.Email);
        if (user != null)
        {
            user.Name = teacher.Name;
            user.DepartmentId = teacher.DepartmentId;
        }

        request.Status = ProfileUpdateStatuses.Approved;
        request.ReviewedAt = DateTime.UtcNow;
        request.AdminRemark = dto.Remark;

        await _context.SaveChangesAsync();

        // Check if Aadhaar is also approved for this teacher
        var aadhaarApproved = await _context.DocumentVerifications.FirstOrDefaultAsync(d =>
            d.UserId == teacher.Id &&
            d.UserRole.ToLower() == "teacher" &&
            d.Status == AadhaarStatuses.Approved);

        if (aadhaarApproved != null)
        {
            var exists = await _context.Certificates
                .Include(c => c.Role)
                .AnyAsync(c =>
                    c.UserId == teacher.Id &&
                    c.Role != null &&
                    c.Role.RoleName == "Teacher" &&
                    c.RequestType == "Aadhaar and Profile Update");

            if (!exists)
            {
                // Resolve reviewer name
                var reviewer = await _context.Users.FindAsync(request.AssignedReviewerId);
                var reviewerName = reviewer?.Name;

                await _certificateService.GenerateCertificateAsync(
                    userId: teacher.Id,
                    userRole: "Teacher",
                    userName: teacher.Name,
                    userDisplayId: teacher.TeacherId,
                    course: teacher.Subject,
                    department: teacher.Department,
                    requestType: "Aadhaar and Profile Update",
                    requestId: request.Id,
                    reviewerName: reviewerName,
                    reviewerRecommendation: request.ReviewerRecommendation,
                    reviewerDate: request.DepartmentReviewedAt,
                    reviewerRemarks: request.ReviewerRemark,
                    adminEmail: dto.AdminEmail,
                    adminRemarks: dto.Remark,
                    userPhoto: teacher.Photo
                );
            }
        }

        await _notifications.NotifyUserAsync(
            teacher.Email,
            "Teacher",
            "Profile update approved",
            "Your profile update request has been approved.",
            "ProfileUpdateApproved",
            "TeacherUpdateRequest",
            request.Id);

        return Ok(request);
    }

    [HttpPut("reject-request/{id}")]
    public async Task<IActionResult> RejectRequest(int id, [FromBody] ReviewerRecommendationDto? dto = null)
    {
        var request = await _context.TeacherUpdateRequests.FindAsync(id);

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

        var teacher = await _context.Teachers.FindAsync(request.TeacherId);
        if (teacher != null)
        {
            await _notifications.NotifyUserAsync(
                teacher.Email,
                "Teacher",
                "Profile update rejected",
                "Your profile update request has been rejected.",
                "ProfileUpdateRejected",
                "TeacherUpdateRequest",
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
