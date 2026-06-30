namespace StudentApi.Models;

public class CreateDepartmentUserDto
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
}

public class DepartmentUserListItemDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string Role { get; set; } = "DepartmentUser";
}

public class AssignReviewerDto
{
    public int ReviewerId { get; set; }
}

public class ReviewerRecommendationDto
{
    public string Remark { get; set; } = string.Empty;
}

public class PendingStatsDto
{
    public int TotalPendingRequests { get; set; }
    public int PendingAadhaarRequests { get; set; }
    public int PendingProfileUpdates { get; set; }
    public int AssignedToReviewers { get; set; }
    public int WaitingForFinalApproval { get; set; }
}
