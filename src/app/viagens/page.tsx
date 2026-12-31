
'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { createClient } from '@/lib/supabase';

type Client = { id: string; company_name: string };
type Vehicle = { id: string; plate: string; vehicle_type: string };
type Driver = { id: string; full_name: string };

type Trip = {
  id: string;
  trip_number: string;
  trip_date: string;
  client_id: string | null;
  origin: string;
  destination: string;
  vehicle_id: string;
  driver_id: string;
  km_start: number | null;
  km_end: number | null;
  status: string;
  notes: string | null;
};

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const initialForm = {
  trip_number: '',
  trip_date: today(),
  client_id: '',
  origin: '',
  destination: '',
  vehicle_id: '',
  driver_id: '',
  km_start: '',
  km_end: '',
  status: 'PROGRAMADA',
  notes: '',
};

export default function Page() {
  const supabase = createClient();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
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

    const [t, c, v, d] = await Promise.all([
      supabase.from('trips').select('*').order('trip_date', { ascending: false }),
      supabase.from('clients').select('id, company_name').order('company_name'),
      supabase.from('vehicles').select('id, plate, vehicle_type').order('plate'),
      supabase.from('drivers').select('id, full_name').eq('active', true).order('full_name'),
    ]);

    const failed = [t, c, v, d].find(result => result.error);

    if (failed?.error) {
      setError('Erro ao carregar dados: ' + failed.error.message);
    } else {
      setTrips((t.data || []) as Trip[]);
      setClients((c.data || []) as Client[]);
      setVehicles((v.data || []) as Vehicle[]);
      setDrivers((d.data || []) as Driver[]);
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
    setForm(initialForm);
    setEditingId(null);
    setMessage('');
    setError('');
    setShowForm(true);
  }

  function openEdit(trip: Trip) {
    setForm({
      trip_number: trip.trip_number,
      trip_date: trip.trip_date,
      client_id: trip.client_id || '',
      origin: trip.origin,
      destination: trip.destination,
      vehicle_id: trip.vehicle_id,
      driver_id: trip.driver_id,
      km_start: trip.km_start?.toString() || '',
      km_end: trip.km_end?.toString() || '',
      status: trip.status,
      notes: trip.notes || '',
    });
    setEditingId(trip.id);
    setShowForm(true);
    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveTrip(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    if (form.km_start && form.km_end &&
        Number(form.km_end) < Number(form.km_start)) {
      setError('O KM final não pode ser menor que o KM inicial.');
      setSaving(false);
      return;
    }

    const record = {
      trip_number: form.trip_number.trim(),
      trip_date: form.trip_date,
      client_id: form.client_id || null,
      origin: form.origin.trim(),
      destination: form.destination.trim(),
      vehicle_id: form.vehicle_id,
      driver_id: form.driver_id,
      km_start: form.km_start ? Number(form.km_start) : null,
      km_end: form.km_end ? Number(form.km_end) : null,
      status: form.status,
      notes: form.notes.trim() || null,
    };

    const result = editingId
      ? await supabase.from('trips').update(record).eq('id', editingId)
      : await supabase.from('trips').insert(record);

    if (result.error) {
      setError('Não foi possível salvar: ' + result.error.message);
      setSaving(false);
      return;
    }

    setMessage(editingId ? 'Viagem atualizada com sucesso!' : 'Viagem cadastrada com sucesso!');
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
    await loadData();
    setSaving(false);
  }

  async function deleteTrip(trip: Trip) {
    if (!confirm(`Deseja excluir a viagem ${trip.trip_number}?`)) return;

    setMessage('');
    setError('');

    const { error } = await supabase
      .from('trips')
      .delete()
      .eq('id', trip.id);

    if (error) {
      setError('Não foi possível excluir: ' + error.message);
      return;
    }

    setMessage('Viagem excluída com sucesso!');
    await loadData();
  }

  function clientName(id: string | null) {
    return clients.find(c => c.id === id)?.company_name || '—';
  }

  function vehicleName(id: string) {
    return vehicles.find(v => v.id === id)?.plate || '—';
  }

  function driverName(id: string) {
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
      <div className="eyebrow">OPERAÇÃO</div>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 15,
        marginBottom: 24
      }}>
        <div>
          <h1 className="page-title">Viagens</h1>
          <p className="muted">Programação e acompanhamento operacional.</p>
        </div>

        <button onClick={openNew} style={{
          padding: '12px 20px',
          background: '#16a36a',
          color: '#fff',
          border: 0,
          borderRadius: 8,
          cursor: 'pointer',
          fontWeight: 600
        }}>
          + Nova viagem
        </button>
      </div>

      {message && <p style={{ color: '#16a36a' }}>{message}</p>}
      {error && <p style={{ color: '#dc2626' }}>{error}</p>}

      {showForm && (
        <div className="card" style={{ padding: 24, marginBottom: 24 }}>
          <h2>{editingId ? 'Editar viagem' : 'Programar viagem'}</h2>

          <form onSubmit={saveTrip}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 16
            }}>
              <div>
                <label style={labelStyle}>Número da viagem *</label>
                <input style={inputStyle} required value={form.trip_number}
                  onChange={e => change('trip_number', e.target.value)}
                  placeholder="Ex.: V001" />
              </div>

              <div>
                <label style={labelStyle}>Data *</label>
                <input style={inputStyle} type="date" required
                  value={form.trip_date}
                  onChange={e => change('trip_date', e.target.value)} />
              </div>

              <div>
                <label style={labelStyle}>Cliente</label>
                <select style={inputStyle} value={form.client_id}
                  onChange={e => change('client_id', e.target.value)}>
                  <option value="">Selecione o cliente</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.company_name}</option>)}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Origem *</label>
                <input style={inputStyle} required value={form.origin}
                  onChange={e => change('origin', e.target.value)}
                  placeholder="Local de saída" />
              </div>

              <div>
                <label style={labelStyle}>Destino *</label>
                <input style={inputStyle} required value={form.destination}
                  onChange={e => change('destination', e.target.value)}
                  placeholder="Local de chegada" />
              </div>

              <div>
                <label style={labelStyle}>Veículo *</label>
                <select style={inputStyle} required value={form.vehicle_id}
                  onChange={e => change('vehicle_id', e.target.value)}>
                  <option value="">Selecione a placa</option>
                  {vehicles.map(v => <option key={v.id} value={v.id}>{v.plate} — {v.vehicle_type}</option>)}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Motorista *</label>
                <select style={inputStyle} required value={form.driver_id}
                  onChange={e => change('driver_id', e.target.value)}>
                  <option value="">Selecione o motorista</option>
                  {drivers.map(d => <option key={d.id} value={d.id}>{d.full_name}</option>)}
                </select>
              </div>

              <div>
                <label style={labelStyle}>KM inicial</label>
                <input style={inputStyle} type="number" min="0" step="0.1"
                  value={form.km_start}
                  onChange={e => change('km_start', e.target.value)} />
              </div>

              <div>
                <label style={labelStyle}>KM final</label>
                <input style={inputStyle} type="number" min="0" step="0.1"
                  value={form.km_end}
                  onChange={e => change('km_end', e.target.value)} />
              </div>

              <div>
                <label style={labelStyle}>Status *</label>
                <select style={inputStyle} value={form.status}
                  onChange={e => change('status', e.target.value)}>
                  <option value="PROGRAMADA">Programada</option>
                  <option value="EM_ANDAMENTO">Em andamento</option>
                  <option value="FINALIZADA">Finalizada</option>
                  <option value="CANCELADA">Cancelada</option>
                </select>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <label style={labelStyle}>Observações</label>
              <textarea style={{ ...inputStyle, minHeight: 80 }}
                value={form.notes}
                onChange={e => change('notes', e.target.value)}
                placeholder="Informações adicionais da viagem" />
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button type="submit" disabled={saving} style={{
                padding: '12px 22px',
                background: '#16a36a',
                color: '#fff',
                border: 0,
                borderRadius: 8,
                cursor: 'pointer'
              }}>
                {saving ? 'Salvando...' : 'Salvar viagem'}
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
                cursor: 'pointer'
              }}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ padding: 20 }}>
        <h2>Viagens cadastradas ({trips.length})</h2>

        {loading ? (
          <p>Carregando viagens...</p>
        ) : trips.length === 0 ? (
          <div className="empty">Nenhuma viagem cadastrada.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1000 }}>
              <thead>
                <tr style={{ textAlign: 'left', background: '#f1f5f9' }}>
                  {['Número', 'Data', 'Cliente', 'Origem / Destino', 'Veículo', 'Motorista', 'KM', 'Status', 'Ações'].map(h =>
                    <th key={h} style={{ padding: 12 }}>{h}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {trips.map(trip => (
                  <tr key={trip.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: 12 }}><strong>{trip.trip_number}</strong></td>
                    <td style={{ padding: 12 }}>{new Date(trip.trip_date + 'T00:00:00').toLocaleDateString('pt-BR')}</td>
                    <td style={{ padding: 12 }}>{clientName(trip.client_id)}</td>
                    <td style={{ padding: 12 }}>{trip.origin} → {trip.destination}</td>
                    <td style={{ padding: 12 }}>{vehicleName(trip.vehicle_id)}</td>
                    <td style={{ padding: 12 }}>{driverName(trip.driver_id)}</td>
                    <td style={{ padding: 12 }}>{trip.km_start ?? '—'} / {trip.km_end ?? '—'}</td>
                    <td style={{ padding: 12 }}>{{
                      PROGRAMADA: 'Programada',
                      EM_ANDAMENTO: 'Em andamento',
                      FINALIZADA: 'Finalizada',
                      CANCELADA: 'Cancelada'
                    }[trip.status] || trip.status}</td>
                    <td style={{ padding: 12, whiteSpace: 'nowrap' }}>
                      <button onClick={() => openEdit(trip)} style={{
                        padding: '7px 10px',
                        background: '#dbeafe',
                        color: '#1d4ed8',
                        border: 0,
                        borderRadius: 6,
                        cursor: 'pointer',
                        marginRight: 6
                      }}>Editar</button>
                      <button onClick={() => deleteTrip(trip)} style={{
                        padding: '7px 10px',
                        background: '#fee2e2',
                        color: '#b91c1c',
                        border: 0,
                        borderRadius: 6,
                        cursor: 'pointer'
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
  );
}
