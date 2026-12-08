import { useMemo } from 'react';
import { DIAS_SEMANA, formatarDataCurta, formatarHora } from '../../lib/datas';
import { chaveMarcacao, descreverInconsistencia, resumoSemana } from '../../lib/escala';
import CelulaMarcacao from './CelulaMarcacao';
import { IconeAlerta, IconeCheck, IconeX } from '../ui';

function classeCobertura(valor) {
  if (valor === 0) return 'bg-red-100 text-red-700';
  if (valor === 1) return 'bg-amber-100 text-amber-800';
  return 'bg-slate-100 text-navy-900';
}

export default function TabelaSemana({ semana, gestores, editavel = false, onAlternar, onRemoverGestor }) {
  const ids = useMemo(() => gestores.map((g) => g.id), [gestores]);
  const resumo = useMemo(() => resumoSemana(semana, ids), [semana, ids]);
  const validacaoPorGestor = useMemo(
    () => Object.fromEntries(resumo.validacoes.map((v) => [v.gestorId, v])),
    [resumo],
  );

  if (!gestores.length) {
    return <p className="px-5 py-8 text-center text-sm text-slate-500">Nenhum gestor nesta escala.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 min-w-[170px] bg-navy-800 px-3 py-2.5 text-left font-semibold text-white">Gestor</th>
            {resumo.datas.map((data, i) => (
              <th key={data} className="bg-navy-800 px-1.5 py-2 text-center font-semibold text-white">
                <span className="hidden lg:inline">{DIAS_SEMANA[i].longo}</span>
                <span className="lg:hidden">{DIAS_SEMANA[i].curto}</span>
                <span className="block text-[11px] font-normal text-navy-100">{formatarDataCurta(data)}</span>
              </th>
            ))}
            <th className="w-20 bg-navy-800 px-2 py-2 text-center font-semibold text-white">5x2</th>
          </tr>
        </thead>
        <tbody>
          {gestores.map((gestor) => {
            const v = validacaoPorGestor[gestor.id];
            const horario =
              gestor.horario_entrada && gestor.horario_saida
                ? ` · ${formatarHora(gestor.horario_entrada)}–${formatarHora(gestor.horario_saida)}`
                : '';
            return (
              <tr key={gestor.id} className={v.valido ? '' : 'bg-red-50/40'}>
                <td className="sticky left-0 z-10 border-b border-slate-200 bg-white px-3 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy-900">{gestor.nome}</p>
                      <p className="truncate text-xs text-slate-500">
                        {gestor.cargo}
                        {horario}
                      </p>
                    </div>
                    {editavel && onRemoverGestor && (
                      <button
                        type="button"
                        onClick={() => onRemoverGestor(gestor)}
                        className="rounded p-0.5 text-slate-300 hover:bg-red-50 hover:text-red-600"
                        title="Remover gestor desta escala"
                        aria-label={`Remover ${gestor.nome} desta escala`}
                      >
                        <IconeX className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </td>
                {resumo.datas.map((data, i) => {
                  const tipo = resumo.mapa[chaveMarcacao(gestor.id, data)]?.tipo;
                  return (
                    <td key={data} className="border-b border-slate-200 p-1">
                      <CelulaMarcacao
                        tipo={tipo}
                        editavel={editavel}
                        rotulo={`${gestor.nome}, ${DIAS_SEMANA[i].longo} ${formatarDataCurta(data)}`}
                        onAlternar={() => onAlternar?.(semana, gestor.id, data, tipo)}
                      />
                    </td>
                  );
                })}
                <td className="border-b border-slate-200 px-1 text-center">
                  {v.valido ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <IconeCheck className="h-4 w-4" /> OK
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700"
                      title={descreverInconsistencia(v)}
                    >
                      <IconeAlerta className="h-3.5 w-3.5" />
                      {v.trabalho}T/{v.folga}F
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
          <tr>
            <td className="sticky left-0 z-10 bg-slate-100 px-3 py-2.5 font-bold text-navy-900">Cobertura diária</td>
            {resumo.cobertura.map((valor, i) => (
              <td key={resumo.datas[i]} className={`px-1 py-2 text-center ${classeCobertura(valor)}`}>
                <span className="text-lg font-extrabold">{valor}</span>
                {valor <= 1 && (
                  <span className="block text-[10px] font-bold uppercase leading-tight">
                    {valor === 1 ? '1 gestor' : 'sem gestor'}
                  </span>
                )}
              </td>
            ))}
            <td className="bg-slate-100" />
          </tr>
        </tbody>
      </table>
    </div>
  );
}
