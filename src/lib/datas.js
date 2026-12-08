// Todas as datas circulam como texto 'AAAA-MM-DD' para evitar problemas de fuso horário.

export const DIAS_SEMANA = [
  { curto: 'Seg', longo: 'Segunda-feira' },
  { curto: 'Ter', longo: 'Terça-feira' },
  { curto: 'Qua', longo: 'Quarta-feira' },
  { curto: 'Qui', longo: 'Quinta-feira' },
  { curto: 'Sex', longo: 'Sexta-feira' },
  { curto: 'Sáb', longo: 'Sábado' },
  { curto: 'Dom', longo: 'Domingo' },
];

export function parseData(iso) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

export function paraISO(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function hojeISO() {
  return paraISO(new Date());
}

export function somarDias(iso, dias) {
  const data = parseData(iso);
  data.setDate(data.getDate() + dias);
  return paraISO(data);
}

/** Índice do dia na semana começando na segunda: 0=Seg ... 6=Dom */
export function indiceDia(iso) {
  return (parseData(iso).getDay() + 6) % 7;
}

export function segundaDaSemana(iso) {
  return somarDias(iso, -indiceDia(iso));
}

/** Próxima segunda-feira (ou hoje, se hoje for segunda). */
export function proximaSegunda(iso = hojeISO()) {
  return segundaDaSemana(somarDias(iso, 6));
}

export function diasDaSemana(inicioISO) {
  return Array.from({ length: 7 }, (_, i) => somarDias(inicioISO, i));
}

export function formatarData(iso) {
  if (!iso) return '';
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function formatarDataCurta(iso) {
  if (!iso) return '';
  const [, mes, dia] = iso.split('-');
  return `${dia}/${mes}`;
}

export function formatarDataHora(timestamp) {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function formatarHora(hora) {
  return hora ? hora.slice(0, 5) : '';
}
