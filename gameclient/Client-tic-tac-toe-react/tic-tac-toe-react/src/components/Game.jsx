import React from 'react';
import { useAtom } from 'jotai';
import { authAtom } from '../store';
import GameHeader     from './GameHeader.jsx';
import GameStatus     from './GameStatus.jsx';
import GameBoard      from './GameBoard.jsx';
import PlayersInfo    from './PlayersInfo.jsx';
import SessionStats   from './SessionStats.jsx';
import GamesHistory   from './GamesHistory.jsx';
import GameStateDebug from './GameStateDebug.jsx';
import Chat           from './Chat.jsx';

function Game({
  board,
  players,
  currentPositions,
  matchResult,
  sessionStats,
  gamesHistory,
  isMyTurn,
  isHost,
  activeGame,
  handleClick,
  setActiveGame,
  onAbandon,
  onSendMessage,
}) {
  const [auth] = useAtom(authAtom);

  const currentPlayerName = currentPositions?.turnPlayerId === players?.hostPlayer?.id
    ? players?.hostPlayer?.name
    : players?.guestPlayer?.name;

  const hostSum  = (currentPositions?.hostPlayerMoves  ?? []).reduce((a, b) => a + b, 0);
  const guestSum = (currentPositions?.guestPlayerMoves ?? []).reduce((a, b) => a + b, 0);

  const handleBackToLobby = () => setActiveGame(null);

  return (
    <div className="container">
      <div className="game-card">

        <GameHeader onBackToLobby={handleBackToLobby} />

        <GameStatus
          matchResult={matchResult}
          currentPlayerName={currentPlayerName}
          isMyTurn={isMyTurn}
          hostPlayer={players?.hostPlayer}
          guestPlayer={players?.guestPlayer}
        />

        <GameBoard
          board={board}
          winningLine={currentPositions?.winningLine ?? []}
          matchResult={matchResult}
          onCellClick={handleClick}
          disabled={!isMyTurn}
        />

        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          {!matchResult && (
            <button
              onClick={onAbandon}
              className="reset-button"
              style={{ background: '#dc2626', flex: 1 }}
            >
              Abandonar partida
            </button>
          )}
          {matchResult && (
            <button
              onClick={handleBackToLobby}
              className="reset-button"
              style={{ flex: 1 }}
            >
              Volver al lobby
            </button>
          )}
        </div>

        {/* Real-time chat */}
        <Chat
          gameplayId={activeGame?.gameplayId}
          onSendMessage={onSendMessage}
        />

        <PlayersInfo
          hostPlayer={players?.hostPlayer}
          guestPlayer={players?.guestPlayer}
          hostPlayerMoves={currentPositions?.hostPlayerMoves ?? []}
          guestPlayerMoves={currentPositions?.guestPlayerMoves ?? []}
          hostSum={hostSum}
          guestSum={guestSum}
        />

        {players?.hostPlayer && players?.guestPlayer && (
          <SessionStats
            stats={sessionStats}
            hostPlayer={players.hostPlayer}
            guestPlayer={players.guestPlayer}
          />
        )}

        <GamesHistory games={gamesHistory} />

        <GameStateDebug
          currentPositions={currentPositions}
          matchResult={matchResult}
          id={activeGame?.gameplayId}
          updateDate={Date.now()}
        />

      </div>
    </div>
  );
}

export default Game;
