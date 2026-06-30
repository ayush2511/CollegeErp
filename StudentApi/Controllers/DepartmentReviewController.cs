using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;
using StudentApi.Services;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DepartmentReviewController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly NotificationService _notifications;

    public DepartmentReviewController(AppDbContext context, NotificationService notifications)
    {
        _context = context;
        _notifications = notifications;
    }

    [HttpGet("pending")]
    public async Task<IActionResult> GetPending([FromQuery] string email)
    {
        var reviewer = GetReviewer(email);
        if (reviewer == null)
        {
            return Unauthorized("Invalid department user.");
        }

        var items = new List<DepartmentReviewItemDto>();

        var studentRequests = await _context.StudentUpdateRequests
            .Where(r =>
                r.AssignedReviewerId == reviewer.Id &&
                (r.Status == ProfileUpdateStatuses.AssignedToReviewer ||
                 r.Status == ProfileUpdateStatuses.UnderReview))
            .ToListAsync();

        foreach (var request in studentRequests)
        {
            var student = await _context.Students.FindAsync(request.StudentId);
            if (student == null || student.Department != reviewer.Department?.DepartmentName)
            {
                continue;
            }

            items.Add(new DepartmentReviewItemDto
            {
                Id = request.Id,
                RequestType = "ProfileUpdate",
                UserRole = "Student",
                UserId = student.Id,
                UserDisplayId = student.StudentId,
                UserName = student.Name,
                UserEmail = student.Email,
                Department = student.Department,
                Status = AdminDetailHelper.NormalizeProfileStatus(request.Status),
                RequestedAt = request.RequestedAt,
                OldData = AdminDetailHelper.ParseDataDictionary(request.OldData),
                NewData = AdminDetailHelper.ParseDataDictionary(request.NewData)
            });
        }

        var teacherRequests = await _context.TeacherUpdateRequests
            .Where(r =>
                r.AssignedReviewerId == reviewer.Id &&
                (r.Status == ProfileUpdateStatuses.AssignedToReviewer ||
                 r.Status == ProfileUpdateStatuses.UnderReview))
            .ToListAsync();

        foreach (var request in teacherRequests)
        {
            var teacher = await _context.Teachers.FindAsync(request.TeacherId);
            if (teacher == null || teacher.Department != reviewer.Department?.DepartmentName)
            {
                continue;
            }

            items.Add(new DepartmentReviewItemDto
            {
                Id = request.Id,
                RequestType = "ProfileUpdate",
                UserRole = "Teacher",
                UserId = teacher.Id,
                UserDisplayId = teacher.TeacherId,
                UserName = teacher.Name,
                UserEmail = teacher.Email,
                Department = teacher.Department,
                Status = AdminDetailHelper.NormalizeProfileStatus(request.Status),
                RequestedAt = request.RequestedAt,
                OldData = AdminDetailHelper.ParseDataDictionary(request.OldData),
                NewData = AdminDetailHelper.ParseDataDictionary(request.NewData)
            });
        }

        var documents = await _context.DocumentVerifications
            .Where(d =>
                d.AssignedReviewerId == reviewer.Id &&
                (d.Status == AadhaarStatuses.AssignedToReviewer ||
                 d.Status == AadhaarStatuses.UnderReview))
            .ToListAsync();

        foreach (var document in documents)
        {
            string? name = null;
            string? userEmail = null;
            string? department = null;
            string? userDisplayId = null;

            if (document.UserRole.Equals("student", StringComparison.OrdinalIgnoreCase))
            {
                var student = await _context.Students.FindAsync(document.UserId);
                name = student?.Name;
                userEmail = student?.Email;
                department = student?.Department;
                userDisplayId = student?.StudentId;
            }
            else if (document.UserRole.Equals("teacher", StringComparison.OrdinalIgnoreCase))
            {
                var teacher = await _context.Teachers.FindAsync(document.UserId);
                name = teacher?.Name;
                userEmail = teacher?.Email;
                department = teacher?.Department;
                userDisplayId = teacher?.TeacherId;
            }

            if (department != reviewer.Department?.DepartmentName)
            {
                continue;
            }

            items.Add(new DepartmentReviewItemDto
            {
                Id = document.Id,
                RequestType = "Aadhaar",
                UserRole = document.UserRole,
                UserId = document.UserId,
                UserDisplayId = userDisplayId ?? "",
                UserName = name ?? "Unknown",
                UserEmail = userEmail ?? "",
                Department = department ?? "",
                Status = AdminDetailHelper.NormalizeAadhaarStatus(document.Status),
                RequestedAt = document.UploadedAt,
                DocumentPath = document.DocumentPath
            });
        }

        return Ok(items.OrderByDescending(i => i.RequestedAt));
    }

    [HttpPut("profile/student/{id}/start-review")]
    public async Task<IActionResult> StartStudentProfileReview(int id, [FromQuery] string email)
    {
        var reviewer = GetReviewer(email);
        if (reviewer == null) return Unauthorized();

        var request = await _context.StudentUpdateRequests.FindAsync(id);
        if (request == null || request.AssignedReviewerId != reviewer.Id)
        {
            return NotFound();
        }

        request.Status = ProfileUpdateStatuses.UnderReview;
        await _context.SaveChangesAsync();
        return Ok(request);
    }

    [HttpPut("profile/teacher/{id}/start-review")]
    public async Task<IActionResult> StartTeacherProfileReview(int id, [FromQuery] string email)
    {
        var reviewer = GetReviewer(email);
        if (reviewer == null) return Unauthorized();

        var request = await _context.TeacherUpdateRequests.FindAsync(id);
        if (request == null || request.AssignedReviewerId != reviewer.Id)
        {
            return NotFound();
        }

        request.Status = ProfileUpdateStatuses.UnderReview;
        await _context.SaveChangesAsync();
        return Ok(request);
    }

    [HttpPut("profile/student/{id}/recommend-approval")]
    public async Task<IActionResult> RecommendStudentProfileApproval(int id, [FromQuery] string email, [FromBody] ReviewerRecommendationDto dto)
    {
        return await RecommendStudentProfile(id, email, ProfileUpdateStatuses.RecommendedForApproval, "Approve", dto.Remark);
    }

    [HttpPut("profile/student/{id}/recommend-rejection")]
    public async Task<IActionResult> RecommendStudentProfileRejection(int id, [FromQuery] string email, [FromBody] ReviewerRecommendationDto dto)
    {
        return await RecommendStudentProfile(id, email, ProfileUpdateStatuses.RecommendedForRejection, "Reject", dto.Remark);
    }

    [HttpPut("profile/teacher/{id}/recommend-approval")]
    public async Task<IActionResult> RecommendTeacherProfileApproval(int id, [FromQuery] string email, [FromBody] ReviewerRecommendationDto dto)
    {
        return await RecommendTeacherProfile(id, email, ProfileUpdateStatuses.RecommendedForApproval, "Approve", dto.Remark);
    }

    [HttpPut("profile/teacher/{id}/recommend-rejection")]
    public async Task<IActionResult> RecommendTeacherProfileRejection(int id, [FromQuery] string email, [FromBody] ReviewerRecommendationDto dto)
    {
        return await RecommendTeacherProfile(id, email, ProfileUpdateStatuses.RecommendedForRejection, "Reject", dto.Remark);
    }

    [HttpPut("aadhaar/{id}/start-review")]
    public async Task<IActionResult> StartAadhaarReview(int id, [FromQuery] string email)
    {
        var reviewer = GetReviewer(email);
        if (reviewer == null) return Unauthorized();

        var document = await _context.DocumentVerifications.FindAsync(id);
        if (document == null || document.AssignedReviewerId != reviewer.Id)
        {
            return NotFound();
        }

        document.Status = AadhaarStatuses.UnderReview;
        await _context.SaveChangesAsync();
        return Ok(document);
    }

    [HttpPut("aadhaar/{id}/recommend-approval")]
    public async Task<IActionResult> RecommendAadhaarApproval(int id, [FromQuery] string email, [FromBody] ReviewerRecommendationDto dto)
    {
        return await RecommendAadhaar(id, email, AadhaarStatuses.RecommendedForApproval, "Approve", dto.Remark);
    }

    [HttpPut("aadhaar/{id}/recommend-rejection")]
    public async Task<IActionResult> RecommendAadhaarRejection(int id, [FromQuery] string email, [FromBody] ReviewerRecommendationDto dto)
    {
        return await RecommendAadhaar(id, email, AadhaarStatuses.RecommendedForRejection, "Reject", dto.Remark);
    }

    private async Task<IActionResult> RecommendStudentProfile(
        int id, string email, string status, string recommendation, string remark)
    {
        var reviewer = GetReviewer(email);
        if (reviewer == null) return Unauthorized();

        var request = await _context.StudentUpdateRequests.FindAsync(id);
        if (request == null || request.AssignedReviewerId != reviewer.Id)
        {
            return NotFound();
        }

        var student = await _context.Students.FindAsync(request.StudentId);
        if (student == null || student.Department != reviewer.Department?.DepartmentName)
        {
            return Forbid();
        }

        request.Status = status;
        request.ReviewerRemark = remark;
        request.ReviewerRecommendation = recommendation;
        request.DepartmentReviewedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        await _notifications.NotifyAdminsAsync(
            "Reviewer submitted recommendation",
            $"{reviewer.Name} recommended {recommendation.ToLower()} for student profile update from {student.Name}.",
            "ReviewerRecommendation",
            "StudentUpdateRequest",
            request.Id);

        return Ok(request);
    }

    private async Task<IActionResult> RecommendTeacherProfile(
        int id, string email, string status, string recommendation, string remark)
    {
        var reviewer = GetReviewer(email);
        if (reviewer == null) return Unauthorized();

        var request = await _context.TeacherUpdateRequests.FindAsync(id);
        if (request == null || request.AssignedReviewerId != reviewer.Id)
        {
            return NotFound();
        }

        var teacher = await _context.Teachers.FindAsync(request.TeacherId);
        if (teacher == null || teacher.Department != reviewer.Department?.DepartmentName)
        {
            return Forbid();
        }

        request.Status = status;
        request.ReviewerRemark = remark;
        request.ReviewerRecommendation = recommendation;
        request.DepartmentReviewedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        await _notifications.NotifyAdminsAsync(
            "Reviewer submitted recommendation",
            $"{reviewer.Name} recommended {recommendation.ToLower()} for teacher profile update from {teacher.Name}.",
            "ReviewerRecommendation",
            "TeacherUpdateRequest",
            request.Id);

        return Ok(request);
    }

    private async Task<IActionResult> RecommendAadhaar(
        int id, string email, string status, string recommendation, string remark)
    {
        var reviewer = GetReviewer(email);
        if (reviewer == null) return Unauthorized();

        var document = await _context.DocumentVerifications.FindAsync(id);
        if (document == null || document.AssignedReviewerId != reviewer.Id)
        {
            return NotFound();
        }

        document.Status = status;
        document.ReviewerRemark = remark;
        document.ReviewerRecommendation = recommendation;
        document.DepartmentReviewedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        await _notifications.NotifyAdminsAsync(
            "Reviewer submitted recommendation",
            $"{reviewer.Name} recommended {recommendation.ToLower()} for an Aadhaar verification request.",
            "ReviewerRecommendation",
            "DocumentVerification",
            document.Id);

        return Ok(document);
    }

    [HttpGet("stats")]
public async Task<ActionResult<ReviewerDashboardStats>> GetStats(
    [FromQuery] string email)
{
    var reviewer = await _context.Users
        .FirstOrDefaultAsync(x => x.Email == email);

    if (reviewer == null)
        return NotFound("Reviewer not found.");

    // Count Student Profile Updates
    var studentProfileCount = await _context.StudentUpdateRequests
        .CountAsync(x => x.AssignedReviewerId == reviewer.Id);
    
    var studentPendingCount = await _context.StudentUpdateRequests
        .CountAsync(x => x.AssignedReviewerId == reviewer.Id && x.ReviewerRecommendation == null);
    
    var studentApprovalCount = await _context.StudentUpdateRequests
        .CountAsync(x => x.AssignedReviewerId == reviewer.Id && x.ReviewerRecommendation == "Approve");
    
    var studentRejectionCount = await _context.StudentUpdateRequests
        .CountAsync(x => x.AssignedReviewerId == reviewer.Id && x.ReviewerRecommendation == "Reject");

    // Count Teacher Profile Updates
    var teacherProfileCount = await _context.TeacherUpdateRequests
        .CountAsync(x => x.AssignedReviewerId == reviewer.Id);
    
    var teacherPendingCount = await _context.TeacherUpdateRequests
        .CountAsync(x => x.AssignedReviewerId == reviewer.Id && x.ReviewerRecommendation == null);
    
    var teacherApprovalCount = await _context.TeacherUpdateRequests
        .CountAsync(x => x.AssignedReviewerId == reviewer.Id && x.ReviewerRecommendation == "Approve");
    
    var teacherRejectionCount = await _context.TeacherUpdateRequests
        .CountAsync(x => x.AssignedReviewerId == reviewer.Id && x.ReviewerRecommendation == "Reject");

    // Count Aadhaar Documents
    var aadhaarQuery = _context.DocumentVerifications
        .Where(x => x.AssignedReviewerId == reviewer.Id);

    var aadhaarCount = await aadhaarQuery.CountAsync();
    
    var aadhaarPendingCount = await aadhaarQuery
        .CountAsync(x => x.ReviewerRecommendation == null);
    
    var aadhaarApprovalCount = await aadhaarQuery
        .CountAsync(x => x.ReviewerRecommendation == "Approve");
    
    var aadhaarRejectionCount = await aadhaarQuery
        .CountAsync(x => x.ReviewerRecommendation == "Reject");

    // Aggregate stats
    var stats = new ReviewerDashboardStats
    {
        AssignedToMe = studentProfileCount + teacherProfileCount + aadhaarCount,
        
        PendingMyReview = studentPendingCount + teacherPendingCount + aadhaarPendingCount,
        
        Approved = studentApprovalCount + teacherApprovalCount + aadhaarApprovalCount,
        
        Rejected = studentRejectionCount + teacherRejectionCount + aadhaarRejectionCount
    };

    return Ok(stats);
}

[HttpGet("history")]
public async Task<IActionResult> GetHistory(
    [FromQuery] string email)
{
    var reviewer = await _context.Users
        .FirstOrDefaultAsync(x => x.Email == email);

    if (reviewer == null)
        return NotFound();

    var items = new List<dynamic>();

    // Get Aadhaar document history
    var aadhaarHistory = await _context.DocumentVerifications
        .Where(x => x.AssignedReviewerId == reviewer.Id
            && x.ReviewerRecommendation != null)
        .OrderByDescending(x => x.DepartmentReviewedAt)
        .ToListAsync();

    foreach (var doc in aadhaarHistory)
    {
        string? userName = null;
        string? userEmail = null;
        string? department = null;

        if (doc.UserRole.Equals("student", StringComparison.OrdinalIgnoreCase))
        {
            var student = await _context.Students.FindAsync(doc.UserId);
            userName = student?.Name;
            userEmail = student?.Email;
            department = student?.Department;
        }
        else if (doc.UserRole.Equals("teacher", StringComparison.OrdinalIgnoreCase))
        {
            var teacher = await _context.Teachers.FindAsync(doc.UserId);
            userName = teacher?.Name;
            userEmail = teacher?.Email;
            department = teacher?.Department;
        }

        items.Add(new
        {
            Id = doc.Id,
            UserId = doc.UserId,
            UserName = userName ?? "Unknown",
            Email = userEmail ?? "",
            StudentName = userName ?? "Unknown",
            UserEmail = userEmail ?? "",
            Department = department ?? "",
            RequestType = "Aadhaar",
            Status = AdminDetailHelper.NormalizeAadhaarStatus(doc.Status),
            AdminStatus = AdminDetailHelper.NormalizeAadhaarStatus(doc.Status),
            ReviewerRemark = doc.ReviewerRemark,
            ReviewerRecommendation = doc.ReviewerRecommendation,
            UploadedAt = doc.UploadedAt,
            RequestedAt = doc.UploadedAt,
            DepartmentReviewedAt = doc.DepartmentReviewedAt,
            DocumentPath = doc.DocumentPath
        });
    }

    // Get Student profile update history
    var studentProfileHistory = await _context.StudentUpdateRequests
        .Where(x => x.AssignedReviewerId == reviewer.Id
            && x.ReviewerRecommendation != null)
        .OrderByDescending(x => x.DepartmentReviewedAt)
        .ToListAsync();

    foreach (var request in studentProfileHistory)
    {
        var student = await _context.Students.FindAsync(request.StudentId);
        if (student == null)
            continue;

        items.Add(new
        {
            Id = request.Id,
            UserId = student.Id,
            UserName = student.Name,
            Email = student.Email,
            StudentName = student.Name,
            UserEmail = student.Email,
            Department = student.Department,
            RequestType = "ProfileUpdate",
            Status = AdminDetailHelper.NormalizeProfileStatus(request.Status),
            AdminStatus = AdminDetailHelper.NormalizeProfileStatus(request.Status),
            ReviewerRemark = request.ReviewerRemark,
            ReviewerRecommendation = request.ReviewerRecommendation,
            UploadedAt = request.RequestedAt,
            RequestedAt = request.RequestedAt,
            DepartmentReviewedAt = request.DepartmentReviewedAt,
            OldData = AdminDetailHelper.ParseDataDictionary(request.OldData),
            NewData = AdminDetailHelper.ParseDataDictionary(request.NewData)
        });
    }

    // Get Teacher profile update history
    var teacherProfileHistory = await _context.TeacherUpdateRequests
        .Where(x => x.AssignedReviewerId == reviewer.Id
            && x.ReviewerRecommendation != null)
        .OrderByDescending(x => x.DepartmentReviewedAt)
        .ToListAsync();

    foreach (var request in teacherProfileHistory)
    {
        var teacher = await _context.Teachers.FindAsync(request.TeacherId);
        if (teacher == null)
            continue;

        items.Add(new
        {
            Id = request.Id,
            UserId = teacher.Id,
            UserName = teacher.Name,
            Email = teacher.Email,
            StudentName = teacher.Name,
            UserEmail = teacher.Email,
            Department = teacher.Department,
            RequestType = "ProfileUpdate",
            Status = AdminDetailHelper.NormalizeProfileStatus(request.Status),
            AdminStatus = AdminDetailHelper.NormalizeProfileStatus(request.Status),
            ReviewerRemark = request.ReviewerRemark,
            ReviewerRecommendation = request.ReviewerRecommendation,
            UploadedAt = request.RequestedAt,
            RequestedAt = request.RequestedAt,
            DepartmentReviewedAt = request.DepartmentReviewedAt,
            OldData = AdminDetailHelper.ParseDataDictionary(request.OldData),
            NewData = AdminDetailHelper.ParseDataDictionary(request.NewData)
        });
    }

    return Ok(items.OrderByDescending(x => x.DepartmentReviewedAt));
}

    private User? GetReviewer(string email) =>
        _context.Users
            .Include(u => u.Role)
            .Include(u => u.Department)
            .FirstOrDefault(u => u.Email == email && u.Role.RoleName == "DepartmentUser");
}
