namespace GameAPI.Models;

// Clase que representa a un usuario conectado
public class OnlineUserDto
{
    public string UserId { get; set; } = string.Empty;
    public string UserName { get; set; } = string.Empty;
}

// Clase que representa un mensaje de una invitación entrante
public class InvitationDto
{
    public string HostUserId { get; set; } = string.Empty;
    public string HostUserName { get; set; } = string.Empty;
}

// Clase que representa un mensaje enviado a ambos jugadores al confirmarse una partida
public class GameStartDto
{
    public string GameplayId { get; set; } = string.Empty;
    public string HostUserId { get; set; } = string.Empty;
    public string HostUserName { get; set; } = string.Empty;
    public string GuestUserId { get; set; } = string.Empty;
    public string GuestUserName { get; set; } = string.Empty;
    public string FirstTurnUserId { get; set; } = string.Empty;
}

// Clase que representa un mensaje enviado al oponente tras un movimiento
public class MoveResultDto
{
    public string GameplayId { get; set; } = string.Empty;
    public string CurrentPositionsJson { get; set; } = string.Empty;
    public string? MatchResult {get; set;} // null | userId | "draw"
    public string NextPlayerTurnId { get; set; } = string.Empty;
}

// Clase que representa un mensaje de chat dentro de una partida
public class ChatMessageDto
{
    public string GameplayId {get; set; } = string.Empty;
    public string SenderId   { get; set; } = string.Empty;
    public string SenderName { get; set; } = string.Empty;
    public string Text       { get; set; } = string.Empty;
    public DateTime SentAt   { get; set; } = DateTime.UtcNow;
}
