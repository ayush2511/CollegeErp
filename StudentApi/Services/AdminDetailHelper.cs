using System.Text.Json;
using StudentApi.Models;

namespace StudentApi.Services;

public static class AdminDetailHelper
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public static string NormalizeProfileStatus(string status) =>
        status switch
        {
            "Pending" => ProfileUpdateStatuses.PendingAssignment,
            _ => status
        };

    public static string NormalizeAadhaarStatus(string status) =>
        status switch
        {
            "Pending" => AadhaarStatuses.PendingVerification,
            _ => status
        };

    public static WorkflowInfoDto BuildWorkflowInfo(
        string status,
        int? assignedReviewerId,
        string? assignedReviewerName,
        string? reviewerRemark,
        string? reviewerRecommendation,
        DateTime? departmentReviewedAt)
    {
        return new WorkflowInfoDto
        {
            Status = status,
            AssignedReviewerId = assignedReviewerId,
            AssignedReviewerName = assignedReviewerName,
            ReviewerRemark = reviewerRemark,
            ReviewerRecommendation = reviewerRecommendation,
            DepartmentReviewedAt = departmentReviewedAt
        };
    }

    public static AadhaarInfoDto BuildAadhaarInfo(DocumentVerification? document, User? reviewer = null)
    {
        if (document == null)
        {
            return new AadhaarInfoDto { Status = AadhaarStatuses.NoUpload };
        }

        var status = NormalizeAadhaarStatus(document.Status);

        return new AadhaarInfoDto
        {
            Status = status,
            DocumentId = document.Id,
            DocumentPath = document.DocumentPath,
            AdminRemark = document.AdminRemark,
            UploadedAt = document.UploadedAt,
            ReviewedAt = document.VerifiedAt,
            Workflow = BuildWorkflowInfo(
                status,
                document.AssignedReviewerId,
                reviewer?.Name,
                document.ReviewerRemark,
                document.ReviewerRecommendation,
                document.DepartmentReviewedAt)
        };
    }

    public static ProfileUpdateInfoDto BuildProfileUpdateInfo<T>(
        IEnumerable<T> requests,
        Func<T, string> getStatus,
        Func<T, int> getId,
        Func<T, string> getOldData,
        Func<T, string> getNewData,
        Func<T, DateTime> getRequestedAt,
        Func<T, DateTime?> getReviewedAt,
        Func<T, int?> getAssignedReviewerId,
        Func<T, string?> getReviewerRemark,
        Func<T, string?> getReviewerRecommendation,
        Func<T, DateTime?> getDepartmentReviewedAt,
        Func<int?, User?> getReviewer)
    {
        var requestList = requests.ToList();
        if (requestList.Count == 0)
        {
            return new ProfileUpdateInfoDto { Status = "No Request" };
        }

        var active = requestList
            .OrderByDescending(r =>
            {
                var status = NormalizeProfileStatus(getStatus(r));
                return status is not (ProfileUpdateStatuses.Approved or ProfileUpdateStatuses.Rejected);
            })
            .ThenByDescending(getRequestedAt)
            .First();

        var normalizedStatus = NormalizeProfileStatus(getStatus(active));
        var reviewerId = getAssignedReviewerId(active);
        var reviewer = getReviewer(reviewerId);

        return new ProfileUpdateInfoDto
        {
            Status = normalizedStatus,
            RequestId = getId(active),
            OldData = ParseDataDictionary(getOldData(active)),
            NewData = ParseDataDictionary(getNewData(active)),
            RequestedAt = getRequestedAt(active),
            ReviewedAt = getReviewedAt(active),
            Workflow = BuildWorkflowInfo(
                normalizedStatus,
                reviewerId,
                reviewer?.Name,
                getReviewerRemark(active),
                getReviewerRecommendation(active),
                getDepartmentReviewedAt(active))
        };
    }

    public static List<ActivityEntryDto> BuildLatestActivity(
        DocumentVerification? document,
        IEnumerable<(string Status, DateTime RequestedAt, DateTime? ReviewedAt, DateTime? DepartmentReviewedAt)> profileRequests)
    {
        var activities = new List<ActivityEntryDto>();

        if (document != null)
        {
            var status = NormalizeAadhaarStatus(document.Status);
            if (status == AadhaarStatuses.Approved && document.VerifiedAt.HasValue)
            {
                activities.Add(new ActivityEntryDto { Label = "Aadhaar Approved", Timestamp = document.VerifiedAt.Value });
            }
            else if (status == AadhaarStatuses.Rejected)
            {
                activities.Add(new ActivityEntryDto
                {
                    Label = "Aadhaar Rejected",
                    Timestamp = document.VerifiedAt ?? document.UploadedAt
                });
            }
            else if (status == AadhaarStatuses.RecommendedForApproval && document.DepartmentReviewedAt.HasValue)
            {
                activities.Add(new ActivityEntryDto
                {
                    Label = "Aadhaar Recommended For Approval",
                    Timestamp = document.DepartmentReviewedAt.Value
                });
            }
            else if (status == AadhaarStatuses.RecommendedForRejection && document.DepartmentReviewedAt.HasValue)
            {
                activities.Add(new ActivityEntryDto
                {
                    Label = "Aadhaar Recommended For Rejection",
                    Timestamp = document.DepartmentReviewedAt.Value
                });
            }
            else
            {
                activities.Add(new ActivityEntryDto { Label = $"Aadhaar {status}", Timestamp = document.UploadedAt });
            }
        }

        foreach (var request in profileRequests)
        {
            var status = NormalizeProfileStatus(request.Status);
            if (status == ProfileUpdateStatuses.Approved && request.ReviewedAt.HasValue)
            {
                activities.Add(new ActivityEntryDto { Label = "Profile Update Approved", Timestamp = request.ReviewedAt.Value });
            }
            else if (status == ProfileUpdateStatuses.Rejected && request.ReviewedAt.HasValue)
            {
                activities.Add(new ActivityEntryDto { Label = "Profile Update Rejected", Timestamp = request.ReviewedAt.Value });
            }
            else if (status == ProfileUpdateStatuses.RecommendedForApproval && request.DepartmentReviewedAt.HasValue)
            {
                activities.Add(new ActivityEntryDto
                {
                    Label = "Profile Update Recommended For Approval",
                    Timestamp = request.DepartmentReviewedAt.Value
                });
            }
            else if (status == ProfileUpdateStatuses.RecommendedForRejection && request.DepartmentReviewedAt.HasValue)
            {
                activities.Add(new ActivityEntryDto
                {
                    Label = "Profile Update Recommended For Rejection",
                    Timestamp = request.DepartmentReviewedAt.Value
                });
            }
            else
            {
                activities.Add(new ActivityEntryDto { Label = $"Profile Update {status}", Timestamp = request.RequestedAt });
            }
        }

        return activities.OrderByDescending(a => a.Timestamp).Take(10).ToList();
    }

    public static string GetLastActivityLabel(List<ActivityEntryDto> activities) =>
        activities.Count == 0 ? "No activity" : activities[0].Label;

    public static Dictionary<string, string>? ParseDataDictionary(string json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return null;
        }

        try
        {
            var raw = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(json, JsonOptions);
            if (raw == null)
            {
                return null;
            }

            return raw.ToDictionary(
                pair => FormatFieldName(pair.Key),
                pair => pair.Value.ValueKind switch
                {
                    JsonValueKind.String => pair.Value.GetString() ?? "",
                    JsonValueKind.Number => pair.Value.ToString(),
                    JsonValueKind.True => "true",
                    JsonValueKind.False => "false",
                    JsonValueKind.Null => "",
                    _ => pair.Value.ToString()
                });
        }
        catch
        {
            return null;
        }
    }

    private static string FormatFieldName(string key)
    {
        if (string.IsNullOrWhiteSpace(key))
        {
            return key;
        }

        return char.ToUpper(key[0]) + key[1..];
    }
}
