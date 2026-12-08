import { supabase, exigir } from '../lib/supabase';

function normalizar(gestor) {
  return {
    nome: gestor.nome.trim(),
    cargo: gestor.cargo.trim(),
    horario_entrada: gestor.horario_entrada || null,
    horario_saida: gestor.horario_saida || null,
    ativo: Boolean(gestor.ativo),
    ordem: Number(gestor.ordem) || 0,
  };
}

export async function listarGestores() {
  return exigir(
    await supabase.from('gestores').select('*').order('ordem', { ascending: true }).order('nome', { ascending: true }),
  );
}

export async function criarGestor(gestor) {
  return exigir(await supabase.from('gestores').insert(normalizar(gestor)).select().single());
}

export async function atualizarGestor(id, gestor) {
  return exigir(await supabase.from('gestores').update(normalizar(gestor)).eq('id', id).select().single());
}

export async function alterarSituacaoGestor(id, ativo) {
  return exigir(await supabase.from('gestores').update({ ativo }).eq('id', id).select().single());
}

export async function excluirGestor(id) {
  exigir(await supabase.from('gestores').delete().eq('id', id));
}

/** Quantas marcações de escala o gestor possui (usado para avisar antes de excluir). */
export async function contarMarcacoesDoGestor(id) {
  const { count, error } = await supabase
    .from('escala_marcacoes')
    .select('id', { count: 'exact', head: true })
    .eq('gestor_id', id);
  if (error) throw error;
  return count || 0;
}
