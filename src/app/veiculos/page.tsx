
'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { createClient } from '@/lib/supabase';

type Vehicle = {
  id: string;
  plate: string;
  make: string | null;
  model: string | null;
  year: number | null;
  vehicle_type: string;
  ownership: 'PROPRIO' | 'AGREGADO';
  status: 'OPERACAO' | 'DISPONIVEL' | 'PARADO' | 'MANUTENCAO';
  consumption_target: number;
};

const initialForm = {
  plate: '',
  make: '',
  model: '',
  year: '',
  vehicle_type: '',
  ownership: 'PROPRIO',
  status: 'DISPONIVEL',
  consumption_target: '2.5',
};

export default function Page() {
  const supabase = createClient();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function loadVehicles() {
    setLoading(true);

    const { data, error } = await supabase
      .from('vehicles')
      .select('*')
      .order('plate');

    if (error) {
      setMessage('Erro ao carregar veículos: ' + error.message);
    } else {
      setVehicles((data || []) as Vehicle[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadVehicles();
  }, []);

  function openNew() {
    setForm(initialForm);
    setEditingId(null);
    setMessage('');
    setShowForm(true);
  }

  function openEdit(vehicle: Vehicle) {
    setForm({
      plate: vehicle.plate,
      make: vehicle.make || '',
      model: vehicle.model || '',
      year: vehicle.year?.toString() || '',
      vehicle_type: vehicle.vehicle_type,
      ownership: vehicle.ownership,
      status: vehicle.status,
      consumption_target: vehicle.consumption_target.toString(),
    });

    setEditingId(vehicle.id);
    setMessage('');
    setShowForm(true);
  }

  async function saveVehicle(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const target = Number(form.consumption_target);

    if (!target || target <= 0) {
      setMessage('Informe uma meta de consumo maior que zero.');
      setSaving(false);
      return;
    }

    const vehicleData = {
      plate: form.plate.trim().toUpperCase(),
      make: form.make.trim() || null,
      model: form.model.trim() || null,
      year: form.year ? Number(form.year) : null,
      vehicle_type: form.vehicle_type,
      ownership: form.ownership,
      status: form.status,
      consumption_target: target,
    };

    const result = editingId
      ? await supabase.from('vehicles').update(vehicleData).eq('id', editingId)
      : await supabase.from('vehicles').insert(vehicleData);

    if (result.error) {
      setMessage('Não foi possível salvar: ' + result.error.message);
      setSaving(false);
      return;
    }

    setMessage(editingId ? 'Veículo atualizado!' : 'Veículo cadastrado!');
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
    await loadVehicles();
    setSaving(false);
  }

  async function deleteVehicle(vehicle: Vehicle) {
    const confirmed = window.confirm(
      `Deseja realmente excluir o veículo ${vehicle.plate}?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from('vehicles')
      .delete()
      .eq('id', vehicle.id);

    if (error) {
      setMessage('Não foi possível excluir: ' + error.message);
      return;
    }

    setMessage('Veículo excluído com sucesso.');
    await loadVehicles();
  }

  const inputStyle = {
    width: '100%',
    padding: 12,
    border: '1px solid #cbd5e1',
    borderRadius: 8,
    background: '#ffffff',
    color: '#172033',
    fontSize: 14,
    boxSizing: 'border-box' as const,
  };

  const labelStyle = {
    display: 'block',
    marginBottom: 6,
    color: '#334155',
    fontSize: 13,
    fontWeight: 600 as const,
  };

  return (
    <div className="content">
      <div className="eyebrow">GESTÃO DE FROTA</div>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 15,
        marginBottom: 25
      }}>
        <div>
          <h1 className="page-title">Veículos</h1>
          <p className="muted">
            Cadastro e controle individual da frota.
          </p>
        </div>

        <button
          onClick={openNew}
          style={{
            padding: '12px 20px',
            background: '#16a36a',
            color: 'white',
            border: 0,
            borderRadius: 8,
            cursor: 'pointer',
            fontWeight: 600
          }}
        >
          + Novo veículo
        </button>
      </div>

      {message && (
        <div style={{
          padding: 14,
          marginBottom: 18,
          background: '#e8f5ee',
          color: '#166534',
          borderRadius: 8
        }}>
          {message}
        </div>
      )}

      {showForm && (
        <div className="card" style={{ padding: 24, marginBottom: 25 }}>
          <h2 style={{ marginTop: 0 }}>
            {editingId ? 'Editar veículo' : 'Cadastrar novo veículo'}
          </h2>

          <form onSubmit={saveVehicle}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 16
            }}>
              <div>
                <label style={labelStyle}>Placa *</label>
                <input
                  style={inputStyle}
                  value={form.plate}
                  onChange={e => setForm({
                    ...form,
                    plate: e.target.value.toUpperCase()
                  })}
                  placeholder="ABC1D23"
                  maxLength={7}
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>Marca</label>
                <input
                  style={inputStyle}
                  value={form.make}
                  onChange={e => setForm({...form, make: e.target.value})}
                  placeholder="Ex.: Volvo"
                />
              </div>

              <div>
                <label style={labelStyle}>Modelo</label>
                <input
                  style={inputStyle}
                  value={form.model}
                  onChange={e => setForm({...form, model: e.target.value})}
                  placeholder="Ex.: FH 540"
                />
              </div>

              <div>
                <label style={labelStyle}>Ano</label>
                <input
                  style={inputStyle}
                  type="number"
                  min="1950"
                  max="2100"
                  value={form.year}
                  onChange={e => setForm({...form, year: e.target.value})}
                  placeholder="2025"
                />
              </div>

              <div>
                <label style={labelStyle}>Tipo de veículo *</label>
                <select
                  style={inputStyle}
                  value={form.vehicle_type}
                  onChange={e => setForm({
                    ...form,
                    vehicle_type: e.target.value
                  })}
                  required
                >
                  <option value="">Selecione</option>
                  <option value="VUC">VUC</option>
                  <option value="3/4">3/4</option>
                  <option value="TOCO">Toco</option>
                  <option value="TRUCK">Truck</option>
                  <option value="CARRETA">Carreta</option>
                  <option value="VAN">Van</option>
                  <option value="UTILITARIO">Utilitário</option>
                  <option value="OUTRO">Outro</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Propriedade *</label>
                <select
                  style={inputStyle}
                  value={form.ownership}
                  onChange={e => setForm({
                    ...form,
                    ownership: e.target.value
                  })}
                >
                  <option value="PROPRIO">Próprio</option>
                  <option value="AGREGADO">Agregado</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Status *</label>
                <select
                  style={inputStyle}
                  value={form.status}
                  onChange={e => setForm({
                    ...form,
                    status: e.target.value
                  })}
                >
                  <option value="DISPONIVEL">Disponível</option>
                  <option value="OPERACAO">Em operação</option>
                  <option value="PARADO">Parado</option>
                  <option value="MANUTENCAO">Em manutenção</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Meta de consumo (km/l) *</label>
                <input
                  style={inputStyle}
                  type="number"
                  min="0.01"
                  step="0.001"
                  value={form.consumption_target}
                  onChange={e => setForm({
                    ...form,
                    consumption_target: e.target.value
                  })}
                  required
                />
              </div>
            </div>

            <div style={{
              display: 'flex',
              gap: 12,
              marginTop: 24,
              flexWrap: 'wrap'
            }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  padding: '12px 22px',
                  background: '#16a36a',
                  color: 'white',
                  border: 0,
                  borderRadius: 8,
                  cursor: 'pointer'
                }}
              >
                {saving ? 'Salvando...' : 'Salvar veículo'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm(initialForm);
                }}
                style={{
                  padding: '12px 22px',
                  background: '#e2e8f0',
                  color: '#172033',
                  border: 0,
                  borderRadius: 8,
                  cursor: 'pointer'
                }}
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ marginTop: 0 }}>Frota cadastrada</h2>

        {loading ? (
          <p>Carregando veículos...</p>
        ) : vehicles.length === 0 ? (
          <div className="empty">
            Nenhum veículo cadastrado. Clique em "+ Novo veículo" para começar.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>Placa</th>
                  <th>Marca / Modelo</th>
                  <th>Ano</th>
                  <th>Tipo</th>
                  <th>Propriedade</th>
                  <th>Status</th>
                  <th>Meta km/l</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {vehicles.map(vehicle => (
                  <tr key={vehicle.id}>
                    <td><strong>{vehicle.plate}</strong></td>
                    <td>{[vehicle.make, vehicle.model].filter(Boolean).join(' ') || '—'}</td>
                    <td>{vehicle.year || '—'}</td>
                    <td>{vehicle.vehicle_type}</td>
                    <td>{vehicle.ownership === 'PROPRIO' ? 'Próprio' : 'Agregado'}</td>
                    <td>
                      {{
                        OPERACAO: 'Em operação',
                        DISPONIVEL: 'Disponível',
                        PARADO: 'Parado',
                        MANUTENCAO: 'Manutenção'
                      }[vehicle.status]}
                    </td>
                    <td>{vehicle.consumption_target} km/l</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={() => openEdit(vehicle)}
                          style={{
                            padding: '7px 10px',
                            background: '#dbeafe',
                            color: '#1d4ed8',
                            border: 0,
                            borderRadius: 6,
                            cursor: 'pointer'
                          }}
                        >
                          Editar
                        </button>

                        <button
                          onClick={() => deleteVehicle(vehicle)}
                          style={{
                            padding: '7px 10px',
                            background: '#fee2e2',
                            color: '#b91c1c',
                            border: 0,
                            borderRadius: 6,
                            cursor: 'pointer'
                          }}
                        >
                          Excluir
                        </button>
                      </div>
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
