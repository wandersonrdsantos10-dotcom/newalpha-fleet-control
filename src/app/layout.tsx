
import './globals.css';
import { AppLayout } from '@/components/app-layout';

export const metadata = {
  title: 'NEWALPHA FLEET CONTROL',
  description: 'Gestão inteligente de frotas e despesas',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>
        <AppLayout>{children}</AppLayout>
      </body>
    </html>
  );
}
