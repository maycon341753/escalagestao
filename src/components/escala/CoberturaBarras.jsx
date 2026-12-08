import { DIAS_SEMANA, formatarDataCurta } from '../../lib/datas';

export default function CoberturaBarras({ datas, cobertura, totalGestores }) {
  const maximo = Math.max(totalGestores, ...cobertura, 1);
  return (
    <div className="grid grid-cols-7 gap-2 sm:gap-3">
      {cobertura.map((valor, i) => {
        const cor = valor === 0 ? 'bg-red-500' : valor === 1 ? 'bg-amber-400' : 'bg-emerald-500';
        return (
          <div key={datas[i]} className="flex flex-col items-center gap-1.5">
            <span className={`text-sm font-extrabold ${valor <= 1 ? 'text-amber-700' : 'text-navy-900'}`}>{valor}</span>
            <div className="flex h-32 w-full max-w-14 items-end rounded-lg bg-slate-100">
              <div
                className={`w-full rounded-lg ${cor} transition-all`}
                style={{ height: `${Math.max((valor / maximo) * 100, valor ? 8 : 0)}%` }}
                title={`${DIAS_SEMANA[i].longo}: ${valor} gestor(es) trabalhando`}
              />
            </div>
            <span className="text-xs font-semibold text-slate-700">{DIAS_SEMANA[i].curto}</span>
            <span className="-mt-1 text-[10px] text-slate-400">{formatarDataCurta(datas[i])}</span>
          </div>
        );
      })}
    </div>
  );
}
