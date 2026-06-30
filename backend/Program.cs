using Npgsql;

var builder = WebApplication.CreateBuilder(args);

// Load environment variables from .env file
var envPath = Path.Combine(builder.Environment.ContentRootPath, ".env");
if (File.Exists(envPath))
{
    foreach (var line in File.ReadAllLines(envPath))
    {
        if (string.IsNullOrWhiteSpace(line) || line.StartsWith("#"))
            continue;
        
        var eqIndex = line.IndexOf('=');
        if (eqIndex > 0)
        {
            var key = line.Substring(0, eqIndex).Trim();
            var value = line.Substring(eqIndex + 1).Trim();
            Environment.SetEnvironmentVariable(key, value);
        }
    }
}

// Get connection string from environment
var connectionString = Environment.GetEnvironmentVariable("POSTGRES_CONNECTION_STRING") 
    ?? builder.Configuration.GetConnectionString("Postgres");

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseCors("Frontend");

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

app.MapGet("/api/debug/db", () =>
{
    var connStr = Environment.GetEnvironmentVariable("POSTGRES_CONNECTION_STRING");
    return Results.Ok(new { 
        connectionString = connStr ?? "NOT SET",
        connectionStringLength = connStr?.Length ?? 0
    });
});

app.MapPost("/api/login", async (LoginRequest request) =>
{
    if (string.IsNullOrWhiteSpace(request.UserId) || string.IsNullOrWhiteSpace(request.Password))
    {
        return Results.BadRequest(new LoginResponse(false, "User ID and Password required."));
    }

    try
    {
        // Read connection string directly from environment
        var connStr = Environment.GetEnvironmentVariable("POSTGRES_CONNECTION_STRING");
        if (string.IsNullOrWhiteSpace(connStr))
        {
            return Results.Json(new LoginResponse(false, "Database connection not configured"), statusCode: 500);
        }

        using var conn = new Npgsql.NpgsqlConnection(connStr);
        await conn.OpenAsync();

        using var cmd = new Npgsql.NpgsqlCommand(
            "SELECT id, email, password FROM login WHERE email = @email AND password = @password LIMIT 1", 
            conn);
        
        cmd.Parameters.AddWithValue("@email", request.UserId);
        cmd.Parameters.AddWithValue("@password", request.Password);

        using var reader = await cmd.ExecuteReaderAsync();
        
        if (await reader.ReadAsync())
        {
            return Results.Ok(new LoginResponse(
                true,
                "Signed in successfully.",
                Token: Guid.NewGuid().ToString("N"),
                User: new
                {
                    userId = request.UserId,
                    displayName = request.UserId
                }));
        }

        return Results.Json(new LoginResponse(false, "Invalid credentials."), statusCode: 401);
    }
    catch (Exception ex)
    {
        return Results.Json(new LoginResponse(false, $"Login error: {ex.Message}"), statusCode: 500);
    }
});

app.MapPost("/api/Auth/login", async (LoginRequest request) =>
{
    if (string.IsNullOrWhiteSpace(request.UserId) || string.IsNullOrWhiteSpace(request.Password))
    {
        return Results.BadRequest(new LoginResponse(false, "User ID and Password required."));
    }

    try
    {
        // Read connection string directly from environment
        var connStr = Environment.GetEnvironmentVariable("POSTGRES_CONNECTION_STRING");
        if (string.IsNullOrWhiteSpace(connStr))
        {
            return Results.Json(new LoginResponse(false, "Database connection not configured"), statusCode: 500);
        }

        using var conn = new Npgsql.NpgsqlConnection(connStr);
        await conn.OpenAsync();

        using var cmd = new Npgsql.NpgsqlCommand(
            "SELECT id, email, password FROM login WHERE email = @email AND password = @password LIMIT 1", 
            conn);
        
        cmd.Parameters.AddWithValue("@email", request.UserId);
        cmd.Parameters.AddWithValue("@password", request.Password);

        using var reader = await cmd.ExecuteReaderAsync();
        
        if (await reader.ReadAsync())
        {
            return Results.Ok(new LoginResponse(
                true,
                "Signed in successfully.",
                Token: Guid.NewGuid().ToString("N"),
                User: new
                {
                    userId = request.UserId,
                    displayName = request.UserId
                }));
        }

        return Results.Json(new LoginResponse(false, "Invalid credentials."), statusCode: 401);
    }
    catch (Exception ex)
    {
        return Results.Json(new LoginResponse(false, $"Login error: {ex.Message}"), statusCode: 500);
    }
});

app.Run();

public sealed record LoginRequest(string UserId, string Password);

public sealed record LoginResponse(
    bool Success,
    string Message,
    string? Token = null,
    object? User = null);
