import { supabase } from "@/lib/supabase";

//Perfil
export const editarPerfilService = async (id: string, name: string, monthly_budget: number) => {
  const { error } = await supabase
    .from('profiles')
    .update({ name, monthly_budget })
    .eq('id', id);
  if (error) throw error;
};

//Sueldo
export const getSueldoService = async (user_id: string) => {
  const { data, error } = await supabase
    .from('incomes')
    .select('amount')
    .eq('user_id', user_id)
    .maybeSingle();
  if (error) throw error;
  return data === null ? null : data.amount as number;
};

export const guardarSueldoService = async (user_id: string, amount: number) => {
  const { error } = await supabase
    .from('incomes')
    .upsert({ user_id, amount, updated_at: new Date().toISOString() });
  if (error) throw error;
};

export const borrarSueldoService = async (user_id: string) => {
  const { error } = await supabase
    .from('incomes')
    .delete()
    .eq('user_id', user_id);
  if (error) throw error;
};
