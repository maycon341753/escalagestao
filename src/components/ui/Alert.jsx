import { IconeAlerta, IconeCheck } from './Icones';

const ESTILOS = {
  aviso: 'border-amber-300 bg-amber-50 text-amber-900',
  erro: 'border-red-300 bg-red-50 text-red-900',
  info: 'border-navy-200 bg-navy-50 text-navy-900',
  sucesso: 'border-emerald-300 bg-emerald-50 text-emerald-900',
};

export default function Alert({ tipo = 'info', titulo, children, className = '' }) {
  const Icone = tipo === 'sucesso' ? IconeCheck : IconeAlerta;
  return (
    <div role={tipo === 'erro' ? 'alert' : 'status'} className={`flex gap-3 rounded-xl border px-4 py-3 text-sm ${ESTILOS[tipo]} ${className}`}>
      <Icone className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1">
        {titulo && <p className="font-bold">{titulo}</p>}
        {children && <div className={titulo ? 'mt-1' : ''}>{children}</div>}
      </div>
    </div>
  );
}
