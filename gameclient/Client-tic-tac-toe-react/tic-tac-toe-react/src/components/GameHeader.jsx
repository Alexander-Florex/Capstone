import React from 'react';
import { useAtom } from 'jotai';
import { authAtom } from '../store';

function GameHeader({ onBackToLobby }) {
  const [auth] = useAtom(authAtom);

  return (
    <div className="game-header">
      <div>
        <h1 className="title">Tic Tac Toe</h1>
        <p className="subtitle">Playing as: {auth?.user?.name}</p>
      </div>
      <button onClick={onBackToLobby} className="change-players-button">
        Back to Lobby
      </button>
    </div>
  );
}

export default GameHeader;
