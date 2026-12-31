
'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('wanderson.rdsantos10@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError(loginError.message);
        setLoading(false);
        return;
      }

      if (!data.session) {
        setError('Login realizado, mas nenhuma sessão foi criada.');
        setLoading(false);
        return;
      }

      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !sessionData.session) {
        setError('Não foi possível manter sua sessão. Tente novamente.');
        setLoading(false);
        return;
      }

      window.location.assign('/');
    } catch (err) {
      setError('Erro inesperado ao realizar login.');
      setLoading(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: 13,
    margin: '8px 0 18px',
    background: '#ffffff',
    color: '#172033',
    border: '1px solid #aab8c8',
    borderRadius: 8,
    fontSize: 16,
    boxSizing: 'border-box',
  };

  return (
    <main style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      background: '#081321',
      padding: 20
    }}>
      <form onSubmit={handleLogin} style={{
        width: '100%',
        maxWidth: 420,
        padding: 36,
        borderRadius: 16,
        background: '#122238',
        color: 'white',
        boxSizing: 'border-box'
      }}>
        <h1>NEWALPHA</h1>
        <h2>FLEET CONTROL</h2>
        <p style={{ color: '#aab8c8' }}>Acesso seguro ao sistema</p>

        <label>E-mail</label>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
          style={inputStyle}
        />

        <label>Senha</label>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
          style={inputStyle}
        />

        {error && (
          <p style={{ color: '#ff7777', overflowWrap: 'anywhere' }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: 14,
            background: '#16a36a',
            color: 'white',
            border: 0,
            borderRadius: 8,
            cursor: 'pointer'
          }}
        >
          {loading ? 'Entrando...' : 'ENTRAR'}
        </button>
      </form>
    </main>
  );
}
