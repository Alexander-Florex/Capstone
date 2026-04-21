import { useAtom } from 'jotai';
import { useMemo } from 'react';
import {
  gameStateAtom,
  playersAtom,
  sessionStatsAtom,
  gamesHistoryAtom,
  activeGameAtom,
  authAtom,
  getMagicValue,
} from '../store';
import { reconstructBoard, checkWinnerWithMagicSquare, isBoardFull } from '../gameLogic';
import { makeMove as socketMakeMove } from '../services/socketService';

// Hook de lógica del juego
export function useGameLogic() {
  const [auth]                       = useAtom(authAtom);
  const [gameState, setGameState]    = useAtom(gameStateAtom);
  const [players]                    = useAtom(playersAtom);
  const [sessionStats, setStats]     = useAtom(sessionStatsAtom);
  const [gamesHistory, setHistory]   = useAtom(gamesHistoryAtom);
  const [activeGame, setActiveGame]  = useAtom(activeGameAtom);

  const { currentPositions, matchResult } = gameState ?? {};

  // Aca se reconstruye el tablero visual a partir de los valores almacenados del cuadrado mágico
  const board = useMemo(
    () => reconstructBoard(
      currentPositions?.hostPlayerMoves  ?? [],
      currentPositions?.guestPlayerMoves ?? [],
    ),
    [currentPositions?.hostPlayerMoves, currentPositions?.guestPlayerMoves],
  );

  const myUserId     = auth?.user?.id;
  const isMyTurn     = currentPositions?.turnPlayerId === myUserId;
  const isHost       = players?.hostPlayer?.id === myUserId;

  const currentPlayerName =
    currentPositions?.turnPlayerId === players?.hostPlayer?.id
      ? players?.hostPlayer?.name
      : players?.guestPlayer?.name;

  // ── Manejador de clic en celda

  function handleClick(position) {
    // Se bloquea el clic si: no es tu turno, celda ocupada, o juego terminado
    if (!isMyTurn || board[position] || matchResult) return;

    const magicValue = getMagicValue(position);

    const newHostMoves  = isHost
      ? [...(currentPositions.hostPlayerMoves  ?? []), magicValue]
      : currentPositions.hostPlayerMoves ?? [];
    const newGuestMoves = !isHost
      ? [...(currentPositions.guestPlayerMoves ?? []), magicValue]
      : currentPositions.guestPlayerMoves ?? [];

    const myMoves       = isHost ? newHostMoves : newGuestMoves;
    const winnerResult  = checkWinnerWithMagicSquare(myMoves);
    const draw          = !winnerResult && isBoardFull(newHostMoves, newGuestMoves);

    const newMatchResult = winnerResult ? myUserId : draw ? 'draw' : null;
    const winningLine    = winnerResult?.winningPositions ?? [];
    const nextTurnId     = newMatchResult
      ? myUserId
      : (isHost ? players.guestPlayer.id : players.hostPlayer.id);

    const newPositions = {
      hostPlayerMoves:  newHostMoves,
      guestPlayerMoves: newGuestMoves,
      turnPlayerId:     nextTurnId,
      winningLine,
    };

    // 1. Actualiza el estado local inmediatamente
    setGameState((prev) => ({
      ...prev,
      currentPositions: newPositions,
      matchResult:  newMatchResult,
      playerTurnId: nextTurnId,
    }));

    // 2. Envía el movimiento al servidor → el servidor lo reenvía al oponente
    socketMakeMove(
      activeGame?.gameplayId,
      newPositions,
      newMatchResult,
      nextTurnId,
    );

    // 3. Si el juego terminó, actualiza las estadísticas locales y el historial
    if (newMatchResult) {
      const hostWon  = newMatchResult === players.hostPlayer.id;
      const guestWon = newMatchResult === players.guestPlayer.id;
      setStats((s) => ({
        gamesPlayed:     s.gamesPlayed + 1,
        hostPlayerWins:  s.hostPlayerWins  + (hostWon  ? 1 : 0),
        guestPlayerWins: s.guestPlayerWins + (guestWon ? 1 : 0),
        draws:           s.draws           + (newMatchResult === 'draw' ? 1 : 0),
      }));
      setHistory((h) => [{
        id:          activeGame?.gameplayId,
        hostPlayer:  players.hostPlayer,
        guestPlayer: players.guestPlayer,
        matchResult: newMatchResult,
        updateDate:  Date.now(),
      }, ...h]);
    }
  }

  return {
    board,
    gameState,
    players,
    sessionStats,
    gamesHistory,
    matchResult,
    currentPositions,
    currentPlayerName,
    isMyTurn,
    isHost,
    activeGame,
    handleClick,
    setActiveGame,
  };
}