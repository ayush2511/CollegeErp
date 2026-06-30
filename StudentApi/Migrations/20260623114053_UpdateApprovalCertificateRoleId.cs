using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StudentApi.Migrations
{
    /// <inheritdoc />
    public partial class UpdateApprovalCertificateRoleId : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "role_id",
                table: "Certificates",
                type: "integer",
                nullable: true);

            migrationBuilder.Sql(@"
                UPDATE ""Certificates"" c
                SET role_id = r.id
                FROM roles r
                WHERE TRIM(LOWER(c.""UserRole"")) = TRIM(LOWER(r.role_name));
            ");

            migrationBuilder.Sql(@"
                DELETE FROM ""Certificates""
                WHERE role_id IS NULL;
            ");

            migrationBuilder.AlterColumn<int>(
                name: "role_id",
                table: "Certificates",
                type: "integer",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            migrationBuilder.DropColumn(
                name: "UserRole",
                table: "Certificates");

            migrationBuilder.CreateIndex(
                name: "IX_Certificates_role_id",
                table: "Certificates",
                column: "role_id");

            migrationBuilder.AddForeignKey(
                name: "FK_Certificates_roles_role_id",
                table: "Certificates",
                column: "role_id",
                principalTable: "roles",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Certificates_roles_role_id",
                table: "Certificates");

            migrationBuilder.DropIndex(
                name: "IX_Certificates_role_id",
                table: "Certificates");

            migrationBuilder.AddColumn<string>(
                name: "UserRole",
                table: "Certificates",
                type: "text",
                nullable: true);

            migrationBuilder.Sql(@"
                UPDATE ""Certificates"" c
                SET ""UserRole"" = r.role_name
                FROM roles r
                WHERE c.role_id = r.id;
            ");

            migrationBuilder.AlterColumn<string>(
                name: "UserRole",
                table: "Certificates",
                type: "text",
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.DropColumn(
                name: "role_id",
                table: "Certificates");
        }
    }
}
