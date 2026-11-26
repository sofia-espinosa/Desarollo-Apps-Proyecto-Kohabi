import { conCache } from "@/lib/cache";
import { supabase } from "@/lib/supabase";
import { Producto, ProductoInput } from "@/types";

//Despensa
export const getDespensaService = async (household_id: string) => conCache(`despensa:${household_id}`, async () => {
  const { data, error } = await supabase
    .from('pantry_items')
    .select('*')
    .eq('household_id', household_id)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Producto[];
});

export const getProductoService = async (id: string) => {
  const { data, error } = await supabase
    .from('pantry_items')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as Producto;
};

export const crearProductoService = async (household_id: string, added_by: string, producto: ProductoInput) => {
  const { error } = await supabase
    .from('pantry_items')
    .insert({ ...producto, household_id, added_by });
  if (error) throw error;
};

export const crearProductosService = async (household_id: string, added_by: string, productos: ProductoInput[]) => {
  const { error } = await supabase
    .from('pantry_items')
    .insert(productos.map((producto) => ({ ...producto, household_id, added_by })));
  if (error) throw error;
};

export const editarProductoService = async (id: string, producto: ProductoInput) => {
  const { error } = await supabase
    .from('pantry_items')
    .update(producto)
    .eq('id', id);
  if (error) throw error;
};

export const borrarProductoService = async (id: string) => {
  const { error } = await supabase
    .from('pantry_items')
    .delete()
    .eq('id', id);
  if (error) throw error;
};
