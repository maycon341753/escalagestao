import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const chaveAnon = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigurado = Boolean(url && chaveAnon);

export const supabase = supabaseConfigurado
  ? createClient(url, chaveAnon, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null;

/** Lança o erro do Supabase (se houver) e devolve os dados. */
export function exigir({ data, error }) {
  if (error) throw error;
  return data;
}
