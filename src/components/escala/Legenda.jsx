export default function Legenda({ className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-700 ${className}`}>
      <span className="flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-md border border-emerald-200 bg-emerald-100 font-extrabold text-emerald-700">
          T
        </span>
        Trabalho
      </span>
      <span className="flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-md border border-orange-200 bg-orange-100 font-extrabold text-orange-600">
          F
        </span>
        Folga
      </span>
      <span className="flex items-center gap-2">
        <span className="h-4 w-4 rounded border border-amber-300 bg-amber-100" />
        Apenas 1 gestor no dia
      </span>
    </div>
  );
}
