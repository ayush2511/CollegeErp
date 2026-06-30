using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace StudentApi.Migrations
{
    /// <inheritdoc />
    public partial class AddDepartmentWorkflow : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "AssignedReviewerId",
                table: "TeacherUpdateRequests",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DepartmentReviewedAt",
                table: "TeacherUpdateRequests",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReviewerRecommendation",
                table: "TeacherUpdateRequests",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReviewerRemark",
                table: "TeacherUpdateRequests",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "AssignedReviewerId",
                table: "StudentUpdateRequests",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DepartmentReviewedAt",
                table: "StudentUpdateRequests",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReviewerRecommendation",
                table: "StudentUpdateRequests",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReviewerRemark",
                table: "StudentUpdateRequests",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "department",
                table: "login",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "name",
                table: "login",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "AssignedReviewerId",
                table: "DocumentVerifications",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DepartmentReviewedAt",
                table: "DocumentVerifications",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReviewerRecommendation",
                table: "DocumentVerifications",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReviewerRemark",
                table: "DocumentVerifications",
                type: "text",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Notifications",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    RecipientEmail = table.Column<string>(type: "text", nullable: false),
                    RecipientRole = table.Column<string>(type: "text", nullable: false),
                    Title = table.Column<string>(type: "text", nullable: false),
                    Message = table.Column<string>(type: "text", nullable: false),
                    Type = table.Column<string>(type: "text", nullable: false),
                    RelatedEntityType = table.Column<string>(type: "text", nullable: true),
                    RelatedEntityId = table.Column<int>(type: "integer", nullable: true),
                    IsRead = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Notifications", x => x.Id);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Notifications");

            migrationBuilder.DropColumn(
                name: "AssignedReviewerId",
                table: "TeacherUpdateRequests");

            migrationBuilder.DropColumn(
                name: "DepartmentReviewedAt",
                table: "TeacherUpdateRequests");

            migrationBuilder.DropColumn(
                name: "ReviewerRecommendation",
                table: "TeacherUpdateRequests");

            migrationBuilder.DropColumn(
                name: "ReviewerRemark",
                table: "TeacherUpdateRequests");

            migrationBuilder.DropColumn(
                name: "AssignedReviewerId",
                table: "StudentUpdateRequests");

            migrationBuilder.DropColumn(
                name: "DepartmentReviewedAt",
                table: "StudentUpdateRequests");

            migrationBuilder.DropColumn(
                name: "ReviewerRecommendation",
                table: "StudentUpdateRequests");

            migrationBuilder.DropColumn(
                name: "ReviewerRemark",
                table: "StudentUpdateRequests");

            migrationBuilder.DropColumn(
                name: "department",
                table: "login");

            migrationBuilder.DropColumn(
                name: "name",
                table: "login");

            migrationBuilder.DropColumn(
                name: "AssignedReviewerId",
                table: "DocumentVerifications");

            migrationBuilder.DropColumn(
                name: "DepartmentReviewedAt",
                table: "DocumentVerifications");

            migrationBuilder.DropColumn(
                name: "ReviewerRecommendation",
                table: "DocumentVerifications");

            migrationBuilder.DropColumn(
                name: "ReviewerRemark",
                table: "DocumentVerifications");
        }
    }
}
