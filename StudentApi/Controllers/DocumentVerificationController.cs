using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;
using StudentApi.Services;

namespace StudentApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DocumentVerificationController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IWebHostEnvironment _environment;
        private readonly NotificationService _notifications;

        private readonly CertificateService _certificateService;

        public DocumentVerificationController(
            AppDbContext context,
            IWebHostEnvironment environment,
            NotificationService notifications,
            CertificateService certificateService)
        {
            _context = context;
            _environment = environment;
            _notifications = notifications;
            _certificateService = certificateService;
        }

        [HttpPost("upload")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadDocument([FromForm] UploadDocumentRequest request)
        {
            var document = request.Document;
            var userId = request.UserId;
            var userRole = request.UserRole;

            if (document == null || document.Length == 0)
                return BadRequest("No file uploaded.");

            if (string.IsNullOrWhiteSpace(userRole))
                return BadRequest("User role is required.");

            var uploadsFolder = Path.Combine(_environment.WebRootPath, "uploads", "documents");
            if (!Directory.Exists(uploadsFolder))
                Directory.CreateDirectory(uploadsFolder);

            var fileName = $"{userRole}_{userId}_{DateTime.UtcNow.Ticks}{Path.GetExtension(document.FileName)}";
            var filePath = Path.Combine(uploadsFolder, fileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await document.CopyToAsync(stream);
            }

            var existing = _context.DocumentVerifications
                .FirstOrDefault(x => x.UserId == userId && x.UserRole == userRole);

            if (existing != null)
            {
                existing.DocumentPath = $"/uploads/documents/{fileName}";
                existing.Status = AadhaarStatuses.PendingVerification;
                existing.AdminRemark = null;
                existing.AssignedReviewerId = null;
                existing.ReviewerRemark = null;
                existing.ReviewerRecommendation = null;
                existing.DepartmentReviewedAt = null;
                existing.UploadedAt = DateTime.UtcNow;
                existing.VerifiedAt = null;
            }
            else
            {
                _context.DocumentVerifications.Add(new DocumentVerification
                {
                    UserId = userId,
                    UserRole = userRole,
                    DocumentPath = $"/uploads/documents/{fileName}",
                    Status = AadhaarStatuses.PendingVerification
                });
            }

            await _context.SaveChangesAsync();

            var saved = existing ?? _context.DocumentVerifications
                .First(x => x.UserId == userId && x.UserRole == userRole);

            string userName = "User";
            if (userRole.Equals("student", StringComparison.OrdinalIgnoreCase))
            {
                var student = await _context.Students.FindAsync(userId);
                userName = student?.Name ?? userName;
            }
            else if (userRole.Equals("teacher", StringComparison.OrdinalIgnoreCase))
            {
                var teacher = await _context.Teachers.FindAsync(userId);
                userName = teacher?.Name ?? userName;
            }

            await _notifications.NotifyAdminsAsync(
                "Aadhaar uploaded",
                $"{userName} uploaded an Aadhaar document for verification.",
                "AadhaarUploaded",
                "DocumentVerification",
                saved.Id);

            return Ok(saved);
        }

        [HttpGet]
        public IActionResult GetAll()
        {
            return Ok(_context.DocumentVerifications.ToList());
        }

        [HttpPut("assign/{id}")]
        public async Task<IActionResult> Assign(int id, [FromBody] AssignReviewerDto dto)
        {
            var document = await _context.DocumentVerifications.FindAsync(id);
            if (document == null)
            {
                return NotFound();
            }

            string department = "";
            string userName = "";
            string userEmail = "";
            string userRoleLabel = "";

            if (document.UserRole.Equals("student", StringComparison.OrdinalIgnoreCase))
            {
                var student = await _context.Students
                    .Include(s => s.DepartmentNavigation)
                    .FirstOrDefaultAsync(s => s.Id == document.UserId);
                if (student == null) return NotFound("Student not found.");
                department = student.Department;
                userName = student.Name;
                userEmail = student.Email;
                userRoleLabel = "Student";
            }
            else
            {
                var teacher = await _context.Teachers
                    .Include(t => t.DepartmentNavigation)
                    .FirstOrDefaultAsync(t => t.Id == document.UserId);
                if (teacher == null) return NotFound("Teacher not found.");
                department = teacher.Department;
                userName = teacher.Name;
                userEmail = teacher.Email;
                userRoleLabel = "Teacher";
            }

            var reviewer = await _context.Users
                .Include(u => u.Role)
                .Include(u => u.Department)
                .FirstOrDefaultAsync(u => u.Id == dto.ReviewerId);
            if (reviewer == null || reviewer.Role.RoleName != "DepartmentUser" || reviewer.Department?.DepartmentName != department)
            {
                return BadRequest("Invalid department reviewer.");
            }

            document.AssignedReviewerId = reviewer.Id;
            document.Status = AadhaarStatuses.AssignedToReviewer;
            document.ReviewerRemark = null;
            document.ReviewerRecommendation = null;
            document.DepartmentReviewedAt = null;
            await _context.SaveChangesAsync();

            await _notifications.NotifyUserAsync(
                reviewer.Email,
                reviewer.Role.RoleName,
                "New Aadhaar assigned",
                $"An Aadhaar verification request from {userName} has been assigned to you.",
                "AadhaarAssigned",
                "DocumentVerification",
                document.Id);

            if (!string.IsNullOrWhiteSpace(userEmail))
            {
                await _notifications.NotifyUserAsync(
                    userEmail,
                    userRoleLabel,
                    "Aadhaar assigned to reviewer",
                    $"Your Aadhaar verification was assigned to {reviewer.Name}.",
                    "AadhaarAssigned",
                    "DocumentVerification",
                    document.Id);
            }

            return Ok(document);
        }

        [HttpPut("approve/{id}")]
        public async Task<IActionResult> Approve(int id, [FromBody] AdminApprovalDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.AdminEmail))
            {
                return BadRequest("Admin email is required.");
            }

            var document = await _context.DocumentVerifications.FindAsync(id);
            if (document == null)
                return NotFound();

            if (document.Status != AadhaarStatuses.RecommendedForApproval)
                return BadRequest("Aadhaar must be recommended for approval before final approval.");

            document.Status = AadhaarStatuses.Approved;
            document.VerifiedAt = DateTime.UtcNow;
            document.AdminRemark = dto.Remark;

            await _context.SaveChangesAsync();

            // Check if Profile Update is also approved for this user
            if (document.UserRole.Equals("student", StringComparison.OrdinalIgnoreCase))
            {
                var profileApproved = await _context.StudentUpdateRequests.FirstOrDefaultAsync(r =>
                    r.StudentId == document.UserId &&
                    r.Status == ProfileUpdateStatuses.Approved);

                if (profileApproved != null)
                {
                    var exists = await _context.Certificates
                        .Include(c => c.Role)
                        .AnyAsync(c =>
                            c.UserId == document.UserId &&
                            c.Role.RoleName == "Student" &&
                            c.RequestType == "Aadhaar and Profile Update");

                    if (!exists)
                    {
                        var student = await _context.Students
                            .Include(s => s.CourseNavigation)
                            .Include(s => s.DepartmentNavigation)
                            .FirstOrDefaultAsync(s => s.Id == document.UserId);
                        if (student != null)
                        {
                            var reviewer = await _context.Users.FindAsync(document.AssignedReviewerId);
                            var reviewerName = reviewer?.Name;

                             await _certificateService.GenerateCertificateAsync(
                                userId: document.UserId,
                                userRole: "Student",
                                userName: student.Name,
                                userDisplayId: student.StudentId,
                                course: student.Course,
                                department: student.Department,
                                requestType: "Aadhaar and Profile Update",
                                requestId: document.Id,
                                reviewerName: reviewerName,
                                reviewerRecommendation: document.ReviewerRecommendation,
                                reviewerDate: document.DepartmentReviewedAt,
                                reviewerRemarks: document.ReviewerRemark,
                                adminEmail: dto.AdminEmail,
                                adminRemarks: dto.Remark,
                                userPhoto: student.Photo
                            );
                        }
                    }
                }
            }
            else if (document.UserRole.Equals("teacher", StringComparison.OrdinalIgnoreCase))
            {
                var profileApproved = await _context.TeacherUpdateRequests.FirstOrDefaultAsync(r =>
                    r.TeacherId == document.UserId &&
                    r.Status == ProfileUpdateStatuses.Approved);

                if (profileApproved != null)
                {
                    var exists = await _context.Certificates
                        .Include(c => c.Role)
                        .AnyAsync(c =>
                            c.UserId == document.UserId &&
                            c.Role.RoleName == "Teacher" &&
                            c.RequestType == "Aadhaar and Profile Update");

                    if (!exists)
                    {
                        var teacher = await _context.Teachers
                            .Include(t => t.DepartmentNavigation)
                            .FirstOrDefaultAsync(t => t.Id == document.UserId);
                        if (teacher != null)
                        {
                            var reviewer = await _context.Users.FindAsync(document.AssignedReviewerId);
                            var reviewerName = reviewer?.Name;

                             await _certificateService.GenerateCertificateAsync(
                                userId: document.UserId,
                                userRole: "Teacher",
                                userName: teacher.Name,
                                userDisplayId: teacher.TeacherId,
                                course: teacher.Subject,
                                department: teacher.Department,
                                requestType: "Aadhaar and Profile Update",
                                requestId: document.Id,
                                reviewerName: reviewerName,
                                reviewerRecommendation: document.ReviewerRecommendation,
                                reviewerDate: document.DepartmentReviewedAt,
                                reviewerRemarks: document.ReviewerRemark,
                                adminEmail: dto.AdminEmail,
                                adminRemarks: dto.Remark,
                                userPhoto: teacher.Photo
                            );
                        }
                    }
                }
            }

            await NotifyAadhaarUser(document, "Aadhaar approved", "Your Aadhaar verification has been approved.", "AadhaarApproved");

            return Ok(document);
        }

        [HttpPut("reject/{id}")]
        public async Task<IActionResult> Reject(int id, [FromBody] RejectRequest request)
        {
            var document = await _context.DocumentVerifications.FindAsync(id);
            if (document == null)
                return NotFound();

            var status = AdminDetailHelper.NormalizeAadhaarStatus(document.Status);
            if (status != AadhaarStatuses.RecommendedForRejection &&
                status != AadhaarStatuses.RecommendedForApproval &&
                status != AadhaarStatuses.PendingVerification)
            {
                return BadRequest("Aadhaar cannot be rejected in its current state.");
            }

            document.Status = AadhaarStatuses.Rejected;
            document.AdminRemark = request.Remark;
            document.VerifiedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            await NotifyAadhaarUser(document, "Aadhaar rejected", "Your Aadhaar verification has been rejected.", "AadhaarRejected");

            return Ok(document);
        }

        [HttpGet("user/{userId}/{role}")]
        public IActionResult GetUserStatus(int userId, string role)
        {
            var document = _context.DocumentVerifications
                .FirstOrDefault(x => x.UserId == userId && x.UserRole.ToLower() == role.ToLower());

            if (document == null)
                return NotFound();

            return Ok(document);
        }

        private async Task NotifyAadhaarUser(DocumentVerification document, string title, string message, string type)
        {
            if (document.UserRole.Equals("student", StringComparison.OrdinalIgnoreCase))
            {
                var student = await _context.Students.FindAsync(document.UserId);
                if (student != null)
                {
                    await _notifications.NotifyUserAsync(student.Email, "Student", title, message, type, "DocumentVerification", document.Id);
                }
            }
            else if (document.UserRole.Equals("teacher", StringComparison.OrdinalIgnoreCase))
            {
                var teacher = await _context.Teachers.FindAsync(document.UserId);
                if (teacher != null)
                {
                    await _notifications.NotifyUserAsync(teacher.Email, "Teacher", title, message, type, "DocumentVerification", document.Id);
                }
            }
        }
    }
}
