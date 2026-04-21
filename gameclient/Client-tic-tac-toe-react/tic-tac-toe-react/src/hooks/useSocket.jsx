import { useEffect, useCallback } from 'react';
import { useAtom } from 'jotai';
import * as socket from '../services/socketService';
import {
  onlineUsersAtom,
  pendingInvitationAtom,
  activeGameAtom,
  gameStateAtom,
  playersAtom,
  chatMessagesAtom,
} from '../store';

export function useSocket(token) {
  const [, setOnlineUsers]       = useAtom(onlineUsersAtom);
  const [, setPendingInvitation] = useAtom(pendingInvitationAtom);
  const [, setActiveGame]        = useAtom(activeGameAtom);
  const [, setGameState]         = useAtom(gameStateAtom);
  const [, setPlayers]           = useAtom(playersAtom);
  const [, setChatMessages]      = useAtom(chatMessagesAtom);

  useEffect(() => {
    if (!token) return;

    socket.setHandlers({
      onUsersUpdated: (users) => setOnlineUsers(users),

      onInvitationReceived: (invitation) => setPendingInvitation(invitation),

      onInvitationAccepted: (gameStart) => {
        setPendingInvitation(null);
        setChatMessages([]);
        _startGame(gameStart);
      },

      onInvitationRejected: (guestName) => {
        setPendingInvitation(null);
        alert(`${guestName} rechazo tu invitacion.`);
      },

      onGameStarted: (gameStart) => {
        setPendingInvitation(null);
        setChatMessages([]);
        _startGame(gameStart);
      },

      onMoveMade: (move) => {
        const positions = JSON.parse(move.currentPositionsJson);
        setGameState((prev) => ({
          ...prev,
          currentPositions: positions,
          matchResult:  move.matchResult ?? null,
          playerTurnId: move.nextPlayerTurnId,
        }));
      },

      onGameAbandoned: (abandoner) => {
        alert(`${abandoner} abandono la partida. Ganaste!`);
        setActiveGame(null);
        setGameState(null);
        setChatMessages([]);
      },

      onMessageReceived: (msg) => {
        setChatMessages((prev) => [...prev, msg]);
      },

      onError: (message) => console.error('[Hub Error]', message),
    });

    socket.startConnection(token).catch(console.error);

    return () => { socket.stopConnection(); };
  }, [token]);

  function _startGame(gameStart) {
    setActiveGame({
      gameplayId:  gameStart.gameplayId,
      hostUserId:  gameStart.hostUserId,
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

  const sendInvitation   = useCallback((id) => socket.sendInvitation(id),   []);
  const acceptInvitation = useCallback((id) => socket.acceptInvitation(id), []);
  const rejectInvitation = useCallback((id) => socket.rejectInvitation(id), []);
  const abandonGame      = useCallback((id) => socket.abandonGame(id),      []);
  const sendMessage      = useCallback((gameplayId, text) => socket.sendMessage(gameplayId, text), []);

  const makeMove = useCallback((gameplayId, positions, matchResult, nextTurnId) => {
    socket.makeMove(gameplayId, positions, matchResult, nextTurnId);
  }, []);

  return { sendInvitation, acceptInvitation, rejectInvitation, makeMove, abandonGame, sendMessage };
}
