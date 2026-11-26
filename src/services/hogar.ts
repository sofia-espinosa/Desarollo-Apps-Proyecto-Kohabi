import { conCache } from "@/lib/cache";
import { supabase } from "@/lib/supabase";
import { Contexto, Hogar, Moneda, Perfil } from "@/types";
import { setMoneda } from "@/utils/format";

//Contexto del usuario
const leerContexto = async (userId: string): Promise<Contexto> => {
  const { data: perfilData, error: errorPerfil } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (errorPerfil) throw errorPerfil;
  if (perfilData === null) {
    throw new Error('Tu perfil no existe.');
  }
  const perfil = perfilData as Perfil;

  const { data: membresia, error: errorHogar } = await supabase
    .from('household_members')
    .select('households(*)')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle();
  if (errorHogar) throw errorHogar;

  const hogar = (membresia?.households ?? null) as unknown as Hogar | null;
  if (hogar === null) {
    return { userId, perfil, hogar: null, miembros: [perfil] };
  }

  const { data: filas, error: errorMiembros } = await supabase
    .from('household_members')
    .select('role, joined_at, profiles(*)')
    .eq('household_id', hogar.id)
    .order('joined_at', { ascending: true });
  if (errorMiembros) throw errorMiembros;

  const miembros = filas.map((fila) => ({
    ...(fila.profiles as unknown as Perfil),
    role: fila.role,
    joined_at: fila.joined_at,
  }));
  return { userId, perfil, hogar, miembros };
};

export const getContextoService = async (): Promise<Contexto | null> => {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (user === undefined) return null;

  const contexto = await conCache(`contexto:${user.id}`, () => leerContexto(user.id));
  setMoneda(contexto.hogar?.currency ?? 'CLP');
  return contexto;
};

//Hogar
export const crearHogarService = async (name: string, user_id: string, currency: Moneda) => {
  const { data, error } = await supabase
    .from('households')
    .insert({ name, created_by: user_id, currency })
    .select()
    .single();
  if (error) throw error;

  const { error: errorMiembro } = await supabase
    .from('household_members')
    .insert({ household_id: data.id, user_id, role: 'admin' });
  if (errorMiembro) throw errorMiembro;
};

export const unirseHogarService = async (code: string) => {
  const { error } = await supabase.rpc('join_household', { code });
  if (error) throw error;
};

export const cambiarMonedaService = async (household_id: string, currency: Moneda) => {
  const { error } = await supabase
    .from('households')
    .update({ currency })
    .eq('id', household_id);
  if (error) throw error;
};

//Integrantes
export const transferirAdminService = async (household_id: string, user_id: string) => {
  const { error } = await supabase.rpc('transferir_admin', { hid: household_id, nuevo: user_id });
  if (error) throw error;
};

export const quitarMiembroService = async (household_id: string, user_id: string) => {
  const { data, error } = await supabase
    .from('household_members')
    .delete()
    .eq('household_id', household_id)
    .eq('user_id', user_id)
    .select();
  if (error) throw error;
  if (data.length === 0) throw new Error('No tienes permiso para quitar a esta persona');
};

//Sueldos
export const getProporcionesService = async (household_id: string) => {
  const { data, error } = await supabase.rpc('proporciones_sueldo', { hid: household_id });
  if (error) throw error;
  const filas = data as { user_id: string, porcentaje: number }[];
  return Object.fromEntries(filas.map((fila) => [fila.user_id, fila.porcentaje.toString()])) as Record<string, string>;
};
