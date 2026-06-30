using Microsoft.EntityFrameworkCore;
using StudentApi.Models;

namespace StudentApi.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<Student> Students { get; set; }

    public DbSet<User> Users { get; set; }

    public DbSet<Teacher> Teachers { get; set; }

    public DbSet<ActivityLog> ActivityLogs { get; set; }

    public DbSet<DocumentVerification> DocumentVerifications { get; set; }

    public DbSet<StudentUpdateRequest> StudentUpdateRequests { get; set; }

    public DbSet<TeacherUpdateRequest> TeacherUpdateRequests { get; set; }

    public DbSet<Notification> Notifications { get; set; }

    public DbSet<Role> Roles { get; set; }

    public DbSet<Department> Departments { get; set; }

    public DbSet<Course> Courses { get; set; }

    public DbSet<ApprovalCertificate> Certificates { get; set; }

    public async Task<int> GetOrCreateRoleIdAsync(string roleName)
    {
        var normalizedName = roleName.Trim();
        var role = await Roles.FirstOrDefaultAsync(r => r.RoleName == normalizedName);
        if (role == null)
        {
            role = new Role { RoleName = normalizedName };
            Roles.Add(role);
            await SaveChangesAsync();
        }
        return role.Id;
    }

    public async Task<int?> GetOrCreateDepartmentIdAsync(string? departmentName)
    {
        if (string.IsNullOrWhiteSpace(departmentName))
        {
            return null;
        }

        var normalizedName = departmentName.Trim();
        var dept = await Departments.FirstOrDefaultAsync(d => d.DepartmentName == normalizedName);
        if (dept == null)
        {
            dept = new Department { DepartmentName = normalizedName };
            Departments.Add(dept);
            await SaveChangesAsync();
        }
        return dept.Id;
    }

    public async Task<int?> GetOrCreateCourseIdAsync(string? courseName)
    {
        if (string.IsNullOrWhiteSpace(courseName))
        {
            return null;
        }

        var normalizedName = courseName.Trim();
        var course = await Courses.FirstOrDefaultAsync(c => c.CourseName == normalizedName);
        if (course == null)
        {
            course = new Course { CourseName = normalizedName };
            Courses.Add(course);
            await SaveChangesAsync();
        }
        return course.Id;
    }

}