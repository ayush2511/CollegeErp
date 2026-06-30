using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace StudentApi.Migrations
{
    /// <inheritdoc />
    public partial class NormalizeDatabase : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. Create lookup tables
            migrationBuilder.CreateTable(
                name: "departments",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    department_name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_departments", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "roles",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    role_name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_roles", x => x.id);
                });

            // 2. Add unique constraints to lookup tables
            migrationBuilder.Sql("ALTER TABLE roles ADD CONSTRAINT UQ_roles_role_name UNIQUE (role_name);");
            migrationBuilder.Sql("ALTER TABLE departments ADD CONSTRAINT UQ_departments_department_name UNIQUE (department_name);");

            // 3. Add temporary nullable role_id and department_id columns
            migrationBuilder.AddColumn<int>(
                name: "role_id",
                table: "login",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "department_id",
                table: "login",
                type: "integer",
                nullable: true);

            // 4. Populate roles and departments, and map login table IDs
            migrationBuilder.Sql("INSERT INTO roles (role_name) VALUES ('Student'), ('Teacher'), ('Admin'), ('DepartmentUser') ON CONFLICT DO NOTHING;");
            
            migrationBuilder.Sql(@"
                INSERT INTO departments (department_name)
                SELECT DISTINCT TRIM(dept) FROM (
                    SELECT department AS dept FROM login WHERE department IS NOT NULL AND TRIM(department) <> ''
                    UNION
                    SELECT ""Department"" AS dept FROM ""Students"" WHERE ""Department"" IS NOT NULL AND TRIM(""Department"") <> ''
                    UNION
                    SELECT ""Department"" AS dept FROM ""Teachers"" WHERE ""Department"" IS NOT NULL AND TRIM(""Department"") <> ''
                ) AS temp
                ON CONFLICT (department_name) DO NOTHING;
            ");

            migrationBuilder.Sql(@"
                UPDATE login l
                SET role_id = r.id
                FROM roles r
                WHERE TRIM(l.role) = r.role_name;
            ");

            migrationBuilder.Sql(@"
                UPDATE login l
                SET department_id = d.id
                FROM departments d
                WHERE TRIM(l.department) = d.department_name;
            ");

            // Fallback for role_id if any users didn't match (default to Student)
            migrationBuilder.Sql(@"
                UPDATE login 
                SET role_id = (SELECT id FROM roles WHERE role_name = 'Student' LIMIT 1) 
                WHERE role_id IS NULL;
            ");

            // 5. Make role_id non-nullable
            migrationBuilder.AlterColumn<int>(
                name: "role_id",
                table: "login",
                type: "integer",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            // 6. Drop old columns
            migrationBuilder.DropColumn(
                name: "role",
                table: "login");

            migrationBuilder.DropColumn(
                name: "department",
                table: "login");

            // 7. Add indexes and foreign keys
            migrationBuilder.CreateIndex(
                name: "IX_login_department_id",
                table: "login",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "IX_login_role_id",
                table: "login",
                column: "role_id");

            migrationBuilder.AddForeignKey(
                name: "FK_login_departments_department_id",
                table: "login",
                column: "department_id",
                principalTable: "departments",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "FK_login_roles_role_id",
                table: "login",
                column: "role_id",
                principalTable: "roles",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_login_departments_department_id",
                table: "login");

            migrationBuilder.DropForeignKey(
                name: "FK_login_roles_role_id",
                table: "login");

            migrationBuilder.AddColumn<string>(
                name: "role",
                table: "login",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "department",
                table: "login",
                type: "text",
                nullable: true);

            // Map IDs back to strings before dropping tables
            migrationBuilder.Sql(@"
                UPDATE login l
                SET role = r.role_name
                FROM roles r
                WHERE l.role_id = r.id;
            ");

            migrationBuilder.Sql(@"
                UPDATE login l
                SET department = d.department_name
                FROM departments d
                WHERE l.department_id = d.id;
            ");

            // Drop lookup tables
            migrationBuilder.DropTable(
                name: "departments");

            migrationBuilder.DropTable(
                name: "roles");

            migrationBuilder.DropIndex(
                name: "IX_login_department_id",
                table: "login");

            migrationBuilder.DropIndex(
                name: "IX_login_role_id",
                table: "login");

            migrationBuilder.DropColumn(
                name: "department_id",
                table: "login");

            migrationBuilder.DropColumn(
                name: "role_id",
                table: "login");

            // Make columns non-nullable as they were originally
            migrationBuilder.AlterColumn<string>(
                name: "role",
                table: "login",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "department",
                table: "login",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);
        }
    }
}
