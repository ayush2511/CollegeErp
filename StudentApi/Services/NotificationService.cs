using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;

namespace StudentApi.Services;

public class NotificationService
{
    private readonly AppDbContext _context;

    public NotificationService(AppDbContext context)
    {
        _context = context;
    }

    public async Task NotifyAdminsAsync(string title, string message, string type, string? entityType = null, int? entityId = null)
    {
        var admins = _context.Users.Include(u => u.Role).Where(u => u.Role.RoleName == "Admin").ToList();
        foreach (var admin in admins)
        {
            _context.Notifications.Add(new Notification
            {
                RecipientEmail = admin.Email,
                RecipientRole = admin.Role.RoleName,
                Title = title,
                Message = message,
                Type = type,
                RelatedEntityType = entityType,
                RelatedEntityId = entityId
            });
        }

        await _context.SaveChangesAsync();
    }

    public async Task NotifyUserAsync(
        string email,
        string role,
        string title,
        string message,
        string type,
        string? entityType = null,
        int? entityId = null)
    {
        _context.Notifications.Add(new Notification
        {
            RecipientEmail = email,
            RecipientRole = role,
            Title = title,
            Message = message,
            Type = type,
            RelatedEntityType = entityType,
            RelatedEntityId = entityId
        });

        await _context.SaveChangesAsync();
    }

    public async Task NotifyDepartmentUsersAsync(
        string department,
        string title,
        string message,
        string type,
        string? entityType = null,
        int? entityId = null)
    {
        var reviewers = _context.Users
            .Include(u => u.Role)
            .Include(u => u.Department)
            .Where(u => u.Role.RoleName == "DepartmentUser" && u.Department != null && u.Department.DepartmentName == department)
            .ToList();

        foreach (var reviewer in reviewers)
        {
            _context.Notifications.Add(new Notification
            {
                RecipientEmail = reviewer.Email,
                RecipientRole = reviewer.Role.RoleName,
                Title = title,
                Message = message,
                Type = type,
                RelatedEntityType = entityType,
                RelatedEntityId = entityId
            });
        }

        await _context.SaveChangesAsync();
    }
}
