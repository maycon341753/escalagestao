// Regras de negócio da escala 5x2 (funções puras, sem acesso ao banco).
import { diasDaSemana } from './datas';

export const DIAS_TRABALHO = 5;
export const DIAS_FOLGA = 2;

export const TIPO_ROTULO = { T: 'Trabalho', F: 'Folga' };

export const STATUS_ESCALA = {
  rascunho: { rotulo: 'Rascunho', classe: 'bg-slate-100 text-slate-700 ring-slate-300' },
  publicada: { rotulo: 'Publicada', classe: 'bg-emerald-50 text-emerald-700 ring-emerald-300' },
  arquivada: { rotulo: 'Arquivada', classe: 'bg-amber-50 text-amber-800 ring-amber-300' },
};

export const MODOS_INICIAIS = [
  { valor: 'rodizio', rotulo: 'Rodízio sugerido (folgas alternadas entre os gestores)' },
  { valor: 'fim_de_semana', rotulo: 'Segunda a sexta (folga no sábado e domingo)' },
  { valor: 'todos_trabalho', rotulo: 'Tudo como Trabalho (montar as folgas manualmente)' },
];

/**
 * Gera as 7 marcações (Seg..Dom) de um gestor numa semana.
 * No rodízio, cada gestor recebe 2 folgas consecutivas que avançam a cada semana,
 * espalhando a cobertura e fazendo o fim de semana circular entre todos.
 */
export function gerarPadraoSemana(modo, indiceGestor, numeroSemana) {
  const padrao = Array(7).fill('T');
  if (modo === 'todos_trabalho') return padrao;
  if (modo === 'fim_de_semana') {
    padrao[5] = 'F';
    padrao[6] = 'F';
    return padrao;
  }
  const inicio = (5 + indiceGestor * 2 + (numeroSemana - 1) * 3) % 7;
  padrao[inicio] = 'F';
  padrao[(inicio + 1) % 7] = 'F';
  return padrao;
}

export const chaveMarcacao = (gestorId, data) => `${gestorId}|${data}`;

export function mapearMarcacoes(marcacoes = []) {
  const mapa = {};
  for (const m of marcacoes) mapa[chaveMarcacao(m.gestor_id, m.data)] = m;
  return mapa;
}

export function calcularCobertura(gestorIds, mapa, datas) {
  return datas.map((data) =>
    gestorIds.reduce((total, id) => total + (mapa[chaveMarcacao(id, data)]?.tipo === 'T' ? 1 : 0), 0),
  );
}

export function validarGestorSemana(gestorId, mapa, datas) {
  let trabalho = 0;
  let folga = 0;
  let vazio = 0;
  for (const data of datas) {
    const tipo = mapa[chaveMarcacao(gestorId, data)]?.tipo;
    if (tipo === 'T') trabalho += 1;
    else if (tipo === 'F') folga += 1;
    else vazio += 1;
  }
  return { trabalho, folga, vazio, valido: trabalho === DIAS_TRABALHO && folga === DIAS_FOLGA };
}

export function descreverInconsistencia(v) {
  const partes = [`${v.trabalho} dia(s) de trabalho e ${v.folga} folga(s)`];
  if (v.vazio) partes.push(`${v.vazio} dia(s) sem marcação`);
  return `${partes.join(', ')} — o correto é 5 de trabalho e 2 de folga`;
}

/** Resumo completo de uma semana: cobertura, totais e validação 5x2. */
export function resumoSemana(semana, gestorIds) {
  const datas = diasDaSemana(semana.data_inicio);
  const mapa = mapearMarcacoes(semana.marcacoes);
  const cobertura = calcularCobertura(gestorIds, mapa, datas);
  const validacoes = gestorIds.map((id) => ({ gestorId: id, ...validarGestorSemana(id, mapa, datas) }));
  return {
    datas,
    mapa,
    cobertura,
    validacoes,
    totalTrabalho: validacoes.reduce((s, v) => s + v.trabalho, 0),
    totalFolga: validacoes.reduce((s, v) => s + v.folga, 0),
    diasComUmGestor: cobertura.filter((c) => c === 1).length,
    diasSemGestor: cobertura.filter((c) => c === 0).length,
    inconsistencias: validacoes.filter((v) => !v.valido),
  };
}

/** Gestores que fazem parte da escala, na ordem do cadastro. */
export function gestoresDaEscala(escala, todosGestores) {
  if (!escala) return [];
  const ids = new Set();
  for (const s of escala.semanas) for (const m of s.marcacoes) ids.add(m.gestor_id);
  return todosGestores.filter((g) => ids.has(g.id));
}

export function semanaAtual(escala, hoje) {
  return escala.semanas.find((s) => s.data_inicio <= hoje && s.data_fim >= hoje)?.numero_semana || 1;
}

/** Escala em vigor hoje; senão a próxima futura; senão a mais recente. */
export function escalaVigente(escalas, hoje) {
  if (!escalas.length) return null;
  const vigentes = escalas.filter((e) => e.data_inicio <= hoje && e.data_fim >= hoje);
  return (
    vigentes.find((e) => e.status === 'publicada') ||
    vigentes.find((e) => e.status !== 'arquivada') ||
    vigentes[0] ||
    [...escalas].filter((e) => e.data_inicio > hoje).sort((a, b) => a.data_inicio.localeCompare(b.data_inicio))[0] ||
    escalas[0]
  );
}
