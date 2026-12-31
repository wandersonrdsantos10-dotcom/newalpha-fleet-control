
'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { createClient } from '@/lib/supabase';
import { PageTabs } from '@/components/page-tabs';

type Vehicle = { id: string; plate: string };
type Driver = { id: string; full_name: string };

type FuelEntry = {
  id: string;
  vehicle_id: string;
  driver_id: string | null;
  filled_at: string;
  odometer: number;
  liters: number;
  price_per_liter: number;
  total_value: number;
  station: string | null;
  fuel_type: string | null;
  fill_type: 'CHEIO' | 'PARCIAL';
  notes: string | null;
};

const initialForm = {
  vehicle_id: '',
  driver_id: '',
  filled_at: '',
  odometer: '',
  liters: '',
  price_per_liter: '',
  station: '',
  fuel_type: 'DIESEL',
  fill_type: 'CHEIO',
  notes: '',
};

export default function Page() {
  const supabase = createClient();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [entries, setEntries] = useState<FuelEntry[]>([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');

    const [v, d, f] = await Promise.all([
      supabase.from('vehicles').select('id, plate').order('plate'),
      supabase.from('drivers').select('id, full_name').eq('active', true).order('full_name'),
      supabase.from('fuel_entries').select('*').order('filled_at', { ascending: false }),
    ]);

    const failed = [v, d, f].find(result => result.error);

    if (failed?.error) {
      setError('Erro ao carregar dados: ' + failed.error.message);
    } else {
      setVehicles(v.data || []);
      setDrivers(d.data || []);
      setEntries((f.data || []) as FuelEntry[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function change(name: string, value: string) {
    setForm(old => ({ ...old, [name]: value }));
  }

  function openNew() {
    setForm({
      ...initialForm,
      filled_at: new Date().toISOString().slice(0, 16),
    });
    setEditingId(null);
    setMessage('');
    setError('');
    setShowForm(true);
  }

  function openEdit(item: FuelEntry) {
    setForm({
      vehicle_id: item.vehicle_id,
      driver_id: item.driver_id || '',
      filled_at: new Date(item.filled_at).toISOString().slice(0, 16),
      odometer: String(item.odometer),
      liters: String(item.liters),
      price_per_liter: String(item.price_per_liter),
      station: item.station || '',
      fuel_type: item.fuel_type || 'DIESEL',
      fill_type: item.fill_type,
      notes: item.notes || '',
    });

    setEditingId(item.id);
    setShowForm(true);
    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const total = Number(form.liters || 0) * Number(form.price_per_liter || 0);

  async function saveEntry(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    const liters = Number(form.liters);
    const price = Number(form.price_per_liter);
    const odometer = Number(form.odometer);

    if (liters <= 0 || price <= 0 || odometer < 0) {
      setError('Confira a quilometragem, os litros e o preço informado.');
      setSaving(false);
      return;
    }

    const record = {
      vehicle_id: form.vehicle_id,
      driver_id: form.driver_id || null,
      filled_at: new Date(form.filled_at).toISOString(),
      odometer,
      liters,
      price_per_liter: price,
      station: form.station.trim() || null,
      fuel_type: form.fuel_type,
      fill_type: form.fill_type,
      notes: form.notes.trim() || null,
    };

    const result = editingId
      ? await supabase.from('fuel_entries').update(record).eq('id', editingId)
      : await supabase.from('fuel_entries').insert(record);

    if (result.error) {
      setError('Não foi possível salvar: ' + result.error.message);
      setSaving(false);
      return;
    }

    setMessage(editingId ? 'Abastecimento atualizado!' : 'Abastecimento registrado!');
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
    await loadData();
    setSaving(false);
  }

  async function deleteEntry(item: FuelEntry) {
    if (!confirm('Deseja excluir este abastecimento?')) return;

    setMessage('');
    setError('');

    const { error } = await supabase
      .from('fuel_entries')
      .delete()
      .eq('id', item.id);

    if (error) {
      setError('Não foi possível excluir: ' + error.message);
      return;
    }

    setMessage('Abastecimento excluído!');
    await loadData();
  }

  function money(value: number) {
    return Number(value || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }

  function vehicleName(id: string) {
    return vehicles.find(v => v.id === id)?.plate || '—';
  }

  function driverName(id: string | null) {
    return drivers.find(d => d.id === id)?.full_name || '—';
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: 12,
    border: '1px solid #cbd5e1',
    borderRadius: 8,
    background: '#fff',
    color: '#172033',
    fontSize: 14,
    boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    marginBottom: 6,
    color: '#334155',
    fontSize: 13,
    fontWeight: 600,
  };

  return (
    <div className="content">
      <div className="eyebrow">CONTROLE DE COMBUSTÍVEL</div>

      <h1 className="page-title">Abastecimentos</h1>
      <p className="muted">Lançamentos, custos e controle de consumo da frota.</p>

      <PageTabs
        title="Como preencher os abastecimentos"
        description="Siga as orientações abaixo para registrar corretamente cada abastecimento."
        steps={[
          'Clique em Novo abastecimento para abrir o formulário.',
          'Selecione a placa do veículo que recebeu o combustível.',
          'Selecione o motorista responsável pelo veículo no momento do abastecimento.',
          'Informe a data e o horário conforme o comprovante.',
          'Informe a quilometragem exibida no painel do veículo.',
          'Informe a quantidade de litros abastecidos.',
          'Informe o preço por litro. O sistema calculará o valor total automaticamente.',
          'Informe o nome do posto, quando disponível.',
          'Selecione o tipo de combustível correto.',
          'Marque Tanque cheio somente quando o tanque estiver completamente abastecido. Caso contrário, selecione Parcial.',
          'Inclua observações se houver alguma informação importante.',
          'Confira os dados e clique em Salvar abastecimento.',
          'Para corrigir um lançamento, utilize Editar. Para excluir, utilize Excluir somente com autorização.',
        ]}
      >
        <div>
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            marginBottom: 24,
          }}>
            <button onClick={openNew} style={{
              padding: '12px 20px',
              background: '#16a36a',
              color: '#fff',
              border: 0,
              borderRadius: 8,
              cursor: 'pointer',
              fontWeight: 600,
            }}>
              + Novo abastecimento
            </button>
          </div>

          {message && <p style={{ color: '#16a36a' }}>{message}</p>}
          {error && <p style={{ color: '#dc2626', overflowWrap: 'anywhere' }}>{error}</p>}

          {showForm && (
            <div className="card" style={{ padding: 24, marginBottom: 24 }}>
              <h2>{editingId ? 'Editar abastecimento' : 'Novo abastecimento'}</h2>

              <form onSubmit={saveEntry}>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: 16,
                }}>
                  <div>
                    <label style={labelStyle}>Veículo / Placa *</label>
                    <select style={inputStyle} required value={form.vehicle_id}
                      onChange={e => change('vehicle_id', e.target.value)}>
                      <option value="">Selecione a placa</option>
                      {vehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}
                    </select>
                  </div>

                  <div>
                    <label style={labelStyle}>Motorista</label>
                    <select style={inputStyle} value={form.driver_id}
                      onChange={e => change('driver_id', e.target.value)}>
                      <option value="">Selecione o motorista</option>
                      {drivers.map(d => <option key={d.id} value={d.id}>{d.full_name}</option>)}
                    </select>
                  </div>

                  <div>
                    <label style={labelStyle}>Data e horário *</label>
                    <input style={inputStyle} type="datetime-local" required
                      value={form.filled_at}
                      onChange={e => change('filled_at', e.target.value)} />
                  </div>

                  <div>
                    <label style={labelStyle}>Quilometragem (KM) *</label>
                    <input style={inputStyle} type="number" min="0" step="0.1" required
                      value={form.odometer}
                      onChange={e => change('odometer', e.target.value)} />
                  </div>

                  <div>
                    <label style={labelStyle}>Litros abastecidos *</label>
                    <input style={inputStyle} type="number" min="0.001" step="0.001" required
                      value={form.liters}
                      onChange={e => change('liters', e.target.value)} />
                  </div>

                  <div>
                    <label style={labelStyle}>Preço por litro (R$) *</label>
                    <input style={inputStyle} type="number" min="0.0001" step="0.0001" required
                      value={form.price_per_liter}
                      onChange={e => change('price_per_liter', e.target.value)} />
                  </div>

                  <div>
                    <label style={labelStyle}>Valor total calculado</label>
                    <div style={{
                      ...inputStyle,
                      background: '#f1f5f9',
                      fontWeight: 700,
                      color: '#166534',
                    }}>
                      {money(total)}
                    </div>
                  </div>

                  <div>
                    <label style={labelStyle}>Posto</label>
                    <input style={inputStyle} value={form.station}
                      onChange={e => change('station', e.target.value)}
                      placeholder="Nome do posto" />
                  </div>

                  <div>
                    <label style={labelStyle}>Combustível</label>
                    <select style={inputStyle} value={form.fuel_type}
                      onChange={e => change('fuel_type', e.target.value)}>
                      <option value="DIESEL">Diesel</option>
                      <option value="DIESEL_S10">Diesel S10</option>
                      <option value="DIESEL_S500">Diesel S500</option>
                      <option value="GASOLINA">Gasolina</option>
                      <option value="ETANOL">Etanol</option>
                      <option value="GNV">GNV</option>
                      <option value="ARLA">Arla 32</option>
                      <option value="OUTRO">Outro</option>
                    </select>
                  </div>

                  <div>
                    <label style={labelStyle}>Tipo de abastecimento *</label>
                    <select style={inputStyle} value={form.fill_type}
                      onChange={e => change('fill_type', e.target.value)}>
                      <option value="CHEIO">Tanque cheio</option>
                      <option value="PARCIAL">Parcial</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: 16 }}>
                  <label style={labelStyle}>Observações</label>
                  <textarea style={{ ...inputStyle, minHeight: 75 }}
                    value={form.notes}
                    onChange={e => change('notes', e.target.value)}
                    placeholder="Informações adicionais" />
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                  <button type="submit" disabled={saving} style={{
                    padding: '12px 22px',
                    background: '#16a36a',
                    color: '#fff',
                    border: 0,
                    borderRadius: 8,
                    cursor: 'pointer',
                  }}>
                    {saving ? 'Salvando...' : 'Salvar abastecimento'}
                  </button>

                  <button type="button" onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    setForm(initialForm);
                  }} style={{
                    padding: '12px 22px',
                    background: '#e2e8f0',
                    color: '#172033',
                    border: 0,
                    borderRadius: 8,
                    cursor: 'pointer',
                  }}>
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="card" style={{ padding: 20 }}>
            <h2>Histórico de abastecimentos ({entries.length})</h2>

            {loading ? (
              <p>Carregando abastecimentos...</p>
            ) : entries.length === 0 ? (
              <div className="empty">Nenhum abastecimento registrado.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1050 }}>
                  <thead>
                    <tr style={{ textAlign: 'left', background: '#f1f5f9' }}>
                      {['Data', 'Placa', 'Motorista', 'KM', 'Litros', 'Preço/L', 'Total', 'Combustível', 'Tanque', 'Ações'].map(h =>
                        <th key={h} style={{ padding: 12 }}>{h}</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map(item => (
                      <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: 12 }}>
                          {new Date(item.filled_at).toLocaleString('pt-BR')}
                        </td>
                        <td style={{ padding: 12 }}><strong>{vehicleName(item.vehicle_id)}</strong></td>
                        <td style={{ padding: 12 }}>{driverName(item.driver_id)}</td>
                        <td style={{ padding: 12 }}>{Number(item.odometer).toLocaleString('pt-BR')}</td>
                        <td style={{ padding: 12 }}>{Number(item.liters).toLocaleString('pt-BR')}</td>
                        <td style={{ padding: 12 }}>{money(item.price_per_liter)}</td>
                        <td style={{ padding: 12, fontWeight: 700 }}>{money(item.total_value)}</td>
                        <td style={{ padding: 12 }}>{item.fuel_type || '—'}</td>
                        <td style={{ padding: 12 }}>{item.fill_type === 'CHEIO' ? 'Cheio' : 'Parcial'}</td>
                        <td style={{ padding: 12, whiteSpace: 'nowrap' }}>
                          <button onClick={() => openEdit(item)} style={{
                            padding: '7px 10px',
                            background: '#dbeafe',
                            color: '#1d4ed8',
                            border: 0,
                            borderRadius: 6,
                            cursor: 'pointer',
                            marginRight: 6,
                          }}>Editar</button>
                          <button onClick={() => deleteEntry(item)} style={{
                            padding: '7px 10px',
                            background: '#fee2e2',
                            color: '#b91c1c',
                            border: 0,
                            borderRadius: 6,
                            cursor: 'pointer',
                          }}>Excluir</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </PageTabs>
    </div>
  );
}

