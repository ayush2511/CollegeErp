namespace StudentApi.Models
{
    public class StudentUpdateRequest
    {
        public int Id { get; set; }
        public int StudentId { get; set; }
        public string OldData { get; set; } = string.Empty;
        public string NewData { get; set; } = string.Empty;
        public string Status { get; set; } = ProfileUpdateStatuses.PendingAssignment;
        public string? AdminRemark { get; set; }
        public int? AssignedReviewerId { get; set; }
        public string? ReviewerRemark { get; set; }
        public string? ReviewerRecommendation { get; set; }
        public DateTime RequestedAt { get; set; } = DateTime.UtcNow;
        public DateTime? DepartmentReviewedAt { get; set; }
        public DateTime? ReviewedAt { get; set; }
    }
}
