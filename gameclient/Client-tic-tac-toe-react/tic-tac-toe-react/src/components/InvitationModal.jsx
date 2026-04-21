import React from 'react';

export default function InvitationModal({ invitation, onAccept, onReject }) {
  if (!invitation) return null;

  return (
    <div style={overlay}>
      <div style={card}>
        <p style={title}>Game Invitation</p>
        <p style={body}>
          <strong>{invitation.hostUserName}</strong> is challenging you to a game of Tic-Tac-Toe!
        </p>
        <div style={buttons}>
          <button style={acceptBtn} onClick={() => onAccept(invitation.hostUserId)}>
            Accept
          </button>
          <button style={rejectBtn} onClick={() => onReject(invitation.hostUserId)}>
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}

const overlay = {
  position: 'fixed', inset: 0,
  background: 'rgba(0,0,0,0.45)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  zIndex: 1000,
};
const card = {
  background: '#fff', borderRadius: 12,
  padding: '2rem 2rem 1.5rem',
  width: 320, textAlign: 'center',
  boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
};
const title  = { fontSize: 18, fontWeight: 700, margin: '0 0 8px', color: '#1a1a2e' };
const body   = { fontSize: 14, color: '#444', margin: '0 0 20px' };
const buttons = { display: 'flex', gap: 12 };
const acceptBtn = {
  flex: 1, padding: '10px 0', borderRadius: 8, border: 'none',
  background: '#4f46e5', color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer',
};
const rejectBtn = {
  flex: 1, padding: '10px 0', borderRadius: 8,
  border: '1.5px solid #ddd', background: '#fff',
  color: '#555', fontSize: 14, cursor: 'pointer',
};
