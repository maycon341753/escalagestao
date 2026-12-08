import { useEffect, useState } from 'react';
import { Alert, Button, Campo, Modal, classeInput } from '../ui';
import { MODOS_INICIAIS } from '../../lib/escala';

export default function IncluirGestoresModal({ aberto, gestores, onFechar, onConfirmar, salvando, erro }) {
  const [selecionados, setSelecionados] = useState([]);
  const [modo, setModo] = useState('rodizio');

  useEffect(() => {
    if (aberto) {
      setSelecionados(gestores.map((g) => g.id));
      setModo('rodizio');
    }
  }, [aberto, gestores]);

  const alternar = (id) =>
    setSelecionados((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <Modal
      aberto={aberto}
      titulo="Incluir gestores na escala"
      onFechar={salvando ? undefined : onFechar}
      rodape={
        <>
          <Button variante="secondary" onClick={onFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button
            onClick={() => onConfirmar(gestores.filter((g) => selecionados.includes(g.id)).map((g) => g.id), modo)}
            carregando={salvando}
            disabled={!selecionados.length}
          >
            Incluir
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {erro && <Alert tipo="erro">{erro}</Alert>}
        <div className="space-y-2">
          {gestores.map((g) => (
            <label key={g.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-50">
              <input
                type="checkbox"
                className="h-4 w-4 accent-navy-700"
                checked={selecionados.includes(g.id)}
                onChange={() => alternar(g.id)}
              />
              <span>
                <span className="block text-sm font-semibold text-navy-900">{g.nome}</span>
                <span className="block text-xs text-slate-500">{g.cargo}</span>
              </span>
            </label>
          ))}
        </div>
        <Campo rotulo="Marcação inicial nas 3 semanas" htmlFor="incluir-modo">
          <select id="incluir-modo" className={classeInput} value={modo} onChange={(e) => setModo(e.target.value)}>
            {MODOS_INICIAIS.map((m) => (
              <option key={m.valor} value={m.valor}>
                {m.rotulo}
              </option>
            ))}
          </select>
        </Campo>
      </div>
    </Modal>
  );
}
