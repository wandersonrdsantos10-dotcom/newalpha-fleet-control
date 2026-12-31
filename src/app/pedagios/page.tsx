
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';

const supabase = createClient();

type Toll = {
  id: string;
  trip_id: string;
  toll_date: string;
  plaza: string;
  expected_amount: number;
  actual_amount: number;
  reimbursed_amount: number;
  due_date: string | null;
  payment_method: string | null;
  status: string;
  notes: string | null;
};

const emptyForm = {
  trip_id: '',
  toll_date: '',
  plaza: '',
  expected_amount: '',
  actual_amount: '',
  reimbursed_amount: '0',
  due_date: '',
  payment_method: 'TAG',
  status: 'PENDENTE',
  notes: '',
};

export default function Page() {
  const [tolls, setTolls] = useState<Toll[]>([]);
  const [trips, setTrips] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');

    const [tollResult, tripResult, vehicleResult, driverResult] =
      await Promise.all([
        supabase.from('tolls').select('*').order('toll_date', { ascending: false }),
        supabase.from('trips').select('*').order('trip_date', { ascending: false }),
        supabase.from('vehicles').select('id, plate'),
        supabase.from('drivers').select('id, full_name'),
      ]);

    if (tollResult.error) setError(tollResult.error.message);
    else setTolls(tollResult.data || []);

    if (tripResult.error) setError(tripResult.error.message);
    else setTrips(tripResult.data || []);

    if (vehicleResult.error) setError(vehicleResult.error.message);
    else setVehicles(vehicleResult.data || []);

    if (driverResult.error) setError(driverResult.error.message);
    else setDrivers(driverResult.data || []);

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function updateField(field: string, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (
      !form.trip_id ||
      !form.toll_date ||
      !form.plaza.trim() ||
      form.expected_amount === '' ||
      form.actual_amount === ''
    ) {
      setError('Preencha todos os campos obrigatórios.');
      return;
    }

    const expected = Number(form.expected_amount);
    const actual = Number(form.actual_amount);
    const reimbursed = Number(form.reimbursed_amount || 0);

    if (expected < 0 || actual < 0 || reimbursed < 0 || reimbursed > actual) {
      setError('Confira os valores informados. O reembolso não pode superar o valor pago.');
      return;
    }

    setSaving(true);

    const calculatedStatus =
      reimbursed >= actual && actual > 0
        ? 'RECEBIDO'
        : reimbursed > 0
          ? 'PARCIAL'
          : 'PENDENTE';

    const payload = {
      trip_id: form.trip_id,
      toll_date: form.toll_date,
      plaza: form.plaza.trim(),
      expected_amount: expected,
      actual_amount: actual,
      reimbursed_amount: reimbursed,
      due_date: form.due_date || null,
      payment_method: form.payment_method || null,
      status: calculatedStatus,
      notes: form.notes || null,
    };

    const result = editingId
      ? await supabase.from('tolls').update(payload).eq('id', editingId)
      : await supabase.from('tolls').insert(payload);

    if (result.error) {
      setError(result.error.message);
    } else {
      setForm(emptyForm);
      setEditingId(null);
      await loadData();
    }

    setSaving(false);
  }

  function editToll(toll: Toll) {
    setEditingId(toll.id);
    setForm({
      trip_id: toll.trip_id,
      toll_date: toll.toll_date,
      plaza: toll.plaza,
      expected_amount: String(toll.expected_amount),
      actual_amount: String(toll.actual_amount),
      reimbursed_amount: String(toll.reimbursed_amount),
      due_date: toll.due_date || '',
      payment_method: toll.payment_method || 'TAG',
      status: toll.status,
      notes: toll.notes || '',
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteToll(id: string) {
    if (!confirm('Deseja realmente excluir este pedágio?')) return;

    const { error } = await supabase.from('tolls').delete().eq('id', id);

    if (error) setError(error.message);
    else await loadData();
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
  }

  const money = (value: number) =>
    Number(value || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  const totalPaid = tolls.reduce(
    (sum, item) => sum + Number(item.actual_amount || 0), 0
  );

  const totalReceived = tolls.reduce(
    (sum, item) => sum + Number(item.reimbursed_amount || 0), 0
  );

  const pending = totalPaid - totalReceived;

  function getTrip(tripId: string) {
    return trips.find((trip) => trip.id === tripId);
  }

  function getTripDetails(tripId: string) {
    const trip = getTrip(tripId);
    if (!trip) return 'Viagem não encontrada';

    const vehicle = vehicles.find((v) => v.id === trip.vehicle_id);
    const driver = drivers.find((d) => d.id === trip.driver_id);

    return `${trip.trip_number} | ${trip.origin} → ${trip.destination} | ${vehicle?.plate || 'Sem placa'} | ${driver?.full_name || 'Sem motorista'}`;
  }

  function getStatus(toll: Toll) {
    const paid = Number(toll.actual_amount || 0);
    const received = Number(toll.reimbursed_amount || 0);

    if (paid > 0 && received >= paid) return 'RECEBIDO';
    if (received > 0) return 'PARCIAL';
    return 'PENDENTE';
  }

  return (
    <div className="content">
      <div className="eyebrow">CONTROLE FINANCEIRO</div>
      <h1 className="page-title">Pedágios</h1>
      <p className="muted">
        Controle de despesas com pedágio, valores pagos e reembolsos por viagem.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card section">
          <p className="muted">Total pago em pedágios</p>
          <h2 className="text-2xl font-bold">{money(totalPaid)}</h2>
        </div>

        <div className="card section">
          <p className="muted">Total reembolsado</p>
          <h2 className="text-2xl font-bold">{money(totalReceived)}</h2>
        </div>

        <div className="card section">
          <p className="muted">Reembolso pendente</p>
          <h2 className="text-2xl font-bold text-amber-600">{money(pending)}</h2>
        </div>
      </div>

      <div className="card section mb-6">
        <h2>{editingId ? 'Editar pedágio' : 'Novo lançamento de pedágio'}</h2>
        <p className="muted mb-4">
          Vincule o pedágio a uma viagem cadastrada.
        </p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label>
            <span className="block mb-1">Viagem *</span>
            <select
              className="w-full p-3 rounded border"
              value={form.trip_id}
              onChange={(e) => updateField('trip_id', e.target.value)}
              required
            >
              <option value="">Selecione a viagem</option>
              {trips.map((trip) => (
                <option key={trip.id} value={trip.id}>
                  {trip.trip_number} - {trip.origin} → {trip.destination}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="block mb-1">Data do pedágio *</span>
            <input
              className="w-full p-3 rounded border"
              type="date"
              value={form.toll_date}
              onChange={(e) => updateField('toll_date', e.target.value)}
              required
            />
          </label>

          <label>
            <span className="block mb-1">Praça de pedágio *</span>
            <input
              className="w-full p-3 rounded border"
              value={form.plaza}
              onChange={(e) => updateField('plaza', e.target.value)}
              placeholder="Nome da praça"
              required
            />
          </label>

          <label>
            <span className="block mb-1">Valor previsto (R$) *</span>
            <input
              className="w-full p-3 rounded border"
              type="number"
              min="0"
              step="0.01"
              value={form.expected_amount}
              onChange={(e) => updateField('expected_amount', e.target.value)}
              required
            />
          </label>

          <label>
            <span className="block mb-1">Valor efetivamente pago (R$) *</span>
            <input
              className="w-full p-3 rounded border"
              type="number"
              min="0"
              step="0.01"
              value={form.actual_amount}
              onChange={(e) => updateField('actual_amount', e.target.value)}
              required
            />
          </label>

          <label>
            <span className="block mb-1">Valor reembolsado (R$)</span>
            <input
              className="w-full p-3 rounded border"
              type="number"
              min="0"
              step="0.01"
              value={form.reimbursed_amount}
              onChange={(e) => updateField('reimbursed_amount', e.target.value)}
            />
          </label>

          <label>
            <span className="block mb-1">Previsão de reembolso</span>
            <input
              className="w-full p-3 rounded border"
              type="date"
              value={form.due_date}
              onChange={(e) => updateField('due_date', e.target.value)}
            />
          </label>

          <label>
            <span className="block mb-1">Forma de pagamento</span>
            <select
              className="w-full p-3 rounded border"
              value={form.payment_method}
              onChange={(e) => updateField('payment_method', e.target.value)}
            >
              <option value="TAG">TAG</option>
              <option value="DINHEIRO">Dinheiro</option>
              <option value="CARTAO">Cartão</option>
              <option value="PIX">PIX</option>
              <option value="OUTRO">Outro</option>
            </select>
          </label>

          <label className="md:col-span-2">
            <span className="block mb-1">Observações</span>
            <input
              className="w-full p-3 rounded border"
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Informações adicionais"
            />
          </label>

          <div className="md:col-span-2 flex gap-3 flex-wrap">
            <button
              className="px-5 py-3 rounded bg-green-700 text-white font-semibold"
              type="submit"
              disabled={saving}
            >
              {saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Registrar pedágio'}
            </button>

            {editingId && (
              <button
                className="px-5 py-3 rounded border"
                type="button"
                onClick={cancelEdit}
              >
                Cancelar edição
              </button>
            )}
          </div>
        </form>

        {error && <p className="text-red-600 mt-4">{error}</p>}
      </div>

      <div className="card section">
        <h2>Histórico de pedágios</h2>
        <p className="muted mb-4">
          Acompanhe despesas e valores que ainda precisam ser reembolsados.
        </p>

        {loading ? (
          <p className="muted">Carregando...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="text-left p-3">Data</th>
                  <th className="text-left p-3">Viagem / Rota</th>
                  <th className="text-left p-3">Praça</th>
                  <th className="text-left p-3">Pago</th>
                  <th className="text-left p-3">Reembolsado</th>
                  <th className="text-left p-3">Pendente</th>
                  <th className="text-left p-3">Situação</th>
                  <th className="text-left p-3">Ações</th>
                </tr>
              </thead>

              <tbody>
                {tolls.map((toll) => {
                  const balance =
                    Number(toll.actual_amount) - Number(toll.reimbursed_amount);

                  const status = getStatus(toll);

                  return (
                    <tr key={toll.id} className="border-t">
                      <td className="p-3">
                        {new Date(toll.toll_date + 'T12:00:00').toLocaleDateString('pt-BR')}
                      </td>
                      <td className="p-3">{getTripDetails(toll.trip_id)}</td>
                      <td className="p-3">{toll.plaza}</td>
                      <td className="p-3">{money(Number(toll.actual_amount))}</td>
                      <td className="p-3">{money(Number(toll.reimbursed_amount))}</td>
                      <td className="p-3 font-semibold">{money(balance)}</td>
                      <td className="p-3">
                        <span className={
                          status === 'RECEBIDO'
                            ? 'text-green-600 font-semibold'
                            : status === 'PARCIAL'
                              ? 'text-amber-600 font-semibold'
                              : 'text-red-600 font-semibold'
                        }>
                          {status === 'RECEBIDO'
                            ? 'Recebido'
                            : status === 'PARCIAL'
                              ? 'Parcial'
                              : 'Pendente'}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            className="text-blue-600"
                            onClick={() => editToll(toll)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="text-red-600"
                            onClick={() => deleteToll(toll.id)}
                          >
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {tolls.length === 0 && (
                  <tr>
                    <td className="p-3 muted" colSpan={8}>
                      Nenhum pedágio cadastrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
