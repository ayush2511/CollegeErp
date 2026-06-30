using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StudentApi.Models;

[Table("Students")]
public class Student
{
    [Key]
    public int Id { get; set; }

    public string StudentId { get; set; } = "";
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
    public string Phone { get; set; } = "";

    [Column("course_id")]
    public int? CourseId { get; set; }

    [ForeignKey("CourseId")]
    public Course? CourseNavigation { get; set; }

    [NotMapped]
    public string Course
    {
        get => CourseNavigation?.CourseName ?? _course;
        set => _course = value;
    }
    private string _course = "";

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

    public string Semester { get; set; } = "";
    public string Gender { get; set; } = "";
    public string DateOfBirth { get; set; } = "";
    public string Address { get; set; } = "";

    /// <summary>Base64-encoded profile photo (stored without data-URL prefix).</summary>
    public string? Photo { get; set; }
}