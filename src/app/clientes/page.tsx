
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';

type Client = {
  id: string;
  company_name: string;
};

export default function Page() {
  const supabase = createClient();

  const [clients, setClients] = useState<Client[]>([]);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadClients() {
    const { data, error } = await supabase
      .from('clients')
      .select('id, company_name')
      .order('company_name');

    if (error) {
      setError('Erro ao carregar clientes: ' + error.message);
      return;
    }

    setClients(data || []);
  }

  useEffect(() => {
    loadClients();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    const cleanName = name.trim();
    if (!cleanName) return;

    setLoading(true);
    setMessage('');
    setError('');

    const result = editingId
      ? await supabase
          .from('clients')
          .update({ company_name: cleanName })
          .eq('id', editingId)
      : await supabase
          .from('clients')
          .insert({ company_name: cleanName });

    if (result.error) {
      setError('Não foi possível salvar: ' + result.error.message);
      setLoading(false);
      return;
    }

    setName('');
    setEditingId(null);
    setMessage(editingId ? 'Cliente atualizado!' : 'Cliente cadastrado!');
    await loadClients();
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!confirm('Deseja excluir este cliente?')) return;

    setMessage('');
    setError('');

    const { error } = await supabase
      .from('clients')
      .delete()
      .eq('id', id);

    if (error) {
      setError('Não foi possível excluir: ' + error.message);
      return;
    }

    setMessage('Cliente excluído!');
    await loadClients();
  }

  function handleEdit(client: Client) {
    setEditingId(client.id);
    setName(client.company_name);
    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="content">
      <div className="eyebrow">CADASTROS</div>
      <h1 className="page-title">Clientes</h1>
      <p className="muted">Cadastro simples de clientes da operação.</p>

      <div className="card" style={{ padding: 24, marginTop: 24 }}>
        <h2>{editingId ? 'Editar cliente' : 'Novo cliente'}</h2>

        <form onSubmit={handleSave}>
          <label style={{ display: 'block', marginBottom: 8 }}>
            Nome do cliente *
          </label>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Digite o nome do cliente"
            required
            style={{
              width: '100%',
              maxWidth: 500,
              padding: 13,
              border: '1px solid #cbd5e1',
              borderRadius: 8,
              color: '#172033',
              background: '#fff',
              boxSizing: 'border-box',
            }}
          />

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '12px 22px',
                background: '#16a36a',
                color: '#fff',
                border: 0,
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              {loading ? 'Salvando...' : editingId ? 'Atualizar' : 'Salvar cliente'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setName('');
                  setEditingId(null);
                  setMessage('');
                  setError('');
                }}
                style={{
                  padding: '12px 22px',
                  background: '#64748b',
                  color: '#fff',
                  border: 0,
                  borderRadius: 8,
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        {message && <p style={{ color: '#16a36a' }}>{message}</p>}
        {error && <p style={{ color: '#dc2626' }}>{error}</p>}
      </div>

      <div className="card" style={{ padding: 24, marginTop: 24 }}>
        <h2>Clientes cadastrados ({clients.length})</h2>

        {clients.length === 0 ? (
          <p className="muted">Nenhum cliente cadastrado.</p>
        ) : (
          clients.map((client) => (
            <div
              key={client.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderBottom: '1px solid #e2e8f0',
              }}
            >
              <strong>{client.company_name}</strong>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => handleEdit(client)}
                  style={{
                    padding: '8px 12px',
                    background: '#1d4ed8',
                    color: '#fff',
                    border: 0,
                    borderRadius: 6,
                    cursor: 'pointer',
                  }}
                >
                  Editar
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(client.id)}
                  style={{
                    padding: '8px 12px',
                    background: '#dc2626',
                    color: '#fff',
                    border: 0,
                    borderRadius: 6,
                    cursor: 'pointer',
                  }}
                >
                  Excluir
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
