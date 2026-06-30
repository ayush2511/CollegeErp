using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;
using StudentApi.Services;

namespace StudentApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CertificatesController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IWebHostEnvironment _environment;

        private readonly CertificateService _certificateService;

        public CertificatesController(AppDbContext context, IWebHostEnvironment environment, CertificateService certificateService)
        {
            _context = context;
            _environment = environment;
            _certificateService = certificateService;
        }

        [HttpGet("user")]
        public async Task<IActionResult> GetUserCertificates([FromQuery] string email, [FromQuery] string role)
        {
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(role))
            {
                return BadRequest("Email and role are required.");
            }

            if (role.Equals("Student", StringComparison.OrdinalIgnoreCase))
            {
                var student = await _context.Students.FirstOrDefaultAsync(s => s.Email == email);
                if (student == null) return NotFound("Student not found.");

                var certs = await _context.Certificates
                    .Include(c => c.Role)
                    .Where(c => c.UserId == student.Id && c.Role != null && c.Role.RoleName == "Student")
                    .OrderByDescending(c => c.AdminApprovalDate)
                    .ToListAsync();
                return Ok(certs);
            }
            else if (role.Equals("Teacher", StringComparison.OrdinalIgnoreCase))
            {
                var teacher = await _context.Teachers.FirstOrDefaultAsync(t => t.Email == email);
                if (teacher == null) return NotFound("Teacher not found.");

                var certs = await _context.Certificates
                    .Include(c => c.Role)
                    .Where(c => c.UserId == teacher.Id && c.Role != null && c.Role.RoleName == "Teacher")
                    .OrderByDescending(c => c.AdminApprovalDate)
                    .ToListAsync();
                return Ok(certs);
            }
            else if (role.Equals("Admin", StringComparison.OrdinalIgnoreCase))
            {
                // Admin can list all certificates if they request it, or we can support a query parameter to get all.
                var certs = await _context.Certificates
                    .Include(c => c.Role)
                    .OrderByDescending(c => c.AdminApprovalDate)
                    .ToListAsync();
                return Ok(certs);
            }

            return BadRequest("Invalid role specified.");
        }

        [HttpGet("by-user-id/{userId}/{role}")]
        public async Task<IActionResult> GetCertificatesByUserId(int userId, string role)
        {
            var certs = await _context.Certificates
                .Include(c => c.Role)
                .Where(c => c.UserId == userId && c.Role != null &&
                            c.Role.RoleName.ToLower() == role.ToLower())
                .OrderByDescending(c => c.AdminApprovalDate)
                .ToListAsync();
            return Ok(certs);
        }

        [HttpGet("download/{id}")]
        public async Task<IActionResult> DownloadCertificate(int id, [FromQuery] string email, [FromQuery] string role)
        {
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(role))
            {
                return BadRequest("Email and role are required.");
            }

            var certificate = await _context.Certificates
                .Include(c => c.Role)
                .FirstOrDefaultAsync(c => c.Id == id);
            if (certificate == null) return NotFound("Certificate not found.");

            // Access Control: Only the certificate owner and admin can download the certificate.
            bool isAuthorized = false;

            if (role.Equals("Admin", StringComparison.OrdinalIgnoreCase))
            {
                isAuthorized = true;
            }
            else if (role.Equals("Student", StringComparison.OrdinalIgnoreCase))
            {
                var student = await _context.Students.FirstOrDefaultAsync(s => s.Email == email);
                if (student != null && student.Id == certificate.UserId && certificate.Role?.RoleName == "Student")
                {
                    isAuthorized = true;
                }
            }
            else if (role.Equals("Teacher", StringComparison.OrdinalIgnoreCase))
            {
                var teacher = await _context.Teachers.FirstOrDefaultAsync(t => t.Email == email);
                if (teacher != null && teacher.Id == certificate.UserId && certificate.Role?.RoleName == "Teacher")
                {
                    isAuthorized = true;
                }
            }

            if (!isAuthorized)
            {
                return Forbid("You are not authorized to download this certificate.");
            }

            // Path to saved PDF
            var relativePath = certificate.PdfFilePath.TrimStart('/');
            var absolutePath = Path.Combine(_environment.WebRootPath, relativePath);

            if (!System.IO.File.Exists(absolutePath))
            {
                return NotFound("Certificate file not found on server.");
            }

            var fileBytes = await System.IO.File.ReadAllBytesAsync(absolutePath);
            return File(fileBytes, "application/pdf", $"{certificate.CertificateNumber}.pdf");
        }

        [HttpGet("verify/{certNumber}")]
        public async Task<IActionResult> VerifyCertificate(string certNumber)
        {
            var cert = await _context.Certificates
                .Include(c => c.Role)
                .FirstOrDefaultAsync(c => c.CertificateNumber == certNumber);

            string html;

            if (cert == null)
            {
                html = $@"
<!DOCTYPE html>
<html lang=""en"">
<head>
    <meta charset=""UTF-8"">
    <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
    <title>Verification Failed</title>
    <link href=""https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&display=swap"" rel=""stylesheet"">
    <style>
        body {{
            font-family: 'Outfit', sans-serif;
            background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
            color: #f8fafc;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
        }}
        .card {{
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(16px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 24px;
            padding: 40px;
            text-align: center;
            max-width: 480px;
            width: 100%;
            box-shadow: 0 20px 50px rgba(0,0,0,0.5);
            animation: fadeIn 0.8s ease-out;
        }}
        .icon {{
            font-size: 64px;
            color: #ef4444;
            margin-bottom: 20px;
            animation: shake 0.5s ease-in-out;
        }}
        h1 {{
            font-size: 28px;
            font-weight: 800;
            margin: 0 0 10px 0;
            letter-spacing: -0.5px;
        }}
        p {{
            color: #94a3b8;
            font-size: 16px;
            line-height: 1.6;
            margin: 0 0 30px 0;
        }}
        .btn {{
            display: inline-block;
            background: #ef4444;
            color: white;
            text-decoration: none;
            padding: 14px 28px;
            border-radius: 12px;
            font-weight: 600;
            transition: all 0.3s ease;
        }}
        .btn:hover {{
            background: #dc2626;
            transform: translateY(-2px);
            box-shadow: 0 10px 20px rgba(239, 68, 68, 0.3);
        }}
        @keyframes fadeIn {{
            from {{ opacity: 0; transform: translateY(20px); }}
            to {{ opacity: 1; transform: translateY(0); }}
        }}
        @keyframes shake {{
            0%, 100% {{ transform: translateX(0); }}
            25% {{ transform: translateX(-8px); }}
            75% {{ transform: translateX(8px); }}
        }}
    </style>
</head>
<body>
    <div class=""card"">
        <div class=""icon"">❌</div>
        <h1>Verification Failed</h1>
        <p>The certificate number <strong>{certNumber}</strong> is invalid or does not exist in the Metropolitan Institute of Technology database.</p>
        <a href=""/"" class=""btn"">Return to Home</a>
    </div>
</body>
</html>";
            }
            else
            {
                html = $@"
<!DOCTYPE html>
<html lang=""en"">
<head>
    <meta charset=""UTF-8"">
    <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
    <title>Certificate Verified</title>
    <link href=""https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&display=swap"" rel=""stylesheet"">
    <style>
        body {{
            font-family: 'Outfit', sans-serif;
            background: linear-gradient(135deg, #0f172a 0%, #0c4a6e 100%);
            color: #f8fafc;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
        }}
        .card {{
            background: rgba(255, 255, 255, 0.04);
            backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 28px;
            padding: 40px;
            max-width: 640px;
            width: 100%;
            box-shadow: 0 30px 60px rgba(0,0,0,0.6);
            animation: fadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1);
        }}
        .header {{
            text-align: center;
            margin-bottom: 30px;
        }}
        .icon-check {{
            width: 80px;
            height: 80px;
            background: rgba(16, 185, 129, 0.1);
            color: #10b981;
            border-radius: 50%;
            display: flex;
            justify-content: center;
            align-items: center;
            font-size: 38px;
            margin: 0 auto 15px auto;
            border: 2px solid rgba(16, 185, 129, 0.2);
            animation: pulse 2s infinite;
        }}
        h1 {{
            font-size: 28px;
            font-weight: 800;
            margin: 0;
            letter-spacing: -0.5px;
            background: linear-gradient(to right, #38bdf8, #10b981);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }}
        .cert-no {{
            font-size: 14px;
            font-weight: 600;
            color: #0284c7;
            background: rgba(2, 132, 199, 0.1);
            padding: 4px 12px;
            border-radius: 20px;
            display: inline-block;
            margin-top: 10px;
            letter-spacing: 0.5px;
        }}
        .section-title {{
            font-size: 12px;
            font-weight: 800;
            color: #e2e8f0;
            text-transform: uppercase;
            letter-spacing: 1.5px;
            margin-bottom: 12px;
            margin-top: 25px;
            border-left: 3px solid #0284c7;
            padding-left: 10px;
        }}
        .grid {{
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 15px;
        }}
        .item {{
            background: rgba(255, 255, 255, 0.02);
            padding: 12px 16px;
            border-radius: 12px;
            border: 1px solid rgba(255, 255, 255, 0.04);
        }}
        .item-label {{
            font-size: 11px;
            color: #94a3b8;
            font-weight: 600;
            text-transform: uppercase;
        }}
        .item-value {{
            font-size: 15px;
            color: #f1f5f9;
            font-weight: 500;
            margin-top: 4px;
        }}
        .footer {{
            margin-top: 35px;
            text-align: center;
        }}
        .btn {{
            display: inline-block;
            background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
            color: white;
            text-decoration: none;
            padding: 14px 32px;
            border-radius: 14px;
            font-weight: 600;
            transition: all 0.3s ease;
        }}
        .btn:hover {{
            transform: translateY(-2px);
            box-shadow: 0 12px 24px rgba(2, 132, 199, 0.4);
        }}
        @keyframes fadeIn {{
            from {{ opacity: 0; transform: translateY(30px); }}
            to {{ opacity: 1; transform: translateY(0); }}
        }}
        @keyframes pulse {{
            0% {{ box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4); }}
            70% {{ box-shadow: 0 0 0 15px rgba(16, 185, 129, 0); }}
            100% {{ box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }}
        }}
    </style>
</head>
<body>
    <div class=""card"">
        <div class=""header"">
            <div class=""icon-check"">✓</div>
            <h1>Verification Successful</h1>
            <div class=""cert-no"">{cert.CertificateNumber}</div>
        </div>
        
        <div class=""section-title"">User Details</div>
        <div class=""grid"">
            <div class=""item"">
                <div class=""item-label"">Name</div>
                <div class=""item-value"">{cert.UserName}</div>
            </div>
            <div class=""item"">
                <div class=""item-label"">Display ID</div>
                <div class=""item-value"">{cert.UserDisplayId}</div>
            </div>
            <div class=""item"">
                <div class=""item-label"">Role</div>
                <div class=""item-value"">{cert.Role?.RoleName}</div>
            </div>
            <div class=""item"">
                <div class=""item-label"">Course / Dept</div>
                <div class=""item-value"">{cert.CourseOrDepartment}</div>
            </div>
        </div>

        <div class=""section-title"">Request & Review Details</div>
        <div class=""grid"">
            <div class=""item"">
                <div class=""item-label"">Request Type</div>
                <div class=""item-value"">{cert.RequestType}</div>
            </div>
            <div class=""item"">
                <div class=""item-label"">Reviewer Name</div>
                <div class=""item-value"">{cert.DepartmentReviewerName ?? "N/A"}</div>
            </div>
            <div class=""item"" style=""grid-column: span 2;"">
                <div class=""item-label"">Dept Recommendation</div>
                <div class=""item-value"">{cert.DepartmentRecommendation ?? "N/A"}</div>
            </div>
        </div>

        <div class=""section-title"">Final Admin Approval</div>
        <div class=""grid"">
            <div class=""item"">
                <div class=""item-label"">Admin Name</div>
                <div class=""item-value"">{cert.AdminName}</div>
            </div>
            <div class=""item"">
                <div class=""item-label"">Approval Date</div>
                <div class=""item-value"">{cert.AdminApprovalDate.ToLocalTime().ToString("f")}</div>
            </div>
        </div>

        <div class=""footer"">
            <a href=""/"" class=""btn"">Return to Home</a>
        </div>
    </div>
</body>
</html>";
            }

            return Content(html, "text/html");
        }
    }
}
