
'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { createClient } from '@/lib/supabase';

export default function Page() {
  const supabase = createClient();

  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [startKm, setStartKm] = useState('');
  const [endKm, setEndKm] = useState('');
  const [notes, setNotes] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [newVehicleId, setNewVehicleId] = useState('');
  const [newStartKm, setNewStartKm] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadData() {
    const [v, d, a] = await Promise.all([
      supabase.from('vehicles').select('*').order('plate'),
      supabase.from('drivers').select('*').eq('active', true).order('full_name'),
      supabase.from('vehicle_assignments').select('*').order('started_at', { ascending: false })
    ]);

    if (v.error || d.error || a.error) {
      setMessage('Erro ao carregar informações: ' +
        (v.error?.message || d.error?.message || a.error?.message));
      return;
    }

    setVehicles(v.data || []);
    setDrivers(d.data || []);
    setAssignments(a.data || []);
  }

  useEffect(() => {
    loadData();
  }, []);

  const activeAssignments = assignments.filter(a => !a.ended_at);

  function vehicleName(id: string) {
    const v = vehicles.find(x => x.id === id);
    return v ? `${v.plate} - ${v.model || v.make || v.vehicle_type}` : 'Veículo';
  }

  function driverName(id: string) {
    return drivers.find(x => x.id === id)?.full_name || 'Motorista';
  }

  function dateTime(value: string) {
    return new Date(value).toLocaleString('pt-BR');
  }

  async function startAssignment(e: FormEvent) {
    e.preventDefault();
    setMessage('');

    if (!vehicleId || !driverId || !startKm) {
      setMessage('Preencha motorista, veículo e quilometragem inicial.');
      return;
    }

    if (Number(startKm) < 0) {
      setMessage('Informe uma quilometragem válida.');
      return;
    }

    if (activeAssignments.some(a => a.vehicle_id === vehicleId)) {
      setMessage('Este veículo já está em utilização por outro motorista.');
      return;
    }

    if (activeAssignments.some(a => a.driver_id === driverId)) {
      setMessage('Este motorista já possui um veículo em utilização. Faça a devolução ou troca primeiro.');
      return;
    }

    setLoading(true);

    const { error } = await supabase.from('vehicle_assignments').insert({
      vehicle_id: vehicleId,
      driver_id: driverId,
      start_odometer: Number(startKm),
      notes
    });

    setLoading(false);

    if (error) {
      setMessage('Não foi possível registrar a retirada: ' + error.message);
      return;
    }

    setVehicleId('');
    setDriverId('');
    setStartKm('');
    setNotes('');
    setMessage('Retirada registrada com sucesso!');
    await loadData();
  }

  async function returnVehicle(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;

    if (!endKm || Number(endKm) < Number(selected.start_odometer)) {
      setMessage('A quilometragem final deve ser igual ou maior que a inicial.');
      return;
    }

    setLoading(true);

    const { error } = await supabase
      .from('vehicle_assignments')
      .update({
        ended_at: new Date().toISOString(),
        end_odometer: Number(endKm)
      })
      .eq('id', selected.id)
      .is('ended_at', null);

    setLoading(false);

    if (error) {
      setMessage('Erro ao registrar devolução: ' + error.message);
      return;
    }

    setSelected(null);
    setEndKm('');
    setMessage('Devolução registrada com sucesso!');
    await loadData();
  }

  async function switchVehicle(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;

    if (!newVehicleId || !newStartKm) {
      setMessage('Selecione o novo veículo e informe a quilometragem inicial.');
      return;
    }

    if (newVehicleId === selected.vehicle_id) {
      setMessage('Selecione um veículo diferente do atual.');
      return;
    }

    if (activeAssignments.some(a => a.vehicle_id === newVehicleId)) {
      setMessage('O novo veículo já está em utilização.');
      return;
    }

    if (Number(endKm) < Number(selected.start_odometer) || !endKm) {
      setMessage('Informe uma quilometragem final válida para o veículo atual.');
      return;
    }

    if (Number(newStartKm) < 0) {
      setMessage('Informe uma quilometragem inicial válida para o novo veículo.');
      return;
    }

    setLoading(true);

    const { error: closeError } = await supabase
      .from('vehicle_assignments')
      .update({
        ended_at: new Date().toISOString(),
        end_odometer: Number(endKm)
      })
      .eq('id', selected.id)
      .is('ended_at', null);

    if (closeError) {
      setLoading(false);
      setMessage('Erro ao encerrar o veículo atual: ' + closeError.message);
      return;
    }

    const { error: startError } = await supabase
      .from('vehicle_assignments')
      .insert({
        vehicle_id: newVehicleId,
        driver_id: selected.driver_id,
        start_odometer: Number(newStartKm),
        notes: 'Troca de veículo registrada pelo sistema.'
      });

    setLoading(false);

    if (startError) {
      setMessage('O veículo anterior foi devolvido, mas não foi possível registrar o novo: ' + startError.message);
      await loadData();
      return;
    }

    setSelected(null);
    setEndKm('');
    setNewVehicleId('');
    setNewStartKm('');
    setMessage('Troca de veículo registrada com sucesso!');
    await loadData();
  }

  return (
    <div className="content">
      <div className="eyebrow">OPERAÇÃO DE FROTA</div>
      <h1 className="page-title">Troca de Veículos</h1>
      <p className="muted">
        Controle de retirada, devolução e utilização dos veículos por motorista.
      </p>

      {message && (
        <div className="card section mb-4">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card section">
          <p className="muted">Veículos em utilização</p>
          <h2 className="text-2xl font-bold">{activeAssignments.length}</h2>
        </div>
        <div className="card section">
          <p className="muted">Motoristas disponíveis</p>
          <h2 className="text-2xl font-bold">
            {drivers.filter(d => !activeAssignments.some(a => a.driver_id === d.id)).length}
          </h2>
        </div>
        <div className="card section">
          <p className="muted">Trocas e retiradas registradas</p>
          <h2 className="text-2xl font-bold">{assignments.length}</h2>
        </div>
      </div>

      <form onSubmit={startAssignment} className="card section space-y-4 mb-6">
        <h2 className="text-lg font-semibold">Retirar veículo</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-sm">Motorista</span>
            <select className="w-full p-3 rounded border bg-transparent"
              value={driverId} onChange={e => setDriverId(e.target.value)} required>
              <option value="">Selecione o motorista</option>
              {drivers.filter(d => !activeAssignments.some(a => a.driver_id === d.id)).map(d =>
                <option key={d.id} value={d.id}>{d.full_name}</option>
              )}
            </select>
          </label>

          <label className="block">
            <span className="text-sm">Veículo</span>
            <select className="w-full p-3 rounded border bg-transparent"
              value={vehicleId} onChange={e => setVehicleId(e.target.value)} required>
              <option value="">Selecione o veículo</option>
              {vehicles.filter(v => !activeAssignments.some(a => a.vehicle_id === v.id)).map(v =>
                <option key={v.id} value={v.id}>{v.plate} - {v.model || v.vehicle_type}</option>
              )}
            </select>
          </label>

          <label className="block">
            <span className="text-sm">Quilometragem inicial</span>
            <input className="w-full p-3 rounded border bg-transparent"
              type="number" min="0" step="0.1" value={startKm}
              onChange={e => setStartKm(e.target.value)} required />
          </label>

          <label className="block">
            <span className="text-sm">Observações</span>
            <input className="w-full p-3 rounded border bg-transparent"
              value={notes} onChange={e => setNotes(e.target.value)}
              placeholder="Opcional" />
          </label>
        </div>

        <button disabled={loading} className="px-5 py-3 rounded bg-green-600 text-white font-semibold">
          {loading ? 'Registrando...' : 'Registrar retirada'}
        </button>
      </form>

      <div className="card section mb-6">
        <h2 className="text-lg font-semibold mb-4">Veículos em utilização</h2>

        {activeAssignments.length === 0 ? (
          <p className="muted">Nenhum veículo em utilização no momento.</p>
        ) : (
          <div className="space-y-3">
            {activeAssignments.map(a => (
              <div key={a.id} className="border rounded-lg p-4">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div>
                    <strong>{vehicleName(a.vehicle_id)}</strong>
                    <p className="text-sm">{driverName(a.driver_id)}</p>
                    <p className="muted text-sm">
                      Retirada: {dateTime(a.started_at)}
                    </p>
                    <p className="muted text-sm">
                      KM inicial: {Number(a.start_odometer).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <button type="button"
                    className="px-4 py-2 rounded border"
                    onClick={() => {
                      setSelected(a);
                      setEndKm('');
                      setNewVehicleId('');
                      setNewStartKm('');
                      setMessage('');
                    }}>
                    Devolver / Trocar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div className="card section mb-6 space-y-4">
          <h2 className="text-lg font-semibold">
            Devolução ou troca de veículo
          </h2>
          <p>
            Motorista: <strong>{driverName(selected.driver_id)}</strong>
          </p>
          <p>
            Veículo atual: <strong>{vehicleName(selected.vehicle_id)}</strong>
          </p>

          <form onSubmit={returnVehicle} className="space-y-3">
            <label className="block">
              <span className="text-sm">Quilometragem final do veículo atual</span>
              <input className="w-full p-3 rounded border bg-transparent"
                type="number" min={selected.start_odometer} step="0.1"
                value={endKm} onChange={e => setEndKm(e.target.value)} required />
            </label>
            <button disabled={loading} className="px-4 py-2 rounded border">
              Registrar devolução
            </button>
          </form>

          <div className="border-t pt-4">
            <h3 className="font-semibold mb-3">Ou trocar por outro veículo</h3>
            <form onSubmit={switchVehicle} className="space-y-3">
              <label className="block">
                <span className="text-sm">Novo veículo</span>
                <select className="w-full p-3 rounded border bg-transparent"
                  value={newVehicleId} onChange={e => setNewVehicleId(e.target.value)} required>
                  <option value="">Selecione</option>
                  {vehicles.filter(v =>
                    v.id !== selected.vehicle_id &&
                    !activeAssignments.some(a => a.vehicle_id === v.id)
                  ).map(v =>
                    <option key={v.id} value={v.id}>{v.plate} - {v.model || v.vehicle_type}</option>
                  )}
                </select>
              </label>
              <label className="block">
                <span className="text-sm">Quilometragem inicial do novo veículo</span>
                <input className="w-full p-3 rounded border bg-transparent"
                  type="number" min="0" step="0.1"
                  value={newStartKm} onChange={e => setNewStartKm(e.target.value)} required />
              </label>
              <button disabled={loading} className="px-4 py-2 rounded bg-green-600 text-white font-semibold">
                {loading ? 'Processando...' : 'Confirmar troca'}
              </button>
            </form>
          </div>

          <button type="button" className="text-sm underline"
            onClick={() => setSelected(null)}>
            Cancelar
          </button>
        </div>
      )}

      <div className="card section">
        <h2 className="text-lg font-semibold mb-4">Histórico de utilização</h2>

        {assignments.length === 0 ? (
          <p className="muted">Nenhuma movimentação registrada.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="p-2">Motorista</th>
                  <th className="p-2">Veículo</th>
                  <th className="p-2">Retirada</th>
                  <th className="p-2">Devolução</th>
                  <th className="p-2">KM rodados</th>
                  <th className="p-2">Situação</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map(a => (
                  <tr key={a.id} className="border-b">
                    <td className="p-2">{driverName(a.driver_id)}</td>
                    <td className="p-2">{vehicleName(a.vehicle_id)}</td>
                    <td className="p-2">
                      {dateTime(a.started_at)}
                      <br />KM {Number(a.start_odometer).toLocaleString('pt-BR')}
                    </td>
                    <td className="p-2">
                      {a.ended_at ? dateTime(a.ended_at) : '—'}
                      {a.end_odometer != null && (
                        <>
                          <br />KM {Number(a.end_odometer).toLocaleString('pt-BR')}
                        </>
                      )}
                    </td>
                    <td className="p-2">
                      {a.end_odometer != null
                        ? (Number(a.end_odometer) - Number(a.start_odometer)).toLocaleString('pt-BR')
                        : 'Em andamento'}
                    </td>
                    <td className="p-2">
                      {a.ended_at ? 'Devolvido' : 'Em utilização'}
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
