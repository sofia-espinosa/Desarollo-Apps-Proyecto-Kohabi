import { conCache } from "@/lib/cache";
import { supabase } from "@/lib/supabase";
import { DivisionInput, Gasto, GastoInput, Pago } from "@/types";

//Gastos
export const getGastosService = async () => conCache('gastos', async () => {
  const { data, error } = await supabase
    .from('expenses')
    .select('*, expense_splits(*)')
    .order('date', { ascending: false });
  if (error) throw error;
  return data as Gasto[];
});

export const getPagosService = async (household_id: string) => conCache(`pagos:${household_id}`, async () => {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('household_id', household_id)
    .order('date', { ascending: false });
  if (error) throw error;
  return data as Pago[];
});

export const getGastoService = async (id: string) => {
  const { data, error } = await supabase
    .from('expenses')
    .select('*, expense_splits(*)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as Gasto;
};

export const crearGastoService = async (gasto: GastoInput, divisiones: DivisionInput[]) => {
  const { data, error } = await supabase
    .from('expenses')
    .insert(gasto)
    .select()
    .single();
  if (error) throw error;

  if (divisiones.length > 0) {
    const { error: errorDivision } = await supabase
      .from('expense_splits')
      .insert(divisiones.map((division) => ({ ...division, expense_id: data.id })));
    if (errorDivision) {
      await supabase.from('expenses').delete().eq('id', data.id);
      throw errorDivision;
    }
  }
  return data.id as string;
};

export const borrarGastoService = async (id: string) => {
  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', id);
  if (error) throw error;
};

//Pagos entre miembros
export const crearPagoService = async (household_id: string, from_user: string, to_user: string, amount: number, date?: string) => {
  const { error } = await supabase
    .from('payments')
    .insert({ household_id, from_user, to_user, amount, date });
  if (error) throw error;
};
