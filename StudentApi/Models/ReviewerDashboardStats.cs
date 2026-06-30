namespace StudentApi.Models;

public class ReviewerDashboardStats
{
    public int AssignedToMe { get; set; }

    public int PendingMyReview { get; set; }

    public int Approved { get; set; }

    public int Rejected { get; set; }
}