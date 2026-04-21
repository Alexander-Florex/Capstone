import React from 'react';
import { useAtom } from 'jotai';
import {
  authAtom,
  activeGameAtom,
  pendingInvitationAtom,
} from './store';
import { useSocket }      from './hooks/useSocket';
import { useGameLogic }   from './hooks/useGameLogic';
import AuthScreen         from './components/AuthScreen.jsx';
import Lobby              from './components/Lobby.jsx';
import InvitationModal    from './components/InvitationModal.jsx';
import Game               from './components/Game.jsx';
import AdminDashboard     from './components/AdminDashboard.jsx';

export default function App() {
  const [auth, setAuth]     = useAtom(authAtom);
  const [activeGame]        = useAtom(activeGameAtom);
  const [pendingInvitation] = useAtom(pendingInvitationAtom);

  const {
    sendInvitation, acceptInvitation, rejectInvitation,
    abandonGame, sendMessage,
  } = useSocket(auth?.token);

  const gameLogic = useGameLogic();

  function handleLogout() {
    sessionStorage.removeItem('auth');
    setAuth(null);
  }

  // 1. Not logged in
  if (!auth) return <AuthScreen />;

  // 2. Admin role → show admin dashboard
  if (auth.user?.role === 'admin' && !activeGame) {
    return (
      <>
        <AdminDashboard onLogout={handleLogout} />
        <InvitationModal
          invitation={pendingInvitation}
          onAccept={acceptInvitation}
          onReject={rejectInvitation}
        />
      </>
    );
  }

  // 3. Active game → show board
  if (activeGame) {
    return (
      <>
        <Game
          {...gameLogic}
          onAbandon={() => {
            abandonGame(activeGame.gameplayId);
            gameLogic.setActiveGame(null);
          }}
          onSendMessage={sendMessage}
        />
        <InvitationModal
          invitation={pendingInvitation}
          onAccept={acceptInvitation}
          onReject={rejectInvitation}
        />
      </>
    );
  }

  // 4. Logged in, player role, no active game → lobby
  return (
    <>
      <Lobby onInvite={sendInvitation} onLogout={handleLogout} />
      <InvitationModal
        invitation={pendingInvitation}
        onAccept={acceptInvitation}
        onReject={rejectInvitation}
      />
    </>
  );
}
