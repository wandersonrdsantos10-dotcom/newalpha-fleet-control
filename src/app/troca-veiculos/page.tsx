
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';

export default function TrocaVeiculosPage() {
  const supabase = createClient();

  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [startKm, setStartKm] = useState('');
  const [endKm, setEndKm] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadData() {
    const [v, d, a] = await Promise.all([
      supabase.from('vehicles').select('*').order('plate'),
      supabase.from('drivers').select('*').order('full_name'),
      supabase.from('vehicle_assignments').select('*').order('started_at', { ascending: false }),
    ]);

    if (v.data) setVehicles(v.data);
    if (d.data) setDrivers(d.data);
    if (a.data) setAssignments(a.data);
  }

  useEffect(() => {
    loadData();
  }, []);

  const activeAssignments = assignments.filter(a => !a.ended_at);
  const availableVehicles = vehicles.filter(v =>
    !activeAssignments.some(a => a.vehicle_id === v.id)
  );
  const availableDrivers = drivers.filter(d =>
    d.active && !activeAssignments.some(a => a.driver_id === d.id)
  );

  function vehicleName(id: string) {
    const v = vehicles.find(v => v.id === id);
    return v ? `${v.plate} - ${v.model || v.make || ''}` : 'Veículo';
  }

  function driverName(id: string) {
    return drivers.find(d => d.id === id)?.full_name || 'Motorista';
  }

  async function registerAssignment() {
    if (!vehicleId || !driverId || !startKm) {
      setMessage('Preencha veículo, motorista e KM inicial.');
      return;
    }

    setLoading(true);
    setMessage('');

    const { error } = await supabase.from('vehicle_assignments').insert({
      vehicle_id: vehicleId,
      driver_id: driverId,
      start_odometer: Number(startKm),
      started_at: new Date().toISOString(),
    });

    setLoading(false);

    if (error) {
      setMessage('Erro ao registrar: ' + error.message);
      return;
    }

    setVehicleId('');
    setDriverId('');
    setStartKm('');
    setMessage('Retirada registrada com sucesso!');
    loadData();
  }

  async function returnVehicle() {
    if (!selected || !endKm) {
      setMessage('Informe o KM final.');
      return;
    }

    if (Number(endKm) < Number(selected.start_odometer)) {
      setMessage('O KM final não pode ser menor que o inicial.');
      return;
    }

    setLoading(true);

    const { error } = await supabase
      .from('vehicle_assignments')
      .update({
        ended_at: new Date().toISOString(),
        end_odometer: Number(endKm),
      })
      .eq('id', selected.id);

    setLoading(false);

    if (error) {
      setMessage('Erro ao devolver: ' + error.message);
      return;
    }

    setSelected(null);
    setEndKm('');
    setMessage('Devolução registrada com sucesso!');
    loadData();
  }

  return (
    <div className="content">
      <div className="eyebrow">CONTROLE DE FROTA</div>
      <h1 className="page-title">Troca de Veículos</h1>
      <p className="muted">
        Controle de retirada, devolução e histórico de utilização dos veículos pelos motoristas.
      </p>

      <div className="grid">
        <div className="card">
          <div className="metric-label">Veículos em utilização</div>
          <div className="metric-value">{activeAssignments.length}</div>
        </div>
        <div className="card">
          <div className="metric-label">Veículos disponíveis</div>
          <div className="metric-value">{availableVehicles.length}</div>
        </div>
        <div className="card">
          <div className="metric-label">Motoristas disponíveis</div>
          <div className="metric-value">{availableDrivers.length}</div>
        </div>
      </div>

      {message && <div className="notice">{message}</div>}

      <div className="card section">
        <h2>Registrar retirada de veículo</h2>

        <div className="grid">
          <label>
            Motorista
            <select value={driverId} onChange={e => setDriverId(e.target.value)}>
              <option value="">Selecione o motorista</option>
              {availableDrivers.map(d => (
                <option key={d.id} value={d.id}>{d.full_name}</option>
              ))}
            </select>
          </label>

          <label>
            Veículo
            <select value={vehicleId} onChange={e => setVehicleId(e.target.value)}>
              <option value="">Selecione o veículo</option>
              {availableVehicles.map(v => (
                <option key={v.id} value={v.id}>{v.plate} - {v.model || v.make}</option>
              ))}
            </select>
          </label>

          <label>
            KM inicial
            <input type="number" value={startKm} onChange={e => setStartKm(e.target.value)} placeholder="Ex.: 125000" />
          </label>
        </div>

        <button className="button" onClick={registerAssignment} disabled={loading}>
          {loading ? 'Salvando...' : 'Registrar retirada'}
        </button>
      </div>

      <div className="card section">
        <h2>Veículos em utilização</h2>

        {activeAssignments.length === 0 ? (
          <p className="muted">Nenhum veículo em utilização registrado.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Veículo</th>
                  <th>Motorista</th>
                  <th>KM inicial</th>
                  <th>Retirada</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {activeAssignments.map(a => (
                  <tr key={a.id}>
                    <td>{vehicleName(a.vehicle_id)}</td>
                    <td>{driverName(a.driver_id)}</td>
                    <td>{a.start_odometer}</td>
                    <td>{new Date(a.started_at).toLocaleString('pt-BR')}</td>
                    <td>
                      <button className="button" onClick={() => {
                        setSelected(a);
                        setEndKm('');
                        setMessage('');
                      }}>
                        Devolver / Trocar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="card section">
          <h2>Devolução do veículo</h2>
          <p className="muted">
            {driverName(selected.driver_id)} — {vehicleName(selected.vehicle_id)}
          </p>

          <label>
            KM final
            <input type="number" value={endKm} onChange={e => setEndKm(e.target.value)} placeholder="Informe o KM atual" />
          </label>

          <button className="button" onClick={returnVehicle} disabled={loading}>
            Confirmar devolução
          </button>

          <button className="button secondary" onClick={() => setSelected(null)}>
            Cancelar
          </button>
        </div>
      )}

      <div className="card section">
        <h2>Histórico de utilização</h2>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Motorista</th>
                <th>Veículo</th>
                <th>KM inicial</th>
                <th>KM final</th>
                <th>KM percorrido</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map(a => (
                <tr key={a.id}>
                  <td>{driverName(a.driver_id)}</td>
                  <td>{vehicleName(a.vehicle_id)}</td>
                  <td>{a.start_odometer}</td>
                  <td>{a.end_odometer ?? '—'}</td>
                  <td>
                    {a.end_odometer != null
                      ? Number(a.end_odometer) - Number(a.start_odometer)
                      : '—'}
                  </td>
                  <td>{a.ended_at ? 'Finalizado' : 'Em utilização'}</td>
                </tr>
              ))}
              {assignments.length === 0 && (
                <tr><td colSpan={6}>Nenhum histórico registrado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
