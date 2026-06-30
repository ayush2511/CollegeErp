using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;
using StudentApi.Services;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NotificationsController : ControllerBase
{
    private readonly AppDbContext _context;

    public NotificationsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet("{email}")]
    public async Task<IActionResult> GetForUser(string email)
    {
        var notifications = await _context.Notifications
            .Where(n => n.RecipientEmail == email)
            .OrderByDescending(n => n.CreatedAt)
            .Take(50)
            .ToListAsync();

        return Ok(notifications);
    }

    [HttpPut("mark-all-read/{email}")]
    public async Task<IActionResult> MarkAllRead(string email)
    {
        var notifications = await _context.Notifications
            .Where(n => n.RecipientEmail == email && !n.IsRead)
            .ToListAsync();

        foreach (var notification in notifications)
        {
            notification.IsRead = true;
        }

        await _context.SaveChangesAsync();
        return Ok(new { message = "Notifications marked as read" });
    }
}
