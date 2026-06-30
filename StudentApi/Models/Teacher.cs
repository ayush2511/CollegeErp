using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StudentApi.Models;

[Table("Teachers")]
public class Teacher
{
    [Key]
    public int Id { get; set; }

    public string TeacherId { get; set; } = "";
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";

    public string Password { get; set; } = "";
    public string Phone { get; set; } = "";

    [Column("department_id")]
    public int? DepartmentId { get; set; }

    [ForeignKey("DepartmentId")]
    public Department? DepartmentNavigation { get; set; }

    [NotMapped]
    public string Department
    {
        get => DepartmentNavigation?.DepartmentName ?? _department;
        set => _department = value;
    }
    private string _department = "";

    public string Subject { get; set; } = "";
    public string Address { get; set; } = "";

    /// <summary>Base64-encoded profile photo (stored without data-URL prefix).</summary>
    public string? Photo { get; set; }
}