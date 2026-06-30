using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;
using StudentApi.Services;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _context;

    public AdminController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet("pending-stats")]
    public async Task<IActionResult> GetPendingStats()
    {
        var studentUpdates = await _context.StudentUpdateRequests.ToListAsync();
        var teacherUpdates = await _context.TeacherUpdateRequests.ToListAsync();
        var documents = await _context.DocumentVerifications.ToListAsync();

        var allProfile = studentUpdates
            .Select(r => AdminDetailHelper.NormalizeProfileStatus(r.Status))
            .Concat(teacherUpdates.Select(r => AdminDetailHelper.NormalizeProfileStatus(r.Status)))
            .ToList();

        var allAadhaar = documents
            .Select(d => AdminDetailHelper.NormalizeAadhaarStatus(d.Status))
            .ToList();

        var pendingProfile = allProfile.Count(s =>
            s is ProfileUpdateStatuses.PendingAssignment);

        var pendingAadhaar = allAadhaar.Count(s =>
            s is AadhaarStatuses.PendingVerification);

        var assigned = allProfile.Count(s => ProfileUpdateStatuses.AssignedToReviewers.Contains(s))
            + allAadhaar.Count(s =>
                s is AadhaarStatuses.AssignedToReviewer or AadhaarStatuses.UnderReview);

        var waitingFinal = allProfile.Count(s => ProfileUpdateStatuses.WaitingForFinalApproval.Contains(s))
            + allAadhaar.Count(s =>
                s is AadhaarStatuses.RecommendedForApproval or AadhaarStatuses.RecommendedForRejection);

        return Ok(new PendingStatsDto
        {
            TotalPendingRequests = pendingProfile + pendingAadhaar + assigned + waitingFinal,
            PendingAadhaarRequests = pendingAadhaar,
            PendingProfileUpdates = pendingProfile,
            AssignedToReviewers = assigned,
            WaitingForFinalApproval = waitingFinal
        });
    }
}
