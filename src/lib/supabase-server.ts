import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createServerSupabase() {
  const store = await cookies();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return store.getAll();
      },

      setAll(
        values: {
          name: string;
          value: string;
          options?: Parameters<typeof store.set>[2];
        }[]
      ) {
        try {
          values.forEach(({ name, value, options }) => {
            store.set(name, value, options);
          });
        } catch {
          // Ignora alterações de cookies em componentes somente de leitura.
        }
      },
    },
  });
}