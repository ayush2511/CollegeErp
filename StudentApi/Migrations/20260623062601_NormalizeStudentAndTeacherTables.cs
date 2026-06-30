using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace StudentApi.Migrations
{
    /// <inheritdoc />
    public partial class NormalizeStudentAndTeacherTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. Create lookup table for courses first
            migrationBuilder.CreateTable(
                name: "courses",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    course_name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_courses", x => x.id);
                });

            // Add unique constraint to course_name
            migrationBuilder.Sql("ALTER TABLE courses ADD CONSTRAINT UQ_courses_course_name UNIQUE (course_name);");

            // 2. Add temporary nullable role_id and department_id columns
            migrationBuilder.AddColumn<int>(
                name: "department_id",
                table: "Teachers",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "course_id",
                table: "Students",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "department_id",
                table: "Students",
                type: "integer",
                nullable: true);

            // 3. Populate courses from Students
            migrationBuilder.Sql(@"
                INSERT INTO courses (course_name)
                SELECT DISTINCT TRIM(""Course"") FROM ""Students"" 
                WHERE ""Course"" IS NOT NULL AND TRIM(""Course"") <> ''
                ON CONFLICT (course_name) DO NOTHING;
            ");

            // 4. Seed departments from any department names in Students/Teachers that are not in departments yet
            migrationBuilder.Sql(@"
                INSERT INTO departments (department_name)
                SELECT DISTINCT TRIM(dept) FROM (
                    SELECT ""Department"" AS dept FROM ""Students"" WHERE ""Department"" IS NOT NULL AND TRIM(""Department"") <> ''
                    UNION
                    SELECT ""Department"" AS dept FROM ""Teachers"" WHERE ""Department"" IS NOT NULL AND TRIM(""Department"") <> ''
                ) AS temp
                ON CONFLICT (department_name) DO NOTHING;
            ");

            // 5. Update foreign keys based on matching string values
            migrationBuilder.Sql(@"
                UPDATE ""Students"" s
                SET course_id = c.id
                FROM courses c
                WHERE TRIM(s.""Course"") = c.course_name;
            ");

            migrationBuilder.Sql(@"
                UPDATE ""Students"" s
                SET department_id = d.id
                FROM departments d
                WHERE TRIM(s.""Department"") = d.department_name;
            ");

            migrationBuilder.Sql(@"
                UPDATE ""Teachers"" t
                SET department_id = d.id
                FROM departments d
                WHERE TRIM(t.""Department"") = d.department_name;
            ");

            // 6. Now drop old columns
            migrationBuilder.DropColumn(
                name: "Department",
                table: "Teachers");

            migrationBuilder.DropColumn(
                name: "Course",
                table: "Students");

            migrationBuilder.DropColumn(
                name: "Department",
                table: "Students");

            // 7. Add indexes and foreign keys
            migrationBuilder.CreateIndex(
                name: "IX_Teachers_department_id",
                table: "Teachers",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "IX_Students_course_id",
                table: "Students",
                column: "course_id");

            migrationBuilder.CreateIndex(
                name: "IX_Students_department_id",
                table: "Students",
                column: "department_id");

            migrationBuilder.AddForeignKey(
                name: "FK_Students_courses_course_id",
                table: "Students",
                column: "course_id",
                principalTable: "courses",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "FK_Students_departments_department_id",
                table: "Students",
                column: "department_id",
                principalTable: "departments",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "FK_Teachers_departments_department_id",
                table: "Teachers",
                column: "department_id",
                principalTable: "departments",
                principalColumn: "id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Students_courses_course_id",
                table: "Students");

            migrationBuilder.DropForeignKey(
                name: "FK_Students_departments_department_id",
                table: "Students");

            migrationBuilder.DropForeignKey(
                name: "FK_Teachers_departments_department_id",
                table: "Teachers");

            migrationBuilder.AddColumn<string>(
                name: "Department",
                table: "Teachers",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Course",
                table: "Students",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Department",
                table: "Students",
                type: "text",
                nullable: true);

            // Populate string values back from IDs before dropping tables
            migrationBuilder.Sql(@"
                UPDATE ""Teachers"" t
                SET ""Department"" = d.department_name
                FROM departments d
                WHERE t.department_id = d.id;
            ");

            migrationBuilder.Sql(@"
                UPDATE ""Students"" s
                SET ""Department"" = d.department_name
                FROM departments d
                WHERE s.department_id = d.id;
            ");

            migrationBuilder.Sql(@"
                UPDATE ""Students"" s
                SET ""Course"" = c.course_name
                FROM courses c
                WHERE s.course_id = c.id;
            ");

            // Make them non-nullable as they were originally
            migrationBuilder.AlterColumn<string>(
                name: "Department",
                table: "Teachers",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AlterColumn<string>(
                name: "Course",
                table: "Students",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AlterColumn<string>(
                name: "Department",
                table: "Students",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.DropTable(
                name: "courses");

            migrationBuilder.DropIndex(
                name: "IX_Teachers_department_id",
                table: "Teachers");

            migrationBuilder.DropIndex(
                name: "IX_Students_course_id",
                table: "Students");

            migrationBuilder.DropIndex(
                name: "IX_Students_department_id",
                table: "Students");

            migrationBuilder.DropColumn(
                name: "department_id",
                table: "Teachers");

            migrationBuilder.DropColumn(
                name: "course_id",
                table: "Students");

            migrationBuilder.DropColumn(
                name: "department_id",
                table: "Students");
        }
    }
}
