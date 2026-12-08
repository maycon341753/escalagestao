import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);

const ESTILOS = {
  sucesso: 'bg-emerald-600 text-white',
  erro: 'bg-red-600 text-white',
  info: 'bg-navy-800 text-white',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remover = useCallback((id) => setToasts((lista) => lista.filter((t) => t.id !== id)), []);

  const mostrar = useCallback(
    (mensagem, tipo) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((lista) => [...lista.slice(-3), { id, mensagem, tipo }]);
      setTimeout(() => remover(id), tipo === 'erro' ? 6000 : 3500);
    },
    [remover],
  );

  const api = useMemo(
    () => ({
      sucesso: (m) => mostrar(m, 'sucesso'),
      erro: (m) => mostrar(m, 'erro'),
      info: (m) => mostrar(m, 'info'),
    }),
    [mostrar],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="no-print pointer-events-none fixed right-4 top-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <button
            key={t.id}
            type="button"
            role="status"
            onClick={() => remover(t.id)}
            className={`pointer-events-auto rounded-xl px-4 py-3 text-left text-sm font-medium shadow-lg ${ESTILOS[t.tipo]}`}
          >
            {t.mensagem}
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
