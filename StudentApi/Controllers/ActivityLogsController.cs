using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ActivityLogsController : ControllerBase
{
    private readonly AppDbContext _context;

    public ActivityLogsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetLogs()
    {
        var logs = await _context.ActivityLogs
            .OrderByDescending(x => x.ActionDate)
            .ToListAsync();

        return Ok(logs);
    }
    [HttpPut("mark-all-read")]
public async Task<IActionResult> MarkAllRead()
{
    var logs = await _context.ActivityLogs
        .Where(x => !x.IsRead)
        .ToListAsync();

    foreach (var log in logs)
    {
        log.IsRead = true;
    }

    await _context.SaveChangesAsync();

    return Ok();
}
}