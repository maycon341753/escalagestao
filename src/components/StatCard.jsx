const CORES = {
  navy: 'bg-navy-50 text-navy-700',
  verde: 'bg-emerald-50 text-emerald-700',
  laranja: 'bg-orange-50 text-orange-600',
  ambar: 'bg-amber-100 text-amber-700',
  vermelho: 'bg-red-50 text-red-700',
  cinza: 'bg-slate-100 text-slate-600',
};

export default function StatCard({ titulo, valor, detalhe, Icone, cor = 'navy', destaque = false }) {
  return (
    <div
      className={`rounded-2xl border bg-white p-4 shadow-sm ${destaque ? 'border-amber-300 ring-2 ring-amber-100' : 'border-slate-200'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{titulo}</p>
        {Icone && (
          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${CORES[cor]}`}>
            <Icone className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-extrabold text-navy-900">{valor}</p>
      {detalhe && <p className="mt-0.5 text-xs text-slate-500">{detalhe}</p>}
    </div>
  );
}
