import { conCache } from "@/lib/cache";
import { supabase } from "@/lib/supabase";
import { Cuenta, CuentaInput, DivisionInput } from "@/types";
import { borrarGastoService, crearGastoService } from "./gastos";

//Cuentas fijas
export const getCuentasService = async (household_id: string) => conCache(`cuentas:${household_id}`, async () => {
  const { data, error } = await supabase
    .from('bills')
    .select('*, bill_payments(*)')
    .eq('household_id', household_id)
    .order('due_date', { ascending: true });
  if (error) throw error;
  return data as Cuenta[];
});

export const crearCuentaService = async (household_id: string, cuenta: CuentaInput) => {
  const { error } = await supabase
    .from('bills')
    .insert({ ...cuenta, household_id });
  if (error) throw error;
};

export const getCuentaService = async (id: string) => {
  const { data, error } = await supabase
    .from('bills')
    .select('*, bill_payments(*)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as Cuenta;
};

export const editarCuentaService = async (id: string, cuenta: CuentaInput) => {
  const { error } = await supabase
    .from('bills')
    .update(cuenta)
    .eq('id', id);
  if (error) throw error;
};

export const borrarCuentaService = async (id: string) => {
  const { error } = await supabase
    .from('bills')
    .delete()
    .eq('id', id);
  if (error) throw error;
};

//Pagos del mes
export const pagarCuentaService = async (
  cuenta: Cuenta,
  period: string,
  paid_by: string,
  amount: number,
  divisiones: DivisionInput[],
  descripcion: string,
) => {
  let expense_id: string | null = null;
  if (divisiones.length > 0) {
    expense_id = await crearGastoService({
      household_id: cuenta.household_id,
      paid_by,
      description: descripcion,
      category: 'arriendo_servicios',
      amount,
      type: 'common',
    }, divisiones);
  }

  const { error } = await supabase
    .from('bill_payments')
    .insert({ bill_id: cuenta.id, period, paid_by, amount, expense_id });
  if (error) {
    if (expense_id !== null) await borrarGastoService(expense_id);
    throw error;
  }
};

export const desmarcarCuentaService = async (pago_id: string) => {
  const { error } = await supabase
    .from('bill_payments')
    .delete()
    .eq('id', pago_id);
  if (error) throw error;
};
