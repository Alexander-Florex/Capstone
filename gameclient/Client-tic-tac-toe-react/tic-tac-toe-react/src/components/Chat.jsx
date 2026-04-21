import React, { useState, useRef, useEffect } from 'react';
import { useAtom } from 'jotai';
import { chatMessagesAtom, authAtom } from '../store';

export default function Chat({ gameplayId, onSendMessage }) {
  const [messages]    = useAtom(chatMessagesAtom);
  const [auth]        = useAtom(authAtom);
  const [text, setText] = useState('');
  const bottomRef     = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleSend(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendMessage(gameplayId, trimmed);
    setText('');
  }

  const myId = auth?.user?.id;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.headerDot} />
        Chat en tiempo real
      </div>

      <div style={styles.messages}>
        {messages.length === 0 && (
          <p style={styles.empty}>No hay mensajes aun. Saluda a tu oponente!</p>
        )}
        {messages.map((msg, i) => {
          const isMine = msg.senderId === myId;
          return (
            <div key={i} style={{ ...styles.bubble, ...(isMine ? styles.bubbleMine : styles.bubbleOther) }}>
              {!isMine && <span style={styles.senderName}>{msg.senderName}</span>}
              <span style={styles.msgText}>{msg.text}</span>
              <span style={styles.time}>
                {new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} style={styles.form}>
        <input
          style={styles.input}
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escribe un mensaje..."
          maxLength={300}
        />
        <button type="submit" style={styles.btn} disabled={!text.trim()}>
          Enviar
        </button>
      </form>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex', flexDirection: 'column',
    border: '1.5px solid #e5e7eb', borderRadius: 12,
    overflow: 'hidden', background: '#fff',
    marginTop: 16, height: 320,
  },
  header: {
    padding: '8px 14px', background: '#4f46e5', color: '#fff',
    fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 7,
  },
  headerDot: {
    width: 8, height: 8, borderRadius: '50%', background: '#86efac',
  },
  messages: {
    flex: 1, overflowY: 'auto', padding: '10px 12px',
    display: 'flex', flexDirection: 'column', gap: 8,
    background: '#f9fafb',
  },
  empty: { color: '#9ca3af', fontSize: 12, textAlign: 'center', marginTop: 20 },
  bubble: {
    maxWidth: '80%', padding: '6px 10px', borderRadius: 10,
    display: 'flex', flexDirection: 'column', gap: 2,
  },
  bubbleMine: {
    alignSelf: 'flex-end', background: '#4f46e5', color: '#fff',
    borderBottomRightRadius: 2,
  },
  bubbleOther: {
    alignSelf: 'flex-start', background: '#e0e7ff', color: '#1e1b4b',
    borderBottomLeftRadius: 2,
  },
  senderName: { fontSize: 10, fontWeight: 700, opacity: 0.7 },
  msgText:   { fontSize: 13 },
  time:      { fontSize: 10, opacity: 0.6, alignSelf: 'flex-end' },
  form: {
    display: 'flex', gap: 6, padding: '8px 10px',
    borderTop: '1px solid #e5e7eb', background: '#fff',
  },
  input: {
    flex: 1, padding: '7px 10px', borderRadius: 8,
    border: '1.5px solid #d1d5db', fontSize: 13, outline: 'none',
  },
  btn: {
    padding: '7px 16px', borderRadius: 8, border: 'none',
    background: '#4f46e5', color: '#fff', fontSize: 13,
    fontWeight: 600, cursor: 'pointer',
  },
};
