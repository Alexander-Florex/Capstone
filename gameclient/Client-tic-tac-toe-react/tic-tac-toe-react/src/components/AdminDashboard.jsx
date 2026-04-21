import React, { useEffect, useState, useCallback } from 'react';
import { useAtom } from 'jotai';
import { authAtom, onlineUsersAtom } from '../store';
import { getAdminDashboard, getAdminUsers, changeUserRole } from '../services/apiService';

export default function AdminDashboard({ onLogout }) {
  const [auth]        = useAtom(authAtom);
  const [onlineUsers] = useAtom(onlineUsersAtom);
  const [data,    setData]    = useState(null);
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState('overview'); // 'overview' | 'users'
  const [error,   setError]   = useState('');

  const refresh = useCallback(async () => {
    try {
      const [dash, userList] = await Promise.all([
        getAdminDashboard(auth.token),
        getAdminUsers(auth.token),
      ]);
      setData(dash);
      setUsers(userList);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [auth?.token]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 10000); // auto-refresh every 10s
    return () => clearInterval(interval);
  }, [refresh]);

  async function handleRoleChange(userId, newRole) {
    try {
      await changeUserRole(auth.token, userId, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
    } catch (e) {
      alert('Error al cambiar rol: ' + e.message);
    }
  }

  if (loading) return <div style={styles.center}><p style={styles.loadingText}>Cargando dashboard...</p></div>;
  if (error)   return <div style={styles.center}><p style={{ color: '#ef4444' }}>{error}</p></div>;

  const stats = [
    { label: 'Usuarios online',  value: onlineUsers.length,      color: '#10b981' },
    { label: 'Partidas activas', value: data?.activeGamesCount ?? 0, color: '#4f46e5' },
    { label: 'Partidas hoy',     value: data?.gamesToday ?? 0,    color: '#f59e0b' },
    { label: 'Total partidas',   value: data?.totalGames ?? 0,    color: '#8b5cf6' },
    { label: 'Total usuarios',   value: data?.totalUsers ?? 0,    color: '#0d9488' },
    { label: 'Empates',          value: data?.drawsCount ?? 0,    color: '#64748b' },
  ];

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Panel de Administrador</h1>
          <p style={styles.subtitle}>Bienvenido, {auth?.user?.name} — actualiza cada 10 segundos</p>
        </div>
        <button style={styles.logoutBtn} onClick={onLogout}>Cerrar sesion</button>
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        {['overview', 'users'].map((t) => (
          <button
            key={t}
            style={{ ...styles.tab, ...(tab === t ? styles.tabActive : {}) }}
            onClick={() => setTab(t)}
          >
            {t === 'overview' ? 'Resumen' : 'Usuarios'}
          </button>
        ))}
        <button style={styles.refreshBtn} onClick={refresh}>↻ Actualizar</button>
      </div>

      {tab === 'overview' && (
        <>
          {/* Stats grid */}
          <div style={styles.statsGrid}>
            {stats.map((s) => (
              <div key={s.label} style={styles.statCard}>
                <div style={{ ...styles.statValue, color: s.color }}>{s.value}</div>
                <div style={styles.statLabel}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Online users */}
          <div style={styles.section}>
            <h2 style={styles.sectionTitle}>Usuarios conectados ahora ({onlineUsers.length})</h2>
            {onlineUsers.length === 0
              ? <p style={styles.empty}>Nadie conectado en este momento.</p>
              : (
                <div style={styles.pillRow}>
                  {onlineUsers.map((u) => (
                    <span key={u.userId} style={styles.pill}>{u.userName}</span>
                  ))}
                </div>
              )}
          </div>

          {/* Active games */}
          <div style={styles.section}>
            <h2 style={styles.sectionTitle}>Partidas activas ({data?.activeGamesCount ?? 0})</h2>
            {(data?.activeGames ?? []).length === 0
              ? <p style={styles.empty}>No hay partidas en curso.</p>
              : (
                <div style={styles.tableWrap}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        {['ID Partida', 'Host', 'Guest', 'Iniciada'].map((h) => (
                          <th key={h} style={styles.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.activeGames.map((g, i) => (
                        <tr key={g.id} style={{ background: i % 2 === 0 ? '#f9fafb' : '#fff' }}>
                          <td style={styles.td}><code style={styles.code}>{g.id?.slice(-8)}</code></td>
                          <td style={styles.td}>{g.hostPlayer?.slice(-6)}</td>
                          <td style={styles.td}>{g.guestPlayer?.slice(-6)}</td>
                          <td style={styles.td}>{new Date(g.createdDate).toLocaleTimeString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
          </div>

          {/* Top players */}
          <div style={styles.section}>
            <h2 style={styles.sectionTitle}>Top jugadores (por victorias)</h2>
            {(data?.topPlayers ?? []).length === 0
              ? <p style={styles.empty}>Aun no hay partidas completadas.</p>
              : (
                <div style={styles.tableWrap}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        {['#', 'Jugador', 'Victorias'].map((h) => (
                          <th key={h} style={styles.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.topPlayers.map((p, i) => (
                        <tr key={p.userId} style={{ background: i % 2 === 0 ? '#f9fafb' : '#fff' }}>
                          <td style={styles.td}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</td>
                          <td style={styles.td}><strong>{p.name}</strong></td>
                          <td style={styles.td}>{p.wins}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
          </div>
        </>
      )}

      {tab === 'users' && (
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Todos los usuarios registrados ({users.length})</h2>
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {['Nombre', 'Email', 'Rol', 'Registrado', 'Accion'].map((h) => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u, i) => (
                  <tr key={u.id} style={{ background: i % 2 === 0 ? '#f9fafb' : '#fff' }}>
                    <td style={styles.td}><strong>{u.name}</strong></td>
                    <td style={styles.td}>{u.email}</td>
                    <td style={styles.td}>
                      <span style={{ ...styles.roleBadge, ...(u.role === 'admin' ? styles.roleAdmin : styles.rolePlayer) }}>
                        {u.role}
                      </span>
                    </td>
                    <td style={styles.td}>{new Date(u.registerDate).toLocaleDateString()}</td>
                    <td style={styles.td}>
                      {u.id !== auth?.user?.id && (
                        <button
                          style={styles.roleBtn}
                          onClick={() => handleRoleChange(u.id, u.role === 'admin' ? 'player' : 'admin')}
                        >
                          {u.role === 'admin' ? 'Quitar admin' : 'Hacer admin'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  page:      { maxWidth: 960, margin: '0 auto', padding: '24px 16px', fontFamily: 'Arial, sans-serif' },
  center:    { display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' },
  loadingText: { color: '#6b7280', fontSize: 16 },
  header:    { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  title:     { margin: 0, fontSize: 24, fontWeight: 700, color: '#1a1a2e' },
  subtitle:  { margin: '4px 0 0', fontSize: 13, color: '#6b7280' },
  logoutBtn: { padding: '8px 16px', borderRadius: 8, border: 'none', background: '#ef4444', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  tabs:      { display: 'flex', gap: 8, marginBottom: 20, alignItems: 'center' },
  tab:       { padding: '8px 18px', borderRadius: 8, border: '1.5px solid #d1d5db', background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 500, color: '#374151' },
  tabActive: { background: '#4f46e5', color: '#fff', border: '1.5px solid #4f46e5' },
  refreshBtn:{ marginLeft: 'auto', padding: '7px 14px', borderRadius: 8, border: '1.5px solid #d1d5db', background: '#fff', cursor: 'pointer', fontSize: 13 },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14, marginBottom: 24 },
  statCard:  { background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12, padding: '16px 12px', textAlign: 'center', boxShadow: '0 1px 4px rgba(0,0,0,.06)' },
  statValue: { fontSize: 36, fontWeight: 800, lineHeight: 1 },
  statLabel: { fontSize: 12, color: '#6b7280', marginTop: 6 },
  section:   { background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12, padding: '18px 20px', marginBottom: 18 },
  sectionTitle: { margin: '0 0 14px', fontSize: 16, fontWeight: 700, color: '#1a1a2e' },
  empty:     { color: '#9ca3af', fontSize: 13 },
  pillRow:   { display: 'flex', flexWrap: 'wrap', gap: 8 },
  pill:      { background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', borderRadius: 20, padding: '4px 12px', fontSize: 13, fontWeight: 600 },
  tableWrap: { overflowX: 'auto' },
  table:     { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th:        { textAlign: 'left', padding: '8px 12px', background: '#f3f4f6', color: '#374151', fontWeight: 600, borderBottom: '1.5px solid #e5e7eb' },
  td:        { padding: '9px 12px', borderBottom: '1px solid #f3f4f6', color: '#1f2937', verticalAlign: 'middle' },
  code:      { background: '#f3f4f6', padding: '2px 6px', borderRadius: 4, fontFamily: 'monospace', fontSize: 12 },
  roleBadge: { display: 'inline-block', padding: '2px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 },
  roleAdmin: { background: '#ede9fe', color: '#7c3aed', border: '1px solid #c4b5fd' },
  rolePlayer:{ background: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd' },
  roleBtn:   { padding: '4px 12px', borderRadius: 6, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 600 },
};
