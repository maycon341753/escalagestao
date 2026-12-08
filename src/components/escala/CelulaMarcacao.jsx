import { TIPO_ROTULO } from '../../lib/escala';

const ESTILOS = {
  T: 'border-emerald-200 bg-emerald-100 text-emerald-700',
  F: 'border-orange-200 bg-orange-100 text-orange-600',
};

export default function CelulaMarcacao({ tipo, editavel, onAlternar, rotulo }) {
  const estilo = ESTILOS[tipo] || 'border-dashed border-slate-300 bg-slate-50 text-slate-400';
  const descricao = TIPO_ROTULO[tipo] || 'sem marcação';

  if (!editavel) {
    return (
      <span className={`flex h-10 w-full items-center justify-center rounded-lg border text-base font-extrabold ${estilo}`} title={descricao}>
        {tipo || '–'}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onAlternar}
      aria-label={`${rotulo}: ${descricao}. Clique para alternar.`}
      title={`${descricao} — clique para alternar`}
      className={`h-10 w-full rounded-lg border text-base font-extrabold transition hover:brightness-95 hover:ring-2 hover:ring-navy-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-500 active:scale-95 ${estilo}`}
    >
      {tipo || '–'}
    </button>
  );
}
