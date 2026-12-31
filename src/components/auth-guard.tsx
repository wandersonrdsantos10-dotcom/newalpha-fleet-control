
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function checkAccess() {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();

        if (!active) return;

        // Ausência de sessão significa que o usuário precisa fazer login.
        if (
          !user &&
          (!error ||
            error.name === 'AuthSessionMissingError' ||
            error.message.includes('Auth session missing'))
        ) {
          router.replace('/login');
          return;
        }

        if (error) {
          setMessage('Erro de autenticação: ' + error.message);
          setLoading(false);
          return;
        }

        if (!user) {
          router.replace('/login');
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role, active')
          .eq('id', user.id)
          .single();

        if (!active) return;

        if (profileError) {
          setMessage('Erro ao consultar perfil: ' + profileError.message);
          setLoading(false);
          return;
        }

        if (!profile || !profile.active) {
          setMessage('Usuário sem perfil ativo.');
          setLoading(false);
          return;
        }

        setAuthorized(true);
        setLoading(false);
      } catch {
        if (!active) return;
        setMessage('Erro inesperado ao verificar acesso.');
        setLoading(false);
      }
    }

    checkAccess();

    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return <div style={{ padding: 40 }}>Verificando acesso...</div>;
  }

  if (message) {
    return (
      <div style={{ padding: 40, color: 'red' }}>
        <h2>Problema no acesso</h2>
        <p>{message}</p>
      </div>
    );
  }

  if (!authorized) return null;

  return <>{children}</>;
}
