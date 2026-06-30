using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using StudentApi.Models;
using System.Text;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AiController : ControllerBase
{
    private readonly IConfiguration _config;

    public AiController(IConfiguration config)
    {
        _config = config;
    }
    [HttpGet]
public IActionResult Test()
{
    return Ok("AI Controller Working");
}

    [HttpPost("ask")]
    public async Task<IActionResult> Ask([FromBody] AiRequest request)
    {
        var apiKey = _config["GeminiApiKey"];

        using var client = new HttpClient();

        var body = new
        {
            contents = new[]
            {
                new
                {
                    parts = new[]
                    {
                        new { text = request.Question }
                    }
                }
            }
        };

        var json = JsonConvert.SerializeObject(body);

        var response = await client.PostAsync(
    $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={apiKey}",
    new StringContent(json, Encoding.UTF8, "application/json")
);

        var result = await response.Content.ReadAsStringAsync();

        return Ok(result);
    }
}