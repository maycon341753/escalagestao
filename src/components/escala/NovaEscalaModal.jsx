import { useEffect, useState } from 'react';
import { Alert, Button, Campo, Carregando, Modal, classeInput } from '../ui';
import { useToast } from '../../contexts/ToastContext';
import { listarGestores } from '../../services/gestoresService';
import { calcularPeriodo, criarEscala } from '../../services/escalasService';
import { formatarData, proximaSegunda } from '../../lib/datas';
import { MODOS_INICIAIS } from '../../lib/escala';
import { mensagemErro } from '../../lib/erros';

export default function NovaEscalaModal({ aberto, onFechar, onCriada }) {
  const toast = useToast();
  const [gestores, setGestores] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [form, setForm] = useState({ nome: '', data_inicio: '', modo: 'rodizio', gestorIds: [] });

  useEffect(() => {
    if (!aberto) return;
    const inicio = proximaSegunda();
    const { fim } = calcularPeriodo(inicio);
    setErro('');
    setForm({ nome: `Escala ${formatarData(inicio)} a ${formatarData(fim)}`, data_inicio: inicio, modo: 'rodizio', gestorIds: [] });
    setCarregando(true);
    listarGestores()
      .then((lista) => {
        const ativos = lista.filter((g) => g.ativo);
        setGestores(ativos);
        setForm((f) => ({ ...f, gestorIds: ativos.map((g) => g.id) }));
      })
      .catch((e) => setErro(mensagemErro(e)))
      .finally(() => setCarregando(false));
  }, [aberto]);

  const periodo = form.data_inicio ? calcularPeriodo(form.data_inicio) : null;

  function alternarGestor(id) {
    setForm((f) => ({
      ...f,
      gestorIds: f.gestorIds.includes(id) ? f.gestorIds.filter((x) => x !== id) : [...f.gestorIds, id],
    }));
  }

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    if (!form.nome.trim()) return setErro('Informe o nome da escala.');
    if (!form.data_inicio) return setErro('Informe a data inicial.');
    if (!form.gestorIds.length) return setErro('Selecione pelo menos um gestor.');
    setSalvando(true);
    try {
      // mantém a ordem do cadastro
      const ordenados = gestores.filter((g) => form.gestorIds.includes(g.id)).map((g) => g.id);
      const escala = await criarEscala({ ...form, gestorIds: ordenados });
      toast.sucesso('Escala criada com sucesso.');
      onCriada?.(escala);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      aberto={aberto}
      titulo="Nova escala"
      onFechar={salvando ? undefined : onFechar}
      largura="max-w-xl"
      rodape={
        <>
          <Button variante="secondary" onClick={onFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button type="submit" form="form-nova-escala" carregando={salvando} disabled={carregando}>
            Criar escala
          </Button>
        </>
      }
    >
      {carregando ? (
        <Carregando texto="Carregando gestores..." />
      ) : (
        <form id="form-nova-escala" onSubmit={enviar} className="space-y-4">
          {erro && <Alert tipo="erro">{erro}</Alert>}
          <Campo rotulo="Nome / identificação" htmlFor="nova-nome">
            <input
              id="nova-nome"
              className={classeInput}
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              maxLength={120}
              required
            />
          </Campo>
          <Campo
            rotulo="Data inicial"
            htmlFor="nova-inicio"
            ajuda={
              periodo
                ? `A escala começa na segunda-feira e tem 3 semanas: ${formatarData(periodo.inicio)} a ${formatarData(periodo.fim)}.`
                : 'A data será ajustada para a segunda-feira daquela semana.'
            }
          >
            <input
              id="nova-inicio"
              type="date"
              className={classeInput}
              value={form.data_inicio}
              onChange={(e) => setForm({ ...form, data_inicio: e.target.value })}
              required
            />
          </Campo>
          <Campo rotulo="Montagem inicial" htmlFor="nova-modo" ajuda="Depois é só clicar nos dias para ajustar T e F.">
            <select
              id="nova-modo"
              className={classeInput}
              value={form.modo}
              onChange={(e) => setForm({ ...form, modo: e.target.value })}
            >
              {MODOS_INICIAIS.map((m) => (
                <option key={m.valor} value={m.valor}>
                  {m.rotulo}
                </option>
              ))}
            </select>
          </Campo>
          <fieldset>
            <legend className="mb-1 text-sm font-semibold text-slate-700">Gestores da escala</legend>
            {gestores.length === 0 ? (
              <Alert tipo="aviso">Nenhum gestor ativo. Cadastre gestores antes de criar a escala.</Alert>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {gestores.map((g) => (
                  <label
                    key={g.id}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-navy-700"
                      checked={form.gestorIds.includes(g.id)}
                      onChange={() => alternarGestor(g.id)}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-navy-900">{g.nome}</span>
                      <span className="block truncate text-xs text-slate-500">{g.cargo}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        </form>
      )}
    </Modal>
  );
}
