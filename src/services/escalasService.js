import { supabase, exigir } from '../lib/supabase';
import { somarDias, segundaDaSemana, indiceDia } from '../lib/datas';
import { gerarPadraoSemana } from '../lib/escala';

const CONFLITO_MARCACAO = 'semana_id,gestor_id,data';
const TAMANHO_LOTE = 500;

function normalizarEscala(registro) {
  const { escala_semanas: semanas = [], ...escala } = registro;
  return {
    ...escala,
    semanas: [...semanas]
      .sort((a, b) => a.numero_semana - b.numero_semana)
      .map(({ escala_marcacoes: marcacoes = [], ...semana }) => ({ ...semana, marcacoes })),
  };
}

/** Uma escala sempre começa numa segunda-feira e dura 3 semanas (21 dias). */
export function calcularPeriodo(dataInicio) {
  const inicio = segundaDaSemana(dataInicio);
  return { inicio, fim: somarDias(inicio, 20) };
}

export async function listarEscalas() {
  return exigir(
    await supabase
      .from('escalas')
      .select('*')
      .order('data_inicio', { ascending: false })
      .order('created_at', { ascending: false }),
  );
}

export async function obterEscala(id) {
  const registro = exigir(
    await supabase.from('escalas').select('*, escala_semanas(*, escala_marcacoes(*))').eq('id', id).maybeSingle(),
  );
  return registro ? normalizarEscala(registro) : null;
}

export async function atualizarEscala(id, campos) {
  return exigir(await supabase.from('escalas').update(campos).eq('id', id).select().single());
}

export async function excluirEscala(id) {
  exigir(await supabase.from('escalas').delete().eq('id', id));
}

async function inserirMarcacoes(linhas) {
  for (let i = 0; i < linhas.length; i += TAMANHO_LOTE) {
    exigir(
      await supabase
        .from('escala_marcacoes')
        .upsert(linhas.slice(i, i + TAMANHO_LOTE), { onConflict: CONFLITO_MARCACAO, ignoreDuplicates: true }),
    );
  }
}

/** Cria a escala e suas 3 semanas. Desfaz tudo se algo falhar. */
async function criarEstrutura({ nome, data_inicio }) {
  const { inicio, fim } = calcularPeriodo(data_inicio);
  const escala = exigir(
    await supabase
      .from('escalas')
      .insert({ nome: nome.trim(), data_inicio: inicio, data_fim: fim, status: 'rascunho' })
      .select()
      .single(),
  );
  try {
    const semanas = exigir(
      await supabase
        .from('escala_semanas')
        .insert(
          [1, 2, 3].map((n) => ({
            escala_id: escala.id,
            numero_semana: n,
            data_inicio: somarDias(inicio, (n - 1) * 7),
            data_fim: somarDias(inicio, (n - 1) * 7 + 6),
          })),
        )
        .select(),
    );
    semanas.sort((a, b) => a.numero_semana - b.numero_semana);
    return { escala, semanas };
  } catch (erro) {
    await supabase.from('escalas').delete().eq('id', escala.id);
    throw erro;
  }
}

function gerarLinhasPadrao(semanas, gestorIds, modo, deslocamento = 0) {
  const linhas = [];
  for (const semana of semanas) {
    gestorIds.forEach((gestorId, i) => {
      gerarPadraoSemana(modo, i + deslocamento, semana.numero_semana).forEach((tipo, dia) => {
        linhas.push({ semana_id: semana.id, gestor_id: gestorId, data: somarDias(semana.data_inicio, dia), tipo });
      });
    });
  }
  return linhas;
}

export async function criarEscala({ nome, data_inicio, modo, gestorIds }) {
  const { escala, semanas } = await criarEstrutura({ nome, data_inicio });
  try {
    await inserirMarcacoes(gerarLinhasPadrao(semanas, gestorIds, modo));
  } catch (erro) {
    await excluirEscala(escala.id).catch(() => {});
    throw erro;
  }
  return escala;
}

/**
 * Cria uma NOVA escala copiando as marcações de outra (por semana e dia da semana).
 * A escala de origem nunca é alterada — usado em "Duplicar" e "Repetir rodízio".
 */
export async function duplicarEscala(idOrigem, { nome, data_inicio }) {
  const origem = await obterEscala(idOrigem);
  if (!origem) throw new Error('Escala de origem não encontrada.');
  const { escala, semanas } = await criarEstrutura({ nome, data_inicio });
  try {
    const linhas = [];
    for (const semanaOrigem of origem.semanas) {
      const destino = semanas.find((s) => s.numero_semana === semanaOrigem.numero_semana);
      if (!destino) continue;
      for (const m of semanaOrigem.marcacoes) {
        linhas.push({
          semana_id: destino.id,
          gestor_id: m.gestor_id,
          data: somarDias(destino.data_inicio, indiceDia(m.data)),
          tipo: m.tipo,
        });
      }
    }
    await inserirMarcacoes(linhas);
  } catch (erro) {
    await excluirEscala(escala.id).catch(() => {});
    throw erro;
  }
  return escala;
}

/** Grava (cria ou altera) uma marcação T/F. */
export async function salvarMarcacao({ semana_id, gestor_id, data, tipo }) {
  return exigir(
    await supabase
      .from('escala_marcacoes')
      .upsert({ semana_id, gestor_id, data, tipo }, { onConflict: CONFLITO_MARCACAO })
      .select()
      .single(),
  );
}

/** Copia as marcações da semana de origem para a semana de destino (mesmo dia da semana). */
export async function copiarSemana(semanaOrigem, semanaDestino) {
  const linhas = semanaOrigem.marcacoes.map((m) => ({
    semana_id: semanaDestino.id,
    gestor_id: m.gestor_id,
    data: somarDias(semanaDestino.data_inicio, indiceDia(m.data)),
    tipo: m.tipo,
  }));
  if (!linhas.length) return [];
  return exigir(
    await supabase.from('escala_marcacoes').upsert(linhas, { onConflict: CONFLITO_MARCACAO }).select(),
  );
}

/** Inclui gestores numa escala existente, com um padrão inicial nas 3 semanas. */
export async function incluirGestoresNaEscala(escala, gestorIds, modo, deslocamento = 0) {
  await inserirMarcacoes(gerarLinhasPadrao(escala.semanas, gestorIds, modo, deslocamento));
}

export async function removerGestorDaEscala(escala, gestorId) {
  exigir(
    await supabase
      .from('escala_marcacoes')
      .delete()
      .eq('gestor_id', gestorId)
      .in(
        'semana_id',
        escala.semanas.map((s) => s.id),
      ),
  );
}
