using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;
using StudentApi.Services;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DepartmentUsersController : ControllerBase
{
    private readonly AppDbContext _context;

    public DepartmentUsersController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var users = await _context.Users
            .Include(u => u.Role)
            .Include(u => u.Department)
            .Where(u => u.Role.RoleName == "DepartmentUser")
            .Select(u => new DepartmentUserListItemDto
            {
                Id = u.Id,
                Name = u.Name,
                Email = u.Email,
                Department = u.Department != null ? u.Department.DepartmentName : string.Empty,
                Role = u.Role.RoleName
            })
            .ToListAsync();

        return Ok(users);
    }

    [HttpGet("by-department/{department}")]
    public async Task<IActionResult> GetByDepartment(string department)
    {
        var users = await _context.Users
            .Include(u => u.Role)
            .Include(u => u.Department)
            .Where(u => u.Role.RoleName == "DepartmentUser" && u.Department != null && u.Department.DepartmentName == department)
            .Select(u => new DepartmentUserListItemDto
            {
                Id = u.Id,
                Name = u.Name,
                Email = u.Email,
                Department = u.Department != null ? u.Department.DepartmentName : string.Empty,
                Role = u.Role.RoleName
            })
            .ToListAsync();

        return Ok(users);
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateDepartmentUserDto dto)
    {
        if (await _context.Users.AnyAsync(u => u.Email == dto.Email))
        {
            return BadRequest("Email already exists.");
        }

        var roleId = await _context.GetOrCreateRoleIdAsync("DepartmentUser");
        var departmentId = await _context.GetOrCreateDepartmentIdAsync(dto.Department);

        var user = new User
        {
            Name = dto.Name,
            Email = dto.Email,
            Password = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            RoleId = roleId,
            DepartmentId = departmentId
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return Ok(new DepartmentUserListItemDto
        {
            Id = user.Id,
            Name = user.Name,
            Email = user.Email,
            Department = dto.Department,
            Role = "DepartmentUser"
        });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await _context.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.Id == id);
        if (user == null || user.Role.RoleName != "DepartmentUser")
        {
            return NotFound();
        }

        _context.Users.Remove(user);
        await _context.SaveChangesAsync();
        return Ok(new { message = "Department user deleted" });
    }
}
