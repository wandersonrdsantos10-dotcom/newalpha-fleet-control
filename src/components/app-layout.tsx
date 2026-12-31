
'use client';

import { usePathname } from 'next/navigation';
import { Sidebar } from '@/components/sidebar';
import { AuthGuard } from '@/components/auth-guard';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === '/login') {
    return <>{children}</>;
  }

  return (
    <AuthGuard>
      <div className="shell">
        <Sidebar />
        <main className="main">
          <header className="topbar">
            <div>
              <strong>NEWALPHA FLEET CONTROL</strong>
              <br />
              <small>Gestão inteligente de frotas</small>
            </div>
            <small>Ambiente corporativo</small>
          </header>
          {children}
        </main>
      </div>
    </AuthGuard>
  );
}
