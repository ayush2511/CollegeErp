namespace StudentApi.Models;

public static class ProfileUpdateStatuses
{
    public const string PendingAssignment = "Pending Assignment";
    public const string AssignedToReviewer = "Assigned To Reviewer";
    public const string UnderReview = "Under Review";
    public const string RecommendedForApproval = "Recommended For Approval";
    public const string RecommendedForRejection = "Recommended For Rejection";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";

    public static readonly HashSet<string> PendingForAdmin = new(StringComparer.OrdinalIgnoreCase)
    {
        PendingAssignment
    };

    public static readonly HashSet<string> WaitingForFinalApproval = new(StringComparer.OrdinalIgnoreCase)
    {
        RecommendedForApproval,
        RecommendedForRejection
    };

    public static readonly HashSet<string> AssignedToReviewers = new(StringComparer.OrdinalIgnoreCase)
    {
        AssignedToReviewer,
        UnderReview
    };
}

public static class AadhaarStatuses
{
    public const string NoUpload = "No Aadhaar Uploaded";
    public const string PendingVerification = "Pending Verification";
    public const string AssignedToReviewer = "Assigned To Reviewer";
    public const string UnderReview = "Under Review";
    public const string RecommendedForApproval = "Recommended For Approval";
    public const string RecommendedForRejection = "Recommended For Rejection";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";
}
