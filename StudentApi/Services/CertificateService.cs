using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using PdfSharpCore;
using PdfSharpCore.Drawing;
using PdfSharpCore.Pdf;
using StudentApi.Data;
using StudentApi.Models;

namespace StudentApi.Services
{
    public class CertificateService
    {
        private readonly AppDbContext _context;
        private readonly IWebHostEnvironment _environment;

        public CertificateService(AppDbContext context, IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        public async Task<ApprovalCertificate> GenerateCertificateAsync(
            int userId,
            string userRole,
            string userName,
            string userDisplayId,
            string course,
            string department,
            string requestType,
            int requestId,
            string? reviewerName,
            string? reviewerRecommendation,
            DateTime? reviewerDate,
            string? reviewerRemarks,
            string adminEmail,
            string? adminRemarks,
            string? userPhoto = null)
        {
            // 1. Fetch admin details
            var adminUser = await _context.Users.FirstOrDefaultAsync(u => u.Email == adminEmail);
            var adminName = adminUser?.Name ?? "Campus Administrator";
            
            // Resolve Role ID
            var roleId = await _context.GetOrCreateRoleIdAsync(userRole);

            // 2. Generate unique sequential Certificate Number: CERT-YYYYMMDD-XXXX
            var todayStr = DateTime.UtcNow.ToString("yyyyMMdd");
            var prefix = $"CERT-{todayStr}-";
            var count = await _context.Certificates.CountAsync(c => c.CertificateNumber.StartsWith(prefix)) + 1;
            var certNumber = $"{prefix}{count:D4}";

            // 3. Create folder paths
            var certsFolder = Path.Combine(_environment.WebRootPath, "certificates");
            if (!Directory.Exists(certsFolder))
            {
                Directory.CreateDirectory(certsFolder);
            }

            var pdfRelativePath = $"/certificates/{certNumber}.pdf";
            var pdfAbsolutePath = Path.Combine(_environment.WebRootPath, "certificates", $"{certNumber}.pdf");

            // Temp path for user photo (declared outside using-block for cleanup access)
            string? tempPhotoPath = null;

            // 5. Draw PDF using PdfSharpCore
            using (var document = new PdfDocument())
            {
                var page = document.AddPage();
                page.Size = PageSize.A4;
                page.Orientation = PageOrientation.Landscape; // Landscape for certificates!
                var gfx = XGraphics.FromPdfPage(page);

                // Define colors
                var navyColor = XColor.FromArgb(15, 23, 42);     // Slate 900
                var goldColor = XColor.FromArgb(212, 175, 55);   // Gold
                var darkGold = XColor.FromArgb(170, 130, 30);
                var lightGray = XColor.FromArgb(248, 250, 252);  // Slate 50
                var textDark = XColor.FromArgb(51, 65, 85);      // Slate 700
                var textMuted = XColor.FromArgb(100, 116, 139);  // Slate 500

                // Background
                gfx.DrawRectangle(new XSolidBrush(lightGray), 0, 0, page.Width, page.Height);

                // Borders
                var outerPen = new XPen(navyColor, 4);
                gfx.DrawRectangle(outerPen, 20, 20, page.Width - 40, page.Height - 40);

                var innerPen = new XPen(goldColor, 1.5);
                gfx.DrawRectangle(innerPen, 26, 26, page.Width - 52, page.Height - 52);

                // Corner accents (gold lines)
                gfx.DrawLine(new XPen(goldColor, 3), 16, 16, 50, 16);
                gfx.DrawLine(new XPen(goldColor, 3), 16, 16, 16, 50);
                
                gfx.DrawLine(new XPen(goldColor, 3), page.Width - 16, 16, page.Width - 50, 16);
                gfx.DrawLine(new XPen(goldColor, 3), page.Width - 16, 16, page.Width - 16, 50);

                gfx.DrawLine(new XPen(goldColor, 3), 16, page.Height - 16, 50, page.Height - 16);
                gfx.DrawLine(new XPen(goldColor, 3), 16, page.Height - 16, 16, page.Height - 50);

                gfx.DrawLine(new XPen(goldColor, 3), page.Width - 16, page.Height - 16, page.Width - 50, page.Height - 16);
                gfx.DrawLine(new XPen(goldColor, 3), page.Width - 16, page.Height - 16, page.Width - 16, page.Height - 50);

                // Draw logo
                var logoPath = Path.Combine(_environment.WebRootPath, "images", "college_logo.png");
                if (File.Exists(logoPath))
                {
                    try
                    {
                        using (var stream = new FileStream(logoPath, FileMode.Open, FileAccess.Read))
                        {
                            var logoImage = XImage.FromStream(() => stream);
                            gfx.DrawImage(logoImage, 396, 45, 50, 50); // Centered logo
                        }
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"Error drawing logo on PDF: {ex.Message}");
                    }
                }

                // Draw user photo (top-right corner)
                if (!string.IsNullOrWhiteSpace(userPhoto))
                {
                    try
                    {
                        // Strip data-URL prefix if present
                        var base64Data = userPhoto.Contains(',') ? userPhoto.Split(',')[1] : userPhoto;
                        var photoBytes = Convert.FromBase64String(base64Data);
                        tempPhotoPath = Path.Combine(Path.GetTempPath(), $"photo_{certNumber}.jpg");
                        await File.WriteAllBytesAsync(tempPhotoPath, photoBytes);

                        using var photoStream = new FileStream(tempPhotoPath, FileMode.Open, FileAccess.Read);
                        var photoImg = XImage.FromStream(() => photoStream);

                        // Draw a bordered rectangle for the photo (top-right)
                        double photoW = 72, photoH = 80;
                        double photoX = page.Width - 100 - photoW;
                        double photoY = 36;

                        // Gold border rect
                        gfx.DrawRectangle(new XPen(goldColor, 2), photoX - 2, photoY - 2, photoW + 4, photoH + 4);
                        gfx.DrawImage(photoImg, photoX, photoY, photoW, photoH);

                        // Small label below photo
                        var photoLabelFont = new XFont("Arial", 7, XFontStyle.Italic);
                        gfx.DrawString("Profile Photo", photoLabelFont, new XSolidBrush(textMuted),
                            new XRect(photoX, photoY + photoH + 4, photoW, 12), XStringFormats.Center);
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"Error drawing user photo on PDF: {ex.Message}");
                    }
                }

                // Fonts
                var titleFont = new XFont("Times New Roman", 26, XFontStyle.Bold);
                var subtitleFont = new XFont("Arial", 14, XFontStyle.Italic);
                var headerFont = new XFont("Arial", 12, XFontStyle.Bold);
                var bodyBoldFont = new XFont("Arial", 14, XFontStyle.Bold);
                var bodyFont = new XFont("Arial", 11, XFontStyle.Regular);
                var labelFont = new XFont("Arial", 10, XFontStyle.Bold);
                var valueFont = new XFont("Arial", 10, XFontStyle.Regular);
                var footerFont = new XFont("Arial", 8, XFontStyle.Italic);

                // College Title
                var collegeName = "METROPOLITAN INSTITUTE OF TECHNOLOGY";
                gfx.DrawString(collegeName, headerFont, new XSolidBrush(navyColor), 
                    new XRect(0, 105, page.Width, 20), XStringFormats.Center);

                // Certificate Title
                var certTitle = "CERTIFICATE OF APPROVAL";
                gfx.DrawString(certTitle, titleFont, new XSolidBrush(darkGold), 
                    new XRect(0, 130, page.Width, 35), XStringFormats.Center);

                // Certificate Purpose Subtitle
                var certSubtitle = $"This certificate formally validates the approved {requestType.ToLower()} request.";
                gfx.DrawString(certSubtitle, subtitleFont, new XSolidBrush(textMuted), 
                    new XRect(0, 170, page.Width, 20), XStringFormats.Center);

                // Main Details Box
                gfx.DrawString("Awarded To:", labelFont, new XSolidBrush(textMuted), 100, 210);
                gfx.DrawString(userName, bodyBoldFont, new XSolidBrush(navyColor), 100, 230);

                gfx.DrawString("Identifier / ID:", labelFont, new XSolidBrush(textMuted), 300, 210);
                gfx.DrawString(userDisplayId, bodyBoldFont, new XSolidBrush(navyColor), 300, 230);

                string courseLabel = userRole == "Teacher" ? "Subject:" : "Course:";
                gfx.DrawString(courseLabel, labelFont, new XSolidBrush(textMuted), 480, 210);
                gfx.DrawString(course, bodyBoldFont, new XSolidBrush(navyColor), 480, 230);

                gfx.DrawString("Department:", labelFont, new XSolidBrush(textMuted), 640, 210);
                gfx.DrawString(department, bodyBoldFont, new XSolidBrush(navyColor), 640, 230);

                // Divider line
                gfx.DrawLine(new XPen(goldColor, 1), 100, 255, page.Width - 100, 255);

                // Two Column Layout for Department Review and Admin Approval
                var colWidth = (page.Width - 240) / 2; // 301 pt each

                // Column 1: Department Review Details
                var col1X = 100;
                gfx.DrawString("DEPARTMENT REVIEW DETAILS", labelFont, new XSolidBrush(darkGold), col1X, 280);
                gfx.DrawLine(new XPen(darkGold, 0.75), col1X, 285, col1X + colWidth, 285);

                gfx.DrawString("Reviewer Name:", labelFont, new XSolidBrush(textDark), col1X, 305);
                gfx.DrawString(reviewerName ?? "Department Reviewer", valueFont, new XSolidBrush(textDark), col1X + 105, 305);

                gfx.DrawString("Recommendation:", labelFont, new XSolidBrush(textDark), col1X, 325);
                gfx.DrawString(reviewerRecommendation ?? "Approved", valueFont, new XSolidBrush(textDark), col1X + 105, 325);

                gfx.DrawString("Review Date:", labelFont, new XSolidBrush(textDark), col1X, 345);
                gfx.DrawString(reviewerDate?.ToLocalTime().ToString("f") ?? "N/A", valueFont, new XSolidBrush(textDark), col1X + 105, 345);

                // Column 2: Admin Approval Details
                var col2X = 100 + colWidth + 40; // 441
                gfx.DrawString("ADMIN APPROVAL DETAILS", labelFont, new XSolidBrush(darkGold), col2X, 280);
                gfx.DrawLine(new XPen(darkGold, 0.75), col2X, 285, col2X + colWidth, 285);

                gfx.DrawString("Final Decision:", labelFont, new XSolidBrush(textDark), col2X, 305);
                gfx.DrawString("Approved", valueFont, new XSolidBrush(textDark), col2X + 100, 305);

                gfx.DrawString("Approval Date:", labelFont, new XSolidBrush(textDark), col2X, 325);
                gfx.DrawString(DateTime.UtcNow.ToLocalTime().ToString("f"), valueFont, new XSolidBrush(textDark), col2X + 100, 325);

                // Divider line before signatures
                gfx.DrawLine(new XPen(goldColor, 1), 100, 400, page.Width - 100, 400);

                // Draw Digital Seal (Bottom Left)
                var stampColor = XColor.FromArgb(212, 175, 55);   // Gold
                gfx.DrawEllipse(new XPen(stampColor, 2.5), 100, 415, 90, 90);
                gfx.DrawEllipse(new XPen(stampColor, 1.0), 106, 421, 78, 78);
                
                var stampLabelFont = new XFont("Arial", 7, XFontStyle.Bold);
                var stampHeadingFont = new XFont("Arial", 9, XFontStyle.Bold);
                
                gfx.DrawString("OFFICIAL", stampLabelFont, new XSolidBrush(stampColor),
                    new XRect(100, 437, 90, 10), XStringFormats.Center);
                
                gfx.DrawString("APPROVED", stampHeadingFont, new XSolidBrush(navyColor),
                    new XRect(100, 451, 90, 15), XStringFormats.Center);
                
                gfx.DrawString("DIGITAL SEAL", stampLabelFont, new XSolidBrush(stampColor),
                    new XRect(100, 467, 90, 10), XStringFormats.Center);

                gfx.DrawString("OFFICIALLY VERIFIED", footerFont, new XSolidBrush(textMuted), 100, 515);

                // Signatures placeholder (Bottom Right)
                gfx.DrawLine(new XPen(navyColor, 1), page.Width - 250, 480, page.Width - 100, 480);
                gfx.DrawString("CAMPUS REGISTRAR", labelFont, new XSolidBrush(navyColor), 
                    new XRect(page.Width - 250, 485, 150, 20), XStringFormats.Center);
                gfx.DrawString("Authorized Seal & Signatory", footerFont, new XSolidBrush(textMuted), 
                    new XRect(page.Width - 250, 498, 150, 20), XStringFormats.Center);

                // Certificate Number & Verification footer
                gfx.DrawString($"Certificate Number: {certNumber}", labelFont, new XSolidBrush(navyColor), 
                    new XRect(0, 435, page.Width, 20), XStringFormats.Center);
                gfx.DrawString("This is an electronically generated approval certificate. No physical signature is required.", footerFont, new XSolidBrush(textMuted), 
                    new XRect(0, 455, page.Width, 20), XStringFormats.Center);

                // Save PDF to file system
                document.Save(pdfAbsolutePath);
            }

            // Cleanup temp photo file
            if (!string.IsNullOrEmpty(tempPhotoPath) && File.Exists(tempPhotoPath))
            {
                try { File.Delete(tempPhotoPath); } catch { /* ignore */ }
            }

            // 6. Record Certificate in DB
            var certificate = new ApprovalCertificate
            {
                CertificateNumber = certNumber,
                UserId = userId,
                RoleId = roleId,
                UserName = userName,
                UserDisplayId = userDisplayId,
                CourseOrDepartment = userRole == "Teacher" ? $"Dept: {department} / Subject: {course}" : $"Course: {course} / Dept: {department}",
                RequestType = requestType,
                RequestId = requestId,
                DepartmentReviewerName = reviewerName,
                DepartmentRecommendation = reviewerRecommendation,
                DepartmentReviewDate = reviewerDate,
                ReviewerRemarks = reviewerRemarks,
                AdminName = adminName,
                FinalAdminDecision = "Approved",
                AdminApprovalDate = DateTime.UtcNow,
                AdminRemarks = adminRemarks,
                PdfFilePath = pdfRelativePath
            };

            _context.Certificates.Add(certificate);
            await _context.SaveChangesAsync();

            return certificate;
        }
    }
}
