import React from 'react';
import { useAtom } from 'jotai';
import { onlineUsersAtom, authAtom } from '../store';

export default function Lobby({ onInvite, onLogout }) {
  const [auth]        = useAtom(authAtom);
  const [onlineUsers] = useAtom(onlineUsersAtom);

  const others = onlineUsers.filter((u) => u.userId !== auth?.user?.id);

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div>
            <h2 style={styles.title}>Game Lobby</h2>
            <p style={styles.welcome}>Welcome, <strong>{auth?.user?.name}</strong></p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={styles.badge}>{others.length} online</span>
            <button onClick={onLogout} style={{ padding: "4px 12px", borderRadius: 6, border: "1.5px solid #fca5a5", background: "#fff", color: "#ef4444", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Salir</button>
          </div>
        </div>

        {others.length === 0 ? (
          <p style={styles.empty}>No other players are online yet. Share the link!</p>
        ) : (
          <ul style={styles.list}>
            {others.map((user) => (
              <li key={user.userId} style={styles.item}>
                <div style={styles.avatar}>{user.userName[0].toUpperCase()}</div>
                <span style={styles.name}>{user.userName}</span>
                <button
                  style={styles.inviteBtn}
                  onClick={() => onInvite(user.userId)}
                >
                  Invite
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f0f2f5',
  },
  card: {
    background: '#fff',
    borderRadius: 12,
    padding: '2rem',
    width: 400,
    boxShadow: '0 4px 24px rgba(0,0,0,0.10)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  title: { margin: 0, fontSize: 20, fontWeight: 700, color: '#1a1a2e' },
  welcome: { margin: '4px 0 0', fontSize: 13, color: '#666' },
  badge: {
    background: '#ecfdf5',
    color: '#059669',
    border: '1px solid #a7f3d0',
    borderRadius: 20,
    padding: '3px 10px',
    fontSize: 12,
    fontWeight: 600,
  },
  empty: { color: '#888', textAlign: 'center', fontSize: 14, padding: '24px 0' },
  list: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '10px 12px',
    borderRadius: 8,
    background: '#f9fafb',
    border: '1px solid #e5e7eb',
  },
  avatar: {
    width: 36, height: 36, borderRadius: '50%',
    background: '#4f46e5', color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 700, fontSize: 15, flexShrink: 0,
  },
  name: { flex: 1, fontSize: 14, fontWeight: 500, color: '#1a1a2e' },
  inviteBtn: {
    padding: '6px 14px',
    borderRadius: 6,
    border: 'none',
    background: '#4f46e5',
    color: '#fff',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
  },
};
