
'use client';

import Link from 'next/link';
import {
  LayoutDashboard,
  Fuel,
  ReceiptText,
  Truck,
  Users,
  Route,
  Wallet,
  Trophy,
  FileBarChart2,
  ShieldCheck,
  ArrowLeftRight,
} from 'lucide-react';

const items = [
  ['Visão geral', '/', LayoutDashboard],
  ['Abastecimentos', '/abastecimentos', Fuel],
  ['Pedágios', '/pedagios', ReceiptText],
  ['Viagens', '/viagens', Route],
  ['Veículos', '/veiculos', Truck],
  ['Troca de Veículos', '/troca-veiculos', ArrowLeftRight],
  ['Motoristas', '/motoristas', Users],
  ['Financeiro', '/financeiro', Wallet],
  ['Premiação', '/premiacao', Trophy],
  ['Relatórios', '/relatorios', FileBarChart2],
] as const;

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <img src="/newalpha-logo.png" alt="NewAlpha" />
        <span>FLEET CONTROL</span>
      </div>

      <nav>
        {items.map(([label, href, Icon]) => (
          <Link key={href} href={href}>
            <Icon size={18} />
            {label}
          </Link>
        ))}
      </nav>

      <div className="sidebar-foot">
        <ShieldCheck size={16} />
        Ambiente corporativo
      </div>
    </aside>
  );
}
