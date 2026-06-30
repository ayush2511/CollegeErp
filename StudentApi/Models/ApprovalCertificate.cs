using System;
using System.ComponentModel.DataAnnotations.Schema;

namespace StudentApi.Models
{
    public class ApprovalCertificate
    {
        public int Id { get; set; }
        
        public string CertificateNumber { get; set; } = string.Empty;
        
        public int UserId { get; set; }

        [Column("role_id")]
        public int RoleId { get; set; }

        [ForeignKey("RoleId")]
        public Role Role { get; set; } = null!;
        
        public string UserName { get; set; } = string.Empty;
        public string UserDisplayId { get; set; } = string.Empty; // StudentId or TeacherId
        public string CourseOrDepartment { get; set; } = string.Empty;
        
        public string RequestType { get; set; } = string.Empty; // "Profile Update" or "Aadhaar Verification"
        public int RequestId { get; set; }

        public string? DepartmentReviewerName { get; set; }
        public string? DepartmentRecommendation { get; set; }
        public DateTime? DepartmentReviewDate { get; set; }
        public string? ReviewerRemarks { get; set; }
        
        public string AdminName { get; set; } = string.Empty;
        public string FinalAdminDecision { get; set; } = string.Empty; 
        public DateTime AdminApprovalDate { get; set; }
        public string? AdminRemarks { get; set; }
        
        public string PdfFilePath { get; set; } = string.Empty; 

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
