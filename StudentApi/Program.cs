using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;
using StudentApi.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddScoped<NotificationService>();
builder.Services.AddScoped<CertificateService>();
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactApp",
        policy =>
        {
            policy.AllowAnyOrigin()
                  .AllowAnyHeader()
                  .AllowAnyMethod();
        });
});

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();

app.UseHttpsRedirection();

app.UseStaticFiles();

app.UseStaticFiles();

app.UseCors("ReactApp");

app.MapControllers();

Console.WriteLine("12345678 => " + BCrypt.Net.BCrypt.HashPassword("12345678"));
Console.WriteLine("123456789 => " + BCrypt.Net.BCrypt.HashPassword("123456789"));
Console.WriteLine("1234567890 => " + BCrypt.Net.BCrypt.HashPassword("1234567890"));

using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    
    // Seed default courses
    var defaultCourses = new[] { "B.Tech", "M.Tech", "BCA", "MCA", "BBA", "MBA" };
    foreach (var courseName in defaultCourses)
    {
        if (!context.Courses.Any(c => c.CourseName == courseName))
        {
            context.Courses.Add(new StudentApi.Models.Course { CourseName = courseName });
        }
    }

    // Seed default departments
    var defaultDepts = new[]
    {
        "CSE", "ECE", "EE", "ME", "CE", "IT", "AI-DS",
        "Computer Applications",
        "Finance", "Marketing", "Human Resources", "Operations",
        "Business Administration"
    };
    foreach (var deptName in defaultDepts)
    {
        if (!context.Departments.Any(d => d.DepartmentName == deptName))
        {
            context.Departments.Add(new StudentApi.Models.Department { DepartmentName = deptName });
        }
    }
    context.SaveChanges();

    // Auto-generate missing certificates for already approved students/teachers
    var certificateService = scope.ServiceProvider.GetRequiredService<CertificateService>();

    // For Students
    var approvedStudents = await context.Students
        .Include(s => s.CourseNavigation)
        .Include(s => s.DepartmentNavigation)
        .Where(s => context.DocumentVerifications.Any(d => d.UserId == s.Id && d.UserRole.ToLower() == "student" && d.Status == AadhaarStatuses.Approved) &&
                    context.StudentUpdateRequests.Any(r => r.StudentId == s.Id && r.Status == ProfileUpdateStatuses.Approved))
        .ToListAsync();

    foreach (var student in approvedStudents)
    {
        var exists = await context.Certificates
            .Include(c => c.Role)
            .AnyAsync(c => c.UserId == student.Id && c.Role != null && c.Role.RoleName == "Student" && c.RequestType == "Aadhaar and Profile Update");

        if (!exists)
        {
            var request = await context.StudentUpdateRequests
                .Where(r => r.StudentId == student.Id && r.Status == ProfileUpdateStatuses.Approved)
                .OrderByDescending(r => r.ReviewedAt)
                .FirstOrDefaultAsync();

            var document = await context.DocumentVerifications
                .FirstOrDefaultAsync(d => d.UserId == student.Id && d.UserRole.ToLower() == "student" && d.Status == AadhaarStatuses.Approved);

            if (request != null && document != null)
            {
                var reviewer = await context.Users.FindAsync(request.AssignedReviewerId);
                var reviewerName = reviewer?.Name;

                try
                {
                    await certificateService.GenerateCertificateAsync(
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
                        adminEmail: "admin@gmail.com",
                        adminRemarks: request.AdminRemark,
                        userPhoto: student.Photo
                    );
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"Error generating missing certificate for student {student.Id}: {ex.Message}");
                }
            }
        }
    }

    // For Teachers
    var approvedTeachers = await context.Teachers
        .Include(t => t.DepartmentNavigation)
        .Where(t => context.DocumentVerifications.Any(d => d.UserId == t.Id && d.UserRole.ToLower() == "teacher" && d.Status == AadhaarStatuses.Approved) &&
                    context.TeacherUpdateRequests.Any(r => r.TeacherId == t.Id && r.Status == ProfileUpdateStatuses.Approved))
        .ToListAsync();

    foreach (var teacher in approvedTeachers)
    {
        var exists = await context.Certificates
            .Include(c => c.Role)
            .AnyAsync(c => c.UserId == teacher.Id && c.Role != null && c.Role.RoleName == "Teacher" && c.RequestType == "Aadhaar and Profile Update");

        if (!exists)
        {
            var request = await context.TeacherUpdateRequests
                .Where(r => r.TeacherId == teacher.Id && r.Status == ProfileUpdateStatuses.Approved)
                .OrderByDescending(r => r.ReviewedAt)
                .FirstOrDefaultAsync();

            var document = await context.DocumentVerifications
                .FirstOrDefaultAsync(d => d.UserId == teacher.Id && d.UserRole.ToLower() == "teacher" && d.Status == AadhaarStatuses.Approved);

            if (request != null && document != null)
            {
                var reviewer = await context.Users.FindAsync(request.AssignedReviewerId);
                var reviewerName = reviewer?.Name;

                try
                {
                    await certificateService.GenerateCertificateAsync(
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
                        adminEmail: "admin@gmail.com",
                        adminRemarks: request.AdminRemark,
                        userPhoto: teacher.Photo
                    );
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"Error generating missing certificate for teacher {teacher.Id}: {ex.Message}");
                }
            }
        }
    }
}

app.Run();
