using GameAPI.Models;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace GameAPI.Services;

// Clase que persiste eventos del servidor (inicios de sesión, comienzos de partida, errores, etc.) en MongoDB
// Cumple el requisito 9: monitorear eventos de ejecución del servidor
public class EventLogService
{
    private readonly IMongoCollection<EventLog> _logsCollection;
    private readonly ILogger<EventLogService> _logger;

    public EventLogService(
        IOptions<MongoDBSettings> mongoDBSettings,
        ILogger<EventLogService> logger)
    {
        var mongoClient = new MongoClient(mongoDBSettings.Value.ConnectionString);
        var db = mongoClient.GetDatabase(mongoDBSettings.Value.DatabaseName);
        _logsCollection = db.GetCollection<EventLog>("EventLogs");
        _logger = logger;
    }

    public async Task LogAsync(
        EventType type,
        string description,
        string? userId = null,
        string? gameplayId = null,
        Dictionary<string, string>? metadata = null)
    {
        var entry = new EventLog
        {
            EventType   = type.ToString(),
            Description = description,
            UserId      = userId,
            GameplayId  = gameplayId,
            Metadata    = metadata,
            Timestamp   = DateTime.UtcNow
        };

        // Registra en la BD sin bloquear la llamada del hub
        _ = _logsCollection.InsertOneAsync(entry).ContinueWith(t =>
        {
            if (t.IsFaulted)
                _logger.LogError(t.Exception, "Failed to persist EventLog: {desc}", description);
        });

        _logger.LogInformation("[{Type}] {Description} | user={UserId} game={GameId}",
            type, description, userId ?? "-", gameplayId ?? "-");
    }
}
