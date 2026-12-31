
'use client';

import { useState, type ReactNode } from 'react';

type PageTabsProps = {
  children: ReactNode;
  steps: string[];
  title: string;
  description: string;
};

export function PageTabs({
  children,
  steps,
  title,
  description,
}: PageTabsProps) {
  const [activeTab, setActiveTab] = useState<'content' | 'help'>('content');

  const tabStyle = (active: boolean) => ({
    padding: '12px 20px',
    border: 'none',
    borderBottom: active ? '3px solid #22c55e' : '3px solid transparent',
    background: 'transparent',
    color: active ? 'var(--foreground, #ffffff)' : '#94a3b8',
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: '14px',
  });

  return (
    <div>
      <div style={{
        display: 'flex',
        gap: '8px',
        borderBottom: '1px solid #334155',
        marginBottom: '24px',
      }}>
        <button
          type="button"
          style={tabStyle(activeTab === 'content')}
          onClick={() => setActiveTab('content')}
        >
          Lançamentos
        </button>

        <button
          type="button"
          style={tabStyle(activeTab === 'help')}
          onClick={() => setActiveTab('help')}
        >
          Como preencher
        </button>
      </div>

      {activeTab === 'content' ? (
        children
      ) : (
        <div className="card section">
          <h2>{title}</h2>
          <p className="muted">{description}</p>

          <h3>Passo a passo</h3>

          <ol style={{ lineHeight: 2, paddingLeft: '22px' }}>
            {steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
