import { useEffect, useCallback } from 'react';
import { useAtom } from 'jotai';
import * as socket from '../services/socketService';
import {
  onlineUsersAtom,
  pendingInvitationAtom,
  activeGameAtom,
  gameStateAtom,
  playersAtom,
} from '../store';
import { getMagicValue } from '../store';

// Funcion que conecta el socketService de SignalR al estado de React.
export function useSocket(token) {
  const [, setOnlineUsers]       = useAtom(onlineUsersAtom);
  const [, setPendingInvitation] = useAtom(pendingInvitationAtom);
  const [, setActiveGame]        = useAtom(activeGameAtom);
  const [, setGameState]         = useAtom(gameStateAtom);
  const [, setPlayers]           = useAtom(playersAtom);

  useEffect(() => {
    if (!token) return;

    // Registra todos los handlers de servidor → cliente antes de conectar
    socket.setHandlers({
      onUsersUpdated: (users) => setOnlineUsers(users),

      onInvitationReceived: (invitation) => setPendingInvitation(invitation),

      // El anfitrión recibe esto cuando el invitado acepta
      onInvitationAccepted: (gameStart) => {
        setPendingInvitation(null);
        _startGame(gameStart);
      },

      onInvitationRejected: (guestName) => {
        setPendingInvitation(null);
        alert(`${guestName} rechazó tu invitación.`);
      },

      // El invitado recibe esto después de aceptar
      onGameStarted: (gameStart) => {
        setPendingInvitation(null);
        _startGame(gameStart);
      },

      onMoveMade: (move) => {
        const positions = JSON.parse(move.currentPositionsJson);
        setGameState((prev) => ({
          ...prev,
          currentPositions: positions,
          matchResult: move.matchResult ?? null,
          playerTurnId: move.nextPlayerTurnId,
        }));
      },

      onGameAbandoned: (abandoner) => {
        alert(`${abandoner} abandonó la partida. ¡Ganaste!`);
        setActiveGame(null);
        setGameState(null);
      },

      onError: (message) => console.error('[Error del Hub]', message),
    });

    socket.startConnection(token).catch(console.error);

    return () => {
      socket.stopConnection();
    };
  }, [token]); // se ejecuta de nuevo solo si cambia el token

  // ── Helpers 

  function _startGame(gameStart) {
    setActiveGame({
      gameplayId: gameStart.gameplayId,
      hostUserId: gameStart.hostUserId,
      guestUserId: gameStart.guestUserId,
    });
    setPlayers({
      hostPlayer:  { id: gameStart.hostUserId,  name: gameStart.hostUserName  },
      guestPlayer: { id: gameStart.guestUserId, name: gameStart.guestUserName },
    });
    setGameState({
      currentPositions: {
        hostPlayerMoves:  [],
        guestPlayerMoves: [],
        turnPlayerId:     gameStart.firstTurnUserId,
        winningLine:      [],
      },
      matchResult:  null,
      playerTurnId: gameStart.firstTurnUserId,
    });
  }

  const sendInvitation   = useCallback((targetUserId) => socket.sendInvitation(targetUserId),   []);
  const acceptInvitation = useCallback((hostUserId)   => socket.acceptInvitation(hostUserId),   []);
  const rejectInvitation = useCallback((hostUserId)   => socket.rejectInvitation(hostUserId),   []);
  const abandonGame      = useCallback((gameplayId)   => socket.abandonGame(gameplayId),        []);

  const makeMove = useCallback((gameplayId, currentPositions, matchResult, nextTurnId) => {
    socket.makeMove(gameplayId, currentPositions, matchResult, nextTurnId);
  }, []);

  return { sendInvitation, acceptInvitation, rejectInvitation, makeMove, abandonGame };
}