using Microsoft.AspNetCore.Http;

namespace StudentApi.Models
{
    public class UploadDocumentRequest
    {
        public IFormFile? Document { get; set; }

        public int UserId { get; set; }

        public string? UserRole { get; set; }
    }
}