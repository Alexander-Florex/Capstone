import React, { useState } from 'react';
import { useAtom } from 'jotai';
import { authAtom } from '../store';
import { login, register } from '../services/apiService';

export default function AuthScreen() {
  const [, setAuth]   = useAtom(authAtom);
  const [mode, setMode]     = useState('login');
  const [name, setName]     = useState('');
  const [email, setEmail]   = useState('');
  const [password, setPass] = useState('');
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        await register(name, email, password);
      }
      const { token, user } = await login(email, password);
      const auth = { token, user };
      sessionStorage.setItem('auth', JSON.stringify(auth));
      setAuth(auth);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>Tic-Tac-Toe Online</h1>
        <h2 style={styles.subtitle}>{isRegister ? 'Create account' : 'Sign in'}</h2>

        <form onSubmit={handleSubmit} style={styles.form}>
          {isRegister && (
            <input
              style={styles.input}
              type="text"
              placeholder="Display name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}
          <input
            style={styles.input}
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            style={styles.input}
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPass(e.target.value)}
            required
          />

          {error && <p style={styles.error}>{error}</p>}

          <button style={styles.button} type="submit" disabled={loading}>
            {loading ? 'Please wait…' : isRegister ? 'Register & Play' : 'Sign In'}
          </button>
        </form>

        <p style={styles.toggle}>
          {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          <span
            style={styles.link}
            onClick={() => { setMode(isRegister ? 'login' : 'register'); setError(''); }}
          >
            {isRegister ? 'Sign in' : 'Register'}
          </span>
        </p>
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
    padding: '2.5rem 2rem',
    width: 340,
    boxShadow: '0 4px 24px rgba(0,0,0,0.10)',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  title: {
    margin: 0,
    fontSize: 22,
    fontWeight: 600,
    textAlign: 'center',
    color: '#1a1a2e',
  },
  subtitle: {
    margin: '0 0 8px',
    fontSize: 15,
    fontWeight: 400,
    textAlign: 'center',
    color: '#555',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  input: {
    padding: '10px 12px',
    borderRadius: 8,
    border: '1.5px solid #ddd',
    fontSize: 14,
    outline: 'none',
  },
  button: {
    marginTop: 4,
    padding: '11px 0',
    borderRadius: 8,
    border: 'none',
    background: '#4f46e5',
    color: '#fff',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
  },
  error: {
    margin: 0,
    color: '#dc2626',
    fontSize: 13,
  },
  toggle: {
    textAlign: 'center',
    fontSize: 13,
    color: '#666',
    marginTop: 4,
  },
  link: {
    color: '#4f46e5',
    cursor: 'pointer',
    fontWeight: 600,
  },
};
