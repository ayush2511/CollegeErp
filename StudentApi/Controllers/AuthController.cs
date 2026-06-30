using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;

    public AuthController(AppDbContext context)
    {
        _context = context;
    }

    [HttpPost("login")]
    public IActionResult Login(LoginRequest request)
    {
        var user = _context.Users
            .Include(u => u.Role)
            .Include(u => u.Department)
            .FirstOrDefault(x => x.Email == request.Email);

if (user == null)
    return Unauthorized("Invalid Credentials");

if (!BCrypt.Net.BCrypt.Verify(request.Password, user.Password))
    return Unauthorized("Invalid Credentials");

       return Ok(new
{
    success = true,
    token = Guid.NewGuid().ToString(),
    message = "Login Successful",
    id = user.Id,
    email = user.Email,
    role = user.Role.RoleName,
    name = user.Name,
    department = user.Department?.DepartmentName ?? string.Empty
});
    }
}