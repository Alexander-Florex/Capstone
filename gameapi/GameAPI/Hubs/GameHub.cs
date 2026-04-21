using System.IdentityModel.Tokens.Jwt;
using GameAPI.Models;
using GameAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace GameAPI.Hubs;

// Hub principal de SignalR. Todas las conexiones WebSocket pasan por aquí.
// CLIENTE → SERVIDOR (métodos invocados desde JS con connection.invoke(...)):
//   SendInvitation, AcceptInvitation, RejectInvitation, MakeMove, AbandonGame
//
// SERVIDOR → CLIENTE (eventos escuchados en JS con connection.on(...)):
//   UsersUpdated, InvitationReceived, InvitationAccepted, InvitationRejected,
//   GameStarted, MoveMade, GameAbandoned
[Authorize]
public class GameHub : Hub
{
    private readonly OnlineUsersService _onlineUsers;
    private readonly GameplayService    _gameplayService;
    private readonly UserService        _userService;
    private readonly EventLogService    _eventLog;

    public GameHub(
        OnlineUsersService onlineUsers,
        GameplayService    gameplayService,
        UserService        userService,
        EventLogService    eventLog)
    {
        _onlineUsers     = onlineUsers;
        _gameplayService = gameplayService;
        _userService     = userService;
        _eventLog        = eventLog;
    }

    // ── Helpers

    private string UserId   => Context.User!.FindFirst(JwtRegisteredClaimNames.Sub)!.Value;
private string UserName => Context.User!.FindFirst(JwtRegisteredClaimNames.Name)!.Value;

    private async Task BroadcastOnlineUsers() =>
        await Clients.All.SendAsync("UsersUpdated", _onlineUsers.GetAll());

    // ── Lifecycle

    public override async Task OnConnectedAsync()
    {
        _onlineUsers.AddUser(Context.ConnectionId, UserId, UserName);

        await _eventLog.LogAsync(
            EventType.UserConnected,
            $"{UserName} connected",
            userId: UserId,
            metadata: new() { ["connectionId"] = Context.ConnectionId });

        await BroadcastOnlineUsers();
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        _onlineUsers.RemoveUser(Context.ConnectionId);

        await _eventLog.LogAsync(
            EventType.UserDisconnected,
            $"{UserName} disconnected",
            userId: UserId);

        await BroadcastOnlineUsers();
        await base.OnDisconnectedAsync(exception);
    }

    // ── Invitation flow

    // Anfitrión → Servidor: "Quiero invitar a targetUserId a una partida."
    // Servidor → Cliente invitado: InvitationReceived
    public async Task SendInvitation(string targetUserId)
    {
        var targetConnectionId = _onlineUsers.GetConnectionId(targetUserId);
        if (string.IsNullOrEmpty(targetConnectionId))
        {
            await Clients.Caller.SendAsync("Error", "Target user is no longer online.");
            return;
        }

        var payload = new InvitationDto
        {
            HostUserId   = UserId,
            HostUserName = UserName
        };

        await Clients.Client(targetConnectionId).SendAsync("InvitationReceived", payload);
    }

    // Invitado → Servidor: "Acepto la invitación de hostUserId."
    // Servidor: crea el registro Gameplay en MongoDB, notifica a AMBOS jugadores.
    // Servidor → Anfitrión: InvitationAccepted (contiene GameStartDto completo)
    // Servidor → Invitado: GameStarted (mismo payload)
    public async Task AcceptInvitation(string hostUserId)
    {
        var hostConnectionId = _onlineUsers.GetConnectionId(hostUserId);
        if (string.IsNullOrEmpty(hostConnectionId))
        {
            await Clients.Caller.SendAsync("Error", "Host is no longer online.");
            return;
        }

        // Crea el gameplay en MongoDB (el anfitrión siempre juega primero)
        var gameplay = new Gameplay
        {
            HostPlayer        = hostUserId,
            GuestPlayer       = UserId,
            PlayerTurn        = hostUserId,
            CurrentPositions  = """{"hostPlayerMoves":[],"guestPlayerMoves":[],"winningLine":[]}""",
            MatchResult       = null,
            CreatedDate       = DateTime.UtcNow,
            UpdatedDate       = DateTime.UtcNow
        };
        await _gameplayService.CreateAsync(gameplay);

        // Obtiene los nombres para mostrar
        var hostUser  = await _userService.GetAsync(hostUserId);
        var guestUser = await _userService.GetAsync(UserId);

        var startDto = new GameStartDto
        {
            GameplayId      = gameplay.Id!,
            HostUserId      = hostUserId,
            HostUserName    = hostUser?.Name ?? "Host",
            GuestUserId     = UserId,
            GuestUserName   = guestUser?.Name ?? UserName,
            FirstTurnUserId = hostUserId
        };

        await _eventLog.LogAsync(
            EventType.GameStarted,
            $"Game started: {hostUser?.Name} vs {guestUser?.Name}",
            gameplayId: gameplay.Id,
            metadata: new() { ["host"] = hostUserId, ["guest"] = UserId });

        // Notifica a ambos jugadores simultáneamente
        await Task.WhenAll(
            Clients.Client(hostConnectionId).SendAsync("InvitationAccepted", startDto),
            Clients.Caller.SendAsync("GameStarted", startDto));
    }

    // Invitado → Servidor: "Rechazo la invitación de hostUserId."
    // Servidor → Anfitrión: InvitationRejected
    public async Task RejectInvitation(string hostUserId)
    {
        var hostConnectionId = _onlineUsers.GetConnectionId(hostUserId);
        if (string.IsNullOrEmpty(hostConnectionId)) return;

        await Clients.Client(hostConnectionId)
            .SendAsync("InvitationRejected", UserName);
    }

    // ── Gameplay

    // Jugador actual → Servidor: "Hice este movimiento."
    // Servidor: persiste el estado actualizado en MongoDB, notifica al oponente.
    // Servidor → Oponente: MoveMade
    public async Task MakeMove(
        string  gameplayId,
        string  currentPositionsJson,
        string? matchResult,
        string  nextPlayerTurnId)
    {
        var gameplay = await _gameplayService.GetAsync(gameplayId);
        if (gameplay is null)
        {
            await Clients.Caller.SendAsync("Error", "Gameplay not found.");
            return;
        }

        // Verifica que quien llama es realmente uno de los dos jugadores
        if (gameplay.HostPlayer != UserId && gameplay.GuestPlayer != UserId)
        {
            await Clients.Caller.SendAsync("Error", "You are not a participant of this game.");
            return;
        }

        // Persiste el nuevo estado
        gameplay.CurrentPositions = currentPositionsJson;
        gameplay.PlayerTurn       = nextPlayerTurnId;
        gameplay.MatchResult      = matchResult;
        await _gameplayService.UpdateAsync(gameplayId, gameplay);

        // Identifica y notifica al oponente
        var opponentId           = gameplay.HostPlayer == UserId ? gameplay.GuestPlayer! : gameplay.HostPlayer;
        var opponentConnectionId = _onlineUsers.GetConnectionId(opponentId);

        var moveResult = new MoveResultDto
        {
            GameplayId           = gameplayId,
            CurrentPositionsJson = currentPositionsJson,
            MatchResult          = matchResult,
            NextPlayerTurnId     = nextPlayerTurnId
        };

        if (!string.IsNullOrEmpty(opponentConnectionId))
            await Clients.Client(opponentConnectionId).SendAsync("MoveMade", moveResult);

        // Registra eventos de fin de partida
        if (!string.IsNullOrEmpty(matchResult))
        {
            await _eventLog.LogAsync(
                EventType.GameEnded,
                matchResult == "draw"
                    ? $"Game {gameplayId} ended in a draw"
                    : $"Game {gameplayId} won by {UserId}",
                userId: UserId,
                gameplayId: gameplayId,
                metadata: new() { ["result"] = matchResult });
        }
        else
        {
            await _eventLog.LogAsync(
                EventType.MoveExecuted,
                $"Move in game {gameplayId} by {UserName}",
                userId: UserId,
                gameplayId: gameplayId);
        }
    }

    // Jugador que abandona → Servidor: "Abandono la partida."
    // Servidor: marca al oponente como ganador en MongoDB.
    // Servidor → Oponente: GameAbandoned
    public async Task AbandonGame(string gameplayId)
    {
        var gameplay = await _gameplayService.GetAsync(gameplayId);
        if (gameplay is null) return;

        var winnerId = gameplay.HostPlayer == UserId
            ? gameplay.GuestPlayer!
            : gameplay.HostPlayer;

        gameplay.MatchResult = winnerId;
        await _gameplayService.UpdateAsync(gameplayId, gameplay);

        var winnerConnectionId = _onlineUsers.GetConnectionId(winnerId);
        if (!string.IsNullOrEmpty(winnerConnectionId))
            await Clients.Client(winnerConnectionId).SendAsync("GameAbandoned", UserName);

        await _eventLog.LogAsync(
            EventType.GameAbandoned,
            $"{UserName} abandoned game {gameplayId}. Winner: {winnerId}",
            userId: UserId,
            gameplayId: gameplayId);
    }

    // ── Chat

    // Jugador → Servidor: enviar un mensaje de texto dentro de una partida
    // Servidor → Ambos jugadores: Mensaje recibido
    public async Task SendMessage(string gameplayId, string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return;

        var gameplay = await _gameplayService.GetAsync(gameplayId);
        if (gameplay is null) return;

        if (gameplay.HostPlayer != UserId && gameplay.GuestPlayer != UserId)
        {
            await Clients.Caller.SendAsync("Error", "You are not a participant of this game.");
            return;
        }

        var message = new ChatMessageDto
        {
            GameplayId = gameplayId,
            SenderId   = UserId,
            SenderName = UserName,
            Text       = text.Length > 300 ? text[..300] : text,
            SentAt     = DateTime.UtcNow
        };

        // Send to both player
        var opponentId           = gameplay.HostPlayer == UserId ? gameplay.GuestPlayer! : gameplay.HostPlayer;
        var opponentConnectionId = _onlineUsers.GetConnectionId(opponentId);

        var tasks = new List<Task>
        {
            Clients.Caller.SendAsync("MessageReceived", message)
        };
        if (!string.IsNullOrEmpty(opponentConnectionId))
            tasks.Add(Clients.Client(opponentConnectionId).SendAsync("MessageReceived", message));

        await Task.WhenAll(tasks);
    }
}
