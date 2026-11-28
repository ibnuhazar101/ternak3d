'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';

const field: React.CSSProperties = {
  width: '100%',
  background: '#0e1710',
  border: '1px solid #22372a',
  borderRadius: 9,
  padding: '11px 12px',
  color: '#e7f5e9',
  fontSize: 14,
  minHeight: 44,
  outline: 'none',
};

export default function LoginScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(email, name, password);
    } catch (err: any) {
      setError(err?.message ?? 'Gagal masuk');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at 50% 0%, #14261a 0%, #0b130d 60%)',
        padding: 20,
      }}
    >
      <form
        onSubmit={submit}
        style={{
          width: '100%',
          maxWidth: 370,
          background: '#0c150f',
          border: '1px solid #1e2f23',
          borderRadius: 16,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          boxShadow: '0 24px 60px rgba(0,0,0,.5)',
        }}
      >
        <div style={{ marginBottom: 4 }}>
          <h1 style={{ margin: 0, fontSize: 22, color: '#e7f5e9', letterSpacing: 0.3 }}>Ternak3D</h1>
          <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#7f9f88' }}>
            {mode === 'login' ? 'Masuk untuk mengelola kandang' : 'Buat akun admin pertama'}
          </p>
        </div>

        <input
          type="email"
          required
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={field}
        />

        {mode === 'register' && (
          <input
            type="text"
            required
            autoComplete="name"
            placeholder="Nama lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={field}
          />
        )}

        <input
          type="password"
          required
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={field}
        />

        {error && (
          <div
            style={{
              background: '#2a1414',
              border: '1px solid #7f2626',
              borderRadius: 8,
              padding: '9px 11px',
              color: '#fca5a5',
              fontSize: 12.5,
            }}
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          style={{
            background: busy ? '#2c4534' : '#4ade80',
            color: '#06210f',
            border: 'none',
            borderRadius: 9,
            padding: '12px 16px',
            fontSize: 14,
            fontWeight: 700,
            cursor: busy ? 'default' : 'pointer',
            minHeight: 44,
          }}
        >
          {busy ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Buat akun'}
        </button>

        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError('');
          }}
          style={{
            background: 'none',
            border: 'none',
            color: '#7f9f88',
            fontSize: 12.5,
            cursor: 'pointer',
            padding: 4,
          }}
        >
          {mode === 'login' ? 'Belum ada akun? Buat admin pertama' : 'Sudah punya akun? Masuk'}
        </button>
      </form>
    </div>
  );
}
