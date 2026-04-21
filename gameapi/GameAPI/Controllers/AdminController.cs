using GameAPI.Models;
using GameAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GameAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "AdminOnly")]
public class AdminController : ControllerBase
{
    private readonly UserService        _userService;
    private readonly GameplayService    _gameplayService;
    private readonly OnlineUsersService _onlineUsers;

    public AdminController(
        UserService        userService,
        GameplayService    gameplayService,
        OnlineUsersService onlineUsers)
    {
        _userService     = userService;
        _gameplayService = gameplayService;
        _onlineUsers     = onlineUsers;
    }

    // GET /api/admin/dashboard
    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard()
    {
        var allUsers     = await _userService.GetAsync();
        var allGameplays = await _gameplayService.GetAsync();

        // Active games: no match result yet
        var activeGames = allGameplays
            .Where(g => g.MatchResult == null)
            .Select(g => new
            {
                g.Id,
                g.HostPlayer,
                g.GuestPlayer,
                g.PlayerTurn,
                g.CreatedDate
            })
            .ToList();

        var completedGames = allGameplays.Where(g => g.MatchResult != null).ToList();

        var winsPerPlayer = completedGames
            .Where(g => g.MatchResult != "draw" && g.MatchResult != null)
            .GroupBy(g => g.MatchResult!)
            .Select(group => new
            {
                UserId = group.Key,
                Wins   = group.Count(),
                Name   = allUsers.FirstOrDefault(u => u.Id == group.Key)?.Name ?? "Unknown"
            })
            .OrderByDescending(x => x.Wins)
            .Take(10)
            .ToList();

        var today      = DateTime.UtcNow.Date;
        var gamesToday = allGameplays.Count(g => g.CreatedDate.Date == today);

        var dashboard = new
        {
            OnlineUsers      = _onlineUsers.GetAll(),
            OnlineCount      = _onlineUsers.GetAll().Count,
            ActiveGames      = activeGames,
            ActiveGamesCount = activeGames.Count,
            TotalGames       = allGameplays.Count,
            CompletedGames   = completedGames.Count,
            DrawsCount       = completedGames.Count(g => g.MatchResult == "draw"),
            GamesToday       = gamesToday,
            TotalUsers       = allUsers.Count,
            TopPlayers       = winsPerPlayer,
        };

        return Ok(dashboard);
    }

    // GET /api/admin/users — full user list with roles
    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _userService.GetAsync();
        var result = users.Select(u => new UserResponseDto
        {
            Id           = u.Id!,
            Name         = u.Name,
            Email        = u.Email,
            Role         = u.Role,
            RegisterDate = u.RegisterDate
        });
        return Ok(result);
    }

    // PATCH /api/admin/users/{id}/role — promote or demote a user
    [HttpPatch("users/{id}/role")]
    public async Task<IActionResult> ChangeRole(string id, [FromBody] ChangeRoleDto dto)
    {
        var user = await _userService.GetAsync(id);
        if (user == null) return NotFound(new { message = "User not found" });

        if (dto.Role != "admin" && dto.Role != "player")
            return BadRequest(new { message = "Role must be 'admin' or 'player'" });

        user.Role = dto.Role;
        await _userService.UpdateAsync(id, user);
        return NoContent();
    }
}

public class ChangeRoleDto
{
    public string Role { get; set; } = "player";
}
