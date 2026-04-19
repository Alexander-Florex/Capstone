using System.Collections.Concurrent;
using GameAPI.Models;

namespace GameAPI.Services;

// Clase que representa un registro en memoria (thread-safe) de usuarios actualmente conectados vía SignalR
// Key = connectionId (único por sesión de socket)
public class OnlineUsersService
{
    private readonly ConcurrentDictionary<string, OnlineUserDto> _connected = new();

    // connectionId → búsqueda inversa de userId (usado en desconexión)
    private readonly ConcurrentDictionary<string, string> _connectionToUser = new();

    public void AddUser(string connectionId, string userId, string userName)
    {
        var dto = new OnlineUserDto { UserId = userId, UserName = userName };
        _connected[connectionId] = dto;
        _connectionToUser[connectionId] = userId;
    }

    public void RemoveUser(string connectionId)
    {
        _connected.TryRemove(connectionId, out _);
        _connectionToUser.TryRemove(connectionId, out _);
    }

    public List<OnlineUserDto> GetAll() =>
        _connected.Values.ToList();

    // Devuelve el connectionId para un userId dado, o null si está desconectado
    public string? GetConnectionId(string userId)
    {
        var entry = _connected.FirstOrDefault(kv => kv.Value.UserId == userId);
        return entry.Key; // null / string por defecto si no se encuentra
    }

    public bool IsOnline(string userId) =>
        _connected.Values.Any(u => u.UserId == userId);
}
