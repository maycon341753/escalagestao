import Spinner from './Spinner';

const VARIANTES = {
  primary: 'bg-navy-700 text-white hover:bg-navy-800 focus-visible:ring-navy-500',
  secondary: 'border border-slate-300 bg-white text-navy-800 hover:bg-slate-50 focus-visible:ring-navy-500',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500',
  ghost: 'text-slate-600 hover:bg-slate-100 focus-visible:ring-slate-400',
};

const TAMANHOS = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-base',
};

export default function Button({
  variante = 'primary',
  tamanho = 'md',
  carregando = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || carregando}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTES[variante]} ${TAMANHOS[tamanho]} ${className}`}
      {...props}
    >
      {carregando && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}
