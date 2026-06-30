namespace StudentApi.Models
{
    public class StudentUpdateDto
    {
        public int StudentId { get; set; }

        public string Name { get; set; } = "";

        public string Email { get; set; } = "";

        public string Phone { get; set; } = "";

        public string Course { get; set; } = "";

        public string Department { get; set; } = "";

        public string Semester { get; set; } = "";

        public string Gender { get; set; } = "";

        public string DateOfBirth { get; set; } = "";

        public string Address { get; set; } = "";

        public string? Photo { get; set; }
    }
}