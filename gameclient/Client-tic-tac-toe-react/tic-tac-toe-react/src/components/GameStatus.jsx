import React from 'react';

/**
 * Component that displays the current game status:
 * - Current player's turn
 * - Winner message
 * - Draw/Tie message
 */
function GameStatus({ matchResult, currentPlayerName, isMyTurn, hostPlayer, guestPlayer }) {

  if (matchResult && matchResult !== 'draw') {
    const winnerName = matchResult === hostPlayer?.id
      ? hostPlayer?.name
      : guestPlayer?.name;
    return (
      <div className="status">
        <div className="winner-message">
          <p>{winnerName} wins!</p>
        </div>
      </div>
    );
  }

  if (matchResult === 'draw') {
    return (
      <div className="status">
        <div className="draw-message">
          <p>It&apos;s a draw!</p>
        </div>
      </div>
    );
  }

  const colorClass = isMyTurn ? 'host-player' : 'guest-player';

  return (
    <div className="status">
      <p className="turn-message">
        {isMyTurn
          ? <span className={colorClass}>Your turn!</span>
          : <>Waiting for <span className={colorClass}>{currentPlayerName}</span>…</>
        }
      </p>
    </div>
  );
}

export default GameStatus;