import { atom } from 'jotai';

// ── Cuadrado mágico

export const MAGIC_SQUARE = [
  [2, 7, 6],
  [9, 5, 1],
  [4, 3, 8],
];

export const getMagicValue = (position) => {
  const row = Math.floor(position / 3);
  const col = position % 3;
  return MAGIC_SQUARE[row][col];
};

export const getPositionFromMagicValue = (magicValue) => {
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 3; col++)
      if (MAGIC_SQUARE[row][col] === magicValue) return row * 3 + col;
  return -1;
};

// ── Autenticación 

// null = no ha iniciado sesión
// { token: string, user: { id, name, email } }
export const authAtom = atom(
  // Persiste el token al recargar la página mediante sessionStorage
  (() => {
    try {
      const raw = sessionStorage.getItem('auth');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })()
);

export const onlineUsersAtom = atom([]);

export const pendingInvitationAtom = atom(null);

export const activeGameAtom = atom(null);

// ── Estado del juego

export const initialGameState = {
  currentPositions: {
    hostPlayerMoves:  [],
    guestPlayerMoves: [],
    turnPlayerId:     null,
    winningLine:      [],
  },
  matchResult:  null,
  playerTurnId: null,
};

export const gameStateAtom = atom(initialGameState);

// ── Jugadores
export const playersAtom = atom({
  hostPlayer:  null, // { id, name }
  guestPlayer: null, // { id, name }
});

// ── Estadísticas de sesión e historial
export const sessionStatsAtom = atom({
  gamesPlayed:    0,
  hostPlayerWins: 0,
  guestPlayerWins: 0,
  draws:          0,
});

export const gamesHistoryAtom = atom([]);