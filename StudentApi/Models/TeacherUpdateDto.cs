namespace StudentApi.Models;

public class TeacherUpdateDto
{
    public int TeacherId { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Department { get; set; } = "";
    public string Subject { get; set; } = "";
    public string Address { get; set; } = "";
    public string? Photo { get; set; }
}
