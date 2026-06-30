namespace StudentApi.Models
{
    public class DocumentVerification
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public string UserRole { get; set; } = string.Empty;
        public string DocumentPath { get; set; } = string.Empty;
        public string Status { get; set; } = AadhaarStatuses.PendingVerification;
        public string? AdminRemark { get; set; }
        public int? AssignedReviewerId { get; set; }
        public string? ReviewerRemark { get; set; }
        public string? ReviewerRecommendation { get; set; }
        public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
        public DateTime? DepartmentReviewedAt { get; set; }
        public DateTime? VerifiedAt { get; set; }
    }
}
