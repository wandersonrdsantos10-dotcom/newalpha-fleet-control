
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';

export default function Page() {
  const supabase = createClient();

  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [measured, setMeasured] = useState('');
  const [amount, setAmount] = useState('5000');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function loadData() {
    const [v, d, r] = await Promise.all([
      supabase.from('vehicles').select('*').order('plate'),
      supabase.from('drivers').select('*').eq('active', true).order('full_name'),
      supabase.from('reward_reviews').select('*').order('created_at', { ascending: false })
    ]);

    if (v.data) setVehicles(v.data);
    if (d.data) setDrivers(d.data);
    if (r.data) setReviews(r.data);
  }

  useEffect(() => {
    loadData();
  }, []);

  const selectedVehicle = vehicles.find(v => v.id === vehicleId);
  const target = Number(selectedVehicle?.consumption_target || 0);
  const actual = Number(measured || 0);
  const eligible = actual > 0 && target > 0 && actual >= target;

  async function saveReview(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');

    if (!vehicleId || !driverId || !periodStart || !periodEnd || !measured || !amount) {
      setMessage('Preencha todos os campos obrigatórios.');
      return;
    }

    if (Number(amount) < 0 || Number(measured) <= 0 || periodEnd < periodStart) {
      setMessage('Confira os valores e as datas informadas.');
      return;
    }

    setLoading(true);

    const { error } = await supabase.from('reward_reviews').insert({
      vehicle_id: vehicleId,
      driver_id: driverId,
      period_start: periodStart,
      period_end: periodEnd,
      measured_km_l: Number(measured),
      target_km_l: target,
      proposed_amount: Number(amount),
      status: 'PENDENTE',
      notes
    });

    setLoading(false);

    if (error) {
      setMessage('Erro ao salvar: ' + error.message);
      return;
    }

    setMessage('Avaliação registrada com sucesso!');
    setMeasured('');
    setNotes('');
    await loadData();
  }

  return (
    <div className="content">
      <div className="eyebrow">DESEMPENHO</div>
      <h1 className="page-title">Premiação</h1>
      <p className="muted">
        Avaliação de consumo por motorista e veículo, com aprovação obrigatória do Financeiro.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card section">
          <p className="muted">Valor inicial sugerido</p>
          <h2 className="text-2xl font-bold">R$ 5.000,00</h2>
          <p className="muted">Editável em cada avaliação</p>
        </div>
        <div className="card section">
          <p className="muted">Avaliações registradas</p>
          <h2 className="text-2xl font-bold">{reviews.length}</h2>
        </div>
        <div className="card section">
          <p className="muted">Aguardando aprovação</p>
          <h2 className="text-2xl font-bold">
            {reviews.filter(r => r.status === 'PENDENTE').length}
          </h2>
        </div>
      </div>

      <form onSubmit={saveReview} className="card section space-y-4">
        <h2 className="text-lg font-semibold">Nova avaliação</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-sm">Motorista</span>
            <select className="w-full p-3 rounded border bg-transparent" value={driverId} onChange={e => setDriverId(e.target.value)} required>
              <option value="">Selecione</option>
              {drivers.map(d => <option key={d.id} value={d.id}>{d.full_name}</option>)}
            </select>
          </label>

          <label className="block">
            <span className="text-sm">Veículo</span>
            <select className="w-full p-3 rounded border bg-transparent" value={vehicleId} onChange={e => setVehicleId(e.target.value)} required>
              <option value="">Selecione</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.plate} - {v.model || v.make || v.vehicle_type}</option>)}
            </select>
          </label>

          <label className="block">
            <span className="text-sm">Início do período</span>
            <input className="w-full p-3 rounded border bg-transparent" type="date" value={periodStart} onChange={e => setPeriodStart(e.target.value)} required />
          </label>

          <label className="block">
            <span className="text-sm">Fim do período</span>
            <input className="w-full p-3 rounded border bg-transparent" type="date" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} required />
          </label>

          <label className="block">
            <span className="text-sm">Consumo realizado (KM/L)</span>
            <input className="w-full p-3 rounded border bg-transparent" type="number" step="0.001" min="0" value={measured} onChange={e => setMeasured(e.target.value)} placeholder="Ex.: 8.500" required />
          </label>

          <label className="block">
            <span className="text-sm">Meta do veículo (KM/L)</span>
            <input className="w-full p-3 rounded border bg-transparent" value={target ? target.toFixed(3) : 'Selecione um veículo'} readOnly />
          </label>

          <label className="block">
            <span className="text-sm">Valor sugerido da premiação (R$)</span>
            <input className="w-full p-3 rounded border bg-transparent" type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required />
          </label>
        </div>

        {vehicleId && measured && (
          <div className="card section">
            <strong>Resultado da avaliação</strong>
            <p className="mt-2">
              {eligible
                ? 'Meta atingida ou superada.'
                : 'Meta ainda não atingida.'}
            </p>
            <p className="muted">
              Consumo: {actual.toFixed(3)} KM/L | Meta: {target.toFixed(3)} KM/L
            </p>
          </div>
        )}

        <label className="block">
          <span className="text-sm">Observações</span>
          <textarea className="w-full p-3 rounded border bg-transparent" rows={3} value={notes} onChange={e => setNotes(e.target.value)} />
        </label>

        {message && <p className="text-sm">{message}</p>}

        <button className="px-5 py-3 rounded bg-green-600 text-white font-semibold disabled:opacity-50" type="submit" disabled={loading}>
          {loading ? 'Salvando...' : 'Registrar avaliação'}
        </button>
      </form>

      <div className="card section mt-6">
        <h2 className="text-lg font-semibold mb-4">Histórico de avaliações</h2>
        {reviews.length === 0 ? (
          <p className="muted">Nenhuma avaliação registrada.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="p-2">Período</th>
                  <th className="p-2">Consumo</th>
                  <th className="p-2">Meta</th>
                  <th className="p-2">Valor</th>
                  <th className="p-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map(r => (
                  <tr key={r.id} className="border-b">
                    <td className="p-2">{r.period_start} até {r.period_end}</td>
                    <td className="p-2">{Number(r.measured_km_l).toFixed(3)}</td>
                    <td className="p-2">{Number(r.target_km_l).toFixed(3)}</td>
                    <td className="p-2">
                      {Number(r.proposed_amount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </td>
                    <td className="p-2">{r.status}</td>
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
