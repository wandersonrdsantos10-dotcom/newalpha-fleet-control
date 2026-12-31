
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';

type Driver = {
  id: string;
  full_name: string;
  cpf: string | null;
  phone: string | null;
  cnh: string | null;
  cnh_category: string | null;
  cnh_expiry: string | null;
  active: boolean;
};

const initialForm = {
  full_name: '',
  cpf: '',
  phone: '',
  cnh: '',
  cnh_category: '',
  cnh_expiry: '',
  active: true,
};

export default function Page() {
  const supabase = createClient();

  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadDrivers() {
    const { data, error } = await supabase
      .from('drivers')
      .select('*')
      .order('full_name');

    if (error) {
      setError('Erro ao carregar motoristas: ' + error.message);
      return;
    }

    setDrivers(data || []);
  }

  useEffect(() => {
    loadDrivers();
  }, []);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;

    setForm((old) => ({
      ...old,
      [name]: name === 'active' ? value === 'true' : value,
    }));
  }

  function clearForm() {
    setForm(initialForm);
    setEditingId(null);
    setMessage('');
    setError('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    setMessage('');
    setError('');

    const record = {
      full_name: form.full_name.trim(),
      cpf: form.cpf.trim() || null,
      phone: form.phone.trim() || null,
      cnh: form.cnh.trim() || null,
      cnh_category: form.cnh_category || null,
      cnh_expiry: form.cnh_expiry || null,
      active: form.active,
    };

    const result = editingId
      ? await supabase.from('drivers').update(record).eq('id', editingId)
      : await supabase.from('drivers').insert(record);

    if (result.error) {
      setError('Não foi possível salvar: ' + result.error.message);
      setLoading(false);
      return;
    }

    setMessage(editingId ? 'Motorista atualizado com sucesso!' : 'Motorista cadastrado com sucesso!');
    clearForm();
    await loadDrivers();
    setLoading(false);
  }

  function handleEdit(driver: Driver) {
    setEditingId(driver.id);
    setForm({
      full_name: driver.full_name || '',
      cpf: driver.cpf || '',
      phone: driver.phone || '',
      cnh: driver.cnh || '',
      cnh_category: driver.cnh_category || '',
      cnh_expiry: driver.cnh_expiry || '',
      active: driver.active,
    });

    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja excluir este motorista?')) return;

    setMessage('');
    setError('');

    const { error } = await supabase
      .from('drivers')
      .delete()
      .eq('id', id);

    if (error) {
      setError('Não foi possível excluir: ' + error.message);
      return;
    }

    setMessage('Motorista excluído com sucesso!');
    await loadDrivers();
  }

  function cnhStatus(expiry: string | null) {
    if (!expiry) return 'Sem vencimento informado';

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const date = new Date(expiry + 'T00:00:00');
    const limit = new Date();
    limit.setHours(0, 0, 0, 0);
    limit.setDate(limit.getDate() + 30);

    if (date < today) return 'CNH vencida';
    if (date <= limit) return 'Vence em até 30 dias';

    return 'Regular';
  }

  function statusColor(status: string) {
    if (status === 'CNH vencida') return '#dc2626';
    if (status === 'Vence em até 30 dias') return '#d97706';
    if (status === 'Regular') return '#16a36a';
    return '#64748b';
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: 12,
    border: '1px solid #d5dce5',
    borderRadius: 8,
    background: '#fff',
    color: '#172033',
    fontSize: 14,
    boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    marginBottom: 7,
    fontWeight: 600,
    fontSize: 13,
    color: '#334155',
  };

  return (
    <div className="content">
      <div className="eyebrow">GESTÃO DE PESSOAS</div>
      <h1 className="page-title">Motoristas</h1>
      <p className="muted">
        Cadastro, documentação e controle de vencimento da CNH.
      </p>

      <div className="card" style={{ padding: 24, marginTop: 24 }}>
        <h2 style={{ marginTop: 0 }}>
          {editingId ? 'Editar motorista' : 'Cadastrar motorista'}
        </h2>

        <form onSubmit={handleSave}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 16
          }}>
            <div>
              <label style={labelStyle}>Nome completo *</label>
              <input
                style={inputStyle}
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                required
                placeholder="Nome do motorista"
              />
            </div>

            <div>
              <label style={labelStyle}>CPF</label>
              <input
                style={inputStyle}
                name="cpf"
                value={form.cpf}
                onChange={handleChange}
                placeholder="000.000.000-00"
              />
            </div>

            <div>
              <label style={labelStyle}>Telefone</label>
              <input
                style={inputStyle}
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="(00) 00000-0000"
              />
            </div>

            <div>
              <label style={labelStyle}>Número da CNH</label>
              <input
                style={inputStyle}
                name="cnh"
                value={form.cnh}
                onChange={handleChange}
                placeholder="Número da habilitação"
              />
            </div>

            <div>
              <label style={labelStyle}>Categoria da CNH</label>
              <select
                style={inputStyle}
                name="cnh_category"
                value={form.cnh_category}
                onChange={handleChange}
              >
                <option value="">Selecione</option>
                {['A', 'B', 'C', 'D', 'E', 'AB', 'AC', 'AD', 'AE'].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Vencimento da CNH</label>
              <input
                style={inputStyle}
                type="date"
                name="cnh_expiry"
                value={form.cnh_expiry}
                onChange={handleChange}
              />
            </div>

            <div>
              <label style={labelStyle}>Situação do motorista</label>
              <select
                style={inputStyle}
                name="active"
                value={String(form.active)}
                onChange={handleChange}
              >
                <option value="true">Ativo</option>
                <option value="false">Inativo</option>
              </select>
            </div>
          </div>

          {error && (
            <p style={{ color: '#dc2626', marginTop: 16 }}>{error}</p>
          )}

          {message && (
            <p style={{ color: '#16a36a', marginTop: 16 }}>{message}</p>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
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
                fontWeight: 600,
              }}
            >
              {loading ? 'Salvando...' : editingId ? 'Atualizar motorista' : 'Salvar motorista'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={clearForm}
                style={{
                  padding: '12px 22px',
                  background: '#64748b',
                  color: '#fff',
                  border: 0,
                  borderRadius: 8,
                  cursor: 'pointer',
                }}
              >
                Cancelar edição
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card" style={{ padding: 24, marginTop: 24 }}>
        <h2 style={{ marginTop: 0 }}>
          Motoristas cadastrados ({drivers.length})
        </h2>

        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            minWidth: 850,
            fontSize: 13
          }}>
            <thead>
              <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                {['Motorista', 'CPF', 'Telefone', 'CNH', 'Categoria', 'Vencimento', 'Documentação', 'Situação', 'Ações'].map((title) => (
                  <th key={title} style={{ padding: 12 }}>{title}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {drivers.map((driver) => {
                const status = cnhStatus(driver.cnh_expiry);

                return (
                  <tr key={driver.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: 12, fontWeight: 600 }}>{driver.full_name}</td>
                    <td style={{ padding: 12 }}>{driver.cpf || '-'}</td>
                    <td style={{ padding: 12 }}>{driver.phone || '-'}</td>
                    <td style={{ padding: 12 }}>{driver.cnh || '-'}</td>
                    <td style={{ padding: 12 }}>{driver.cnh_category || '-'}</td>
                    <td style={{ padding: 12 }}>
                      {driver.cnh_expiry
                        ? new Date(driver.cnh_expiry + 'T00:00:00').toLocaleDateString('pt-BR')
                        : '-'}
                    </td>
                    <td style={{
                      padding: 12,
                      color: statusColor(status),
                      fontWeight: 700
                    }}>
                      {status}
                    </td>
                    <td style={{ padding: 12 }}>
                      {driver.active ? 'Ativo' : 'Inativo'}
                    </td>
                    <td style={{ padding: 12, whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => handleEdit(driver)}
                        style={{
                          padding: '7px 10px',
                          marginRight: 6,
                          background: '#1d4ed8',
                          color: '#fff',
                          border: 0,
                          borderRadius: 6,
                          cursor: 'pointer'
                        }}
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(driver.id)}
                        style={{
                          padding: '7px 10px',
                          background: '#dc2626',
                          color: '#fff',
                          border: 0,
                          borderRadius: 6,
                          cursor: 'pointer'
                        }}
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                );
              })}

              {drivers.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                    Nenhum motorista cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
