namespace StudentApi.Models;

public class ActivityLog
{
    public int Id { get; set; }

    public string UserEmail { get; set; } = "";

    public string Role { get; set; } = "";

    public string FieldName { get; set; } = "";

    public string OldValue { get; set; } = "";

    public string NewValue { get; set; } = "";

    public DateTime ActionDate { get; set; } = DateTime.Now;

    public bool IsRead { get; set; } = false;
}