import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { IconeCalendario, IconePainel, IconeSair, IconeUsuarios } from './ui';

const LINKS = [
  { to: '/', rotulo: 'Dashboard', Icone: IconePainel, end: true },
  { to: '/escalas', rotulo: 'Escalas', Icone: IconeCalendario },
  { to: '/gestores', rotulo: 'Gestores', Icone: IconeUsuarios },
];

export default function Layout() {
  const { usuario, isAdmin, sair } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print bg-navy-900 text-white shadow-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link to="/" className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/15 text-sm font-black">5x2</span>
              <span className="truncate text-sm font-extrabold tracking-wide sm:text-base">ESCALA GERENCIAL 5x2</span>
            </Link>
            <div className="flex items-center gap-3">
              <span className="hidden max-w-[240px] truncate text-sm text-navy-100 md:block">{usuario?.email}</span>
              <button
                type="button"
                onClick={sair}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-navy-100 hover:bg-white/10 hover:text-white"
              >
                <IconeSair />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          </div>
          <nav className="-mb-px flex gap-1 overflow-x-auto">
            {LINKS.map(({ to, rotulo, Icone, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-2 whitespace-nowrap border-b-[3px] px-4 py-3 text-sm font-semibold transition ${
                    isActive ? 'border-white text-white' : 'border-transparent text-navy-100 hover:text-white'
                  }`
                }
              >
                <Icone className="h-4 w-4" />
                {rotulo}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {!isAdmin && (
        <div className="no-print border-b border-amber-200 bg-amber-50 text-sm text-amber-900">
          <div className="mx-auto max-w-7xl px-4 py-2 sm:px-6">
            <strong>Modo somente leitura.</strong> Seu usuário não está cadastrado como administrador, então não pode alterar
            dados. Cadastre-o na tabela <code className="font-mono">administradores</code> do Supabase.
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 print:max-w-none print:p-0">
        <Outlet />
      </main>
    </div>
  );
}
