import * as signalR from '@microsoft/signalr';

const HUB_URL = (import.meta.env.VITE_API_URL ?? '') + '/hubs/game';

let _connection = null;

// ── Registro de callbacks de eventos
// Los componentes registran sus handlers aquí; socketService los llama cuando llegan eventos.
const _handlers = {
  onUsersUpdated:       null, // (users: OnlineUserDto[]) => void
  onInvitationReceived: null, // (invitation: InvitationDto) => void
  onInvitationAccepted: null, // (gameStart: GameStartDto) => void
  onInvitationRejected: null, // (guestName: string) => void
  onGameStarted:        null, // (gameStart: GameStartDto) => void  ← recibido por el invitado
  onMoveMade:           null, // (move: MoveResultDto) => void
  onGameAbandoned:      null, // (abandoner: string) => void
  onError:              null, // (message: string) => void
};

// ── Connection lifecycle

/**
 * Abre la conexión WebSocket a GameHub.
 * El token JWT se pasa como parámetro de consulta porque WebSockets no pueden
 * enviar cabeceras HTTP personalizadas (este es el patrón estándar de SignalR).
 * @param {string} token - JWT de la respuesta de login
 */

export async function startConnection(token) {
  if (_connection) return;

  _connection = new signalR.HubConnectionBuilder()
    .withUrl(HUB_URL, {
      // Pasa el token como ?access_token=... para el middleware JwtBearer del servidor
      accessTokenFactory: () => token,
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000]) // estrategia de reintentos (ms)
    .configureLogging(signalR.LogLevel.Information)
    .build();

  // ── Registra listeners de eventos servidor → cliente
  _connection.on('UsersUpdated',       (users)       => _handlers.onUsersUpdated?.(users));
  _connection.on('InvitationReceived', (invitation)  => _handlers.onInvitationReceived?.(invitation));
  _connection.on('InvitationAccepted', (gameStart)   => _handlers.onInvitationAccepted?.(gameStart));
  _connection.on('InvitationRejected', (guestName)   => _handlers.onInvitationRejected?.(guestName));
  _connection.on('GameStarted',        (gameStart)   => _handlers.onGameStarted?.(gameStart));
  _connection.on('MoveMade',           (move)        => _handlers.onMoveMade?.(move));
  _connection.on('GameAbandoned',      (abandoner)   => _handlers.onGameAbandoned?.(abandoner));
  _connection.on('Error',              (message)     => _handlers.onError?.(message));

  _connection.onreconnecting(() =>
    console.warn('[Socket] Reconectando...'));
  _connection.onreconnected(() =>
    console.info('[Socket] Reconectado.'));
  _connection.onclose(() => {
    console.warn('[Socket] Conexión cerrada.');
    _connection = null;
  });

  await _connection.start();
  console.info('[Socket] Conectado a GameHub.');
}

export async function stopConnection() {
  await _connection?.stop();
  _connection = null;
}

// ── Invocaciones de Cliente → Servidor

// Invitando a otro usuario a una partida.
export const sendInvitation     = (targetUserId)        => _connection?.invoke('SendInvitation', targetUserId);

// Acepta la invitación (te conviertes en el invitado).
export const acceptInvitation   = (hostUserId)          => _connection?.invoke('AcceptInvitation', hostUserId);

// Rechaza la invitación.
export const rejectInvitation   = (hostUserId)          => _connection?.invoke('RejectInvitation', hostUserId);

// Funcion que envía un movimiento completado al servidor.
// @param {string} gameplayId
// @param {object} currentPositions - objeto JS
// @param {string|null} matchResult - null | userId | 'draw'
// @param {string} nextPlayerTurnId
export function makeMove(gameplayId, currentPositions, matchResult, nextPlayerTurnId) {
  return _connection?.invoke(
    'MakeMove',
    gameplayId,
    JSON.stringify(currentPositions),
    matchResult ?? null,
    nextPlayerTurnId,
  );
}

// Notifica al servidor que estás abandonando una partida activa.
export const abandonGame = (gameplayId) => _connection?.invoke('AbandonGame', gameplayId);

// ── Registro de handlers

export function setHandlers(handlers) {
  Object.assign(_handlers, handlers);
}

export const isConnected = () =>
  _connection?.state === signalR.HubConnectionState.Connected;