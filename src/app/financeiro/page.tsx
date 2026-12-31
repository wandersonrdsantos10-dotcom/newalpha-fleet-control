
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';

const supabase = createClient();

type Expense = {
  id: string;
  vehicle_id: string | null;
  trip_id: string | null;
  expense_date: string;
  category: string;
  description: string;
  amount: number;
  payment_method: string | null;
  notes: string | null;
};

const emptyForm = {
  vehicle_id: '',
  trip_id: '',
  expense_date: new Date().toLocaleDateString('en-CA'),
  category: 'MANUTENÇÃO',
  description: '',
  amount: '',
  payment_method: 'PIX',
  notes: '',
};

export default function Page() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);
  const [fuelTotal, setFuelTotal] = useState(0);
  const [tollTotal, setTollTotal] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');

    const [expenseResult, vehicleResult, tripResult, fuelResult, tollResult] =
      await Promise.all([
        supabase.from('expenses').select('*').order('expense_date', { ascending: false }),
        supabase.from('vehicles').select('id, plate').order('plate'),
        supabase.from('trips').select('id, trip_number, origin, destination').order('trip_date', { ascending: false }),
        supabase.from('fuel_entries').select('total_value'),
        supabase.from('tolls').select('actual_amount'),
      ]);

    if (expenseResult.error) setError(expenseResult.error.message);
    else setExpenses(expenseResult.data || []);

    if (vehicleResult.error) setError(vehicleResult.error.message);
    else setVehicles(vehicleResult.data || []);

    if (tripResult.error) setError(tripResult.error.message);
    else setTrips(tripResult.data || []);

    if (fuelResult.error) setError(fuelResult.error.message);
    else setFuelTotal((fuelResult.data || []).reduce((sum, item) => sum + Number(item.total_value || 0), 0));

    if (tollResult.error) setError(tollResult.error.message);
    else setTollTotal((tollResult.data || []).reduce((sum, item) => sum + Number(item.actual_amount || 0), 0));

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

    if (!form.description.trim() || !form.amount || Number(form.amount) <= 0) {
      setError('Informe a descrição e um valor maior que zero.');
      return;
    }

    setSaving(true);

    const payload = {
      vehicle_id: form.vehicle_id || null,
      trip_id: form.trip_id || null,
      expense_date: form.expense_date,
      category: form.category,
      description: form.description.trim(),
      amount: Number(form.amount),
      payment_method: form.payment_method,
      notes: form.notes || null,
    };

    const result = editingId
      ? await supabase.from('expenses').update(payload).eq('id', editingId)
      : await supabase.from('expenses').insert(payload);

    if (result.error) {
      setError(result.error.message);
    } else {
      setForm(emptyForm);
      setEditingId(null);
      await loadData();
    }

    setSaving(false);
  }

  function editExpense(item: Expense) {
    setEditingId(item.id);
    setForm({
      vehicle_id: item.vehicle_id || '',
      trip_id: item.trip_id || '',
      expense_date: item.expense_date,
      category: item.category,
      description: item.description,
      amount: String(item.amount),
      payment_method: item.payment_method || 'PIX',
      notes: item.notes || '',
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteExpense(id: string) {
    if (!confirm('Deseja realmente excluir esta despesa?')) return;

    const { error } = await supabase.from('expenses').delete().eq('id', id);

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

  const otherTotal = expenses.reduce(
    (sum, item) => sum + Number(item.amount || 0), 0
  );

  const grandTotal = fuelTotal + tollTotal + otherTotal;

  function vehicleName(id: string | null) {
    return vehicles.find((v) => v.id === id)?.plate || 'Não vinculado';
  }

  function tripName(id: string | null) {
    const trip = trips.find((t) => t.id === id);
    return trip ? `${trip.trip_number} - ${trip.origin} → ${trip.destination}` : 'Não vinculada';
  }

  return (
    <div className="content">
      <div className="eyebrow">GESTÃO FINANCEIRA</div>
      <h1 className="page-title">Financeiro</h1>
      <p className="muted">
        Controle de despesas, custos operacionais e gastos da frota.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="card section">
          <p className="muted">Combustível</p>
          <h2 className="text-2xl font-bold">{money(fuelTotal)}</h2>
        </div>

        <div className="card section">
          <p className="muted">Pedágios</p>
          <h2 className="text-2xl font-bold">{money(tollTotal)}</h2>
        </div>

        <div className="card section">
          <p className="muted">Outras despesas</p>
          <h2 className="text-2xl font-bold">{money(otherTotal)}</h2>
        </div>

        <div className="card section">
          <p className="muted">Custo operacional registrado</p>
          <h2 className="text-2xl font-bold text-amber-600">{money(grandTotal)}</h2>
        </div>
      </div>

      <div className="card section mb-6">
        <h2>{editingId ? 'Editar despesa' : 'Novo lançamento de despesa'}</h2>
        <p className="muted mb-4">
          Registre despesas gerais e vincule a um veículo ou viagem quando necessário.
        </p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label>
            <span className="block mb-1">Data *</span>
            <input
              className="w-full p-3 rounded border"
              type="date"
              value={form.expense_date}
              onChange={(e) => updateField('expense_date', e.target.value)}
              required
            />
          </label>

          <label>
            <span className="block mb-1">Categoria *</span>
            <select
              className="w-full p-3 rounded border"
              value={form.category}
              onChange={(e) => updateField('category', e.target.value)}
            >
              <option value="MANUTENÇÃO">Manutenção</option>
              <option value="PNEUS">Pneus</option>
              <option value="LAVAGEM">Lavagem</option>
              <option value="DOCUMENTAÇÃO">Documentação</option>
              <option value="SEGURO">Seguro</option>
              <option value="ALIMENTAÇÃO">Alimentação</option>
              <option value="ESTACIONAMENTO">Estacionamento</option>
              <option value="OUTROS">Outros</option>
            </select>
          </label>

          <label>
            <span className="block mb-1">Descrição *</span>
            <input
              className="w-full p-3 rounded border"
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Ex.: Troca de óleo"
              required
            />
          </label>

          <label>
            <span className="block mb-1">Valor (R$) *</span>
            <input
              className="w-full p-3 rounded border"
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(e) => updateField('amount', e.target.value)}
              required
            />
          </label>

          <label>
            <span className="block mb-1">Veículo</span>
            <select
              className="w-full p-3 rounded border"
              value={form.vehicle_id}
              onChange={(e) => updateField('vehicle_id', e.target.value)}
            >
              <option value="">Não vincular a veículo</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.plate}</option>
              ))}
            </select>
          </label>

          <label>
            <span className="block mb-1">Viagem</span>
            <select
              className="w-full p-3 rounded border"
              value={form.trip_id}
              onChange={(e) => updateField('trip_id', e.target.value)}
            >
              <option value="">Não vincular a viagem</option>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.trip_number} - {t.origin} → {t.destination}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="block mb-1">Forma de pagamento</span>
            <select
              className="w-full p-3 rounded border"
              value={form.payment_method}
              onChange={(e) => updateField('payment_method', e.target.value)}
            >
              <option value="PIX">PIX</option>
              <option value="CARTAO">Cartão</option>
              <option value="DINHEIRO">Dinheiro</option>
              <option value="BOLETO">Boleto</option>
              <option value="OUTRO">Outro</option>
            </select>
          </label>

          <label>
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
              {saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Registrar despesa'}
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
        <h2>Histórico de outras despesas</h2>
        <p className="muted mb-4">
          Consulte, edite e exclua os lançamentos registrados.
        </p>

        {loading ? (
          <p className="muted">Carregando...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="text-left p-3">Data</th>
                  <th className="text-left p-3">Categoria</th>
                  <th className="text-left p-3">Descrição</th>
                  <th className="text-left p-3">Veículo</th>
                  <th className="text-left p-3">Viagem</th>
                  <th className="text-left p-3">Valor</th>
                  <th className="text-left p-3">Ações</th>
                </tr>
              </thead>

              <tbody>
                {expenses.map((item) => (
                  <tr key={item.id} className="border-t">
                    <td className="p-3">
                      {new Date(item.expense_date + 'T12:00:00').toLocaleDateString('pt-BR')}
                    </td>
                    <td className="p-3">{item.category}</td>
                    <td className="p-3">{item.description}</td>
                    <td className="p-3">{vehicleName(item.vehicle_id)}</td>
                    <td className="p-3">{tripName(item.trip_id)}</td>
                    <td className="p-3 font-semibold">{money(Number(item.amount))}</td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="text-blue-600"
                          onClick={() => editExpense(item)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="text-red-600"
                          onClick={() => deleteExpense(item.id)}
                        >
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {expenses.length === 0 && (
                  <tr>
                    <td className="p-3 muted" colSpan={7}>
                      Nenhuma despesa adicional cadastrada.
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
