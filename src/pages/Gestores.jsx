import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader';
import GestorFormModal from '../components/gestores/GestorFormModal';
import {
  Button,
  Card,
  Carregando,
  ConfirmDialog,
  IconeEditar,
  IconeLixeira,
  IconeMais,
  IconeUsuarios,
} from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  alterarSituacaoGestor,
  atualizarGestor,
  contarMarcacoesDoGestor,
  criarGestor,
  excluirGestor,
  listarGestores,
} from '../services/gestoresService';
import { formatarHora } from '../lib/datas';
import { mensagemErro } from '../lib/erros';

export default function Gestores() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [gestores, setGestores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [excluindo, setExcluindo] = useState(null);
  const [processando, setProcessando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setGestores(await listarGestores());
    } catch (err) {
      toast.erro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }, [toast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function abrirNovo() {
    setEditando(null);
    setFormAberto(true);
  }

  function abrirEdicao(gestor) {
    setEditando(gestor);
    setFormAberto(true);
  }

  async function salvar(dados) {
    try {
      if (editando) await atualizarGestor(editando.id, dados);
      else await criarGestor(dados);
    } catch (err) {
      throw new Error(mensagemErro(err));
    }
    toast.sucesso(editando ? 'Gestor atualizado.' : 'Gestor cadastrado.');
    setFormAberto(false);
    await carregar();
  }

  async function pedirExclusao(gestor) {
    try {
      const marcacoes = await contarMarcacoesDoGestor(gestor.id);
      setExcluindo({ gestor, marcacoes });
    } catch (err) {
      toast.erro(mensagemErro(err));
    }
  }

  async function confirmarExclusao() {
    setProcessando(true);
    try {
      await excluirGestor(excluindo.gestor.id);
      toast.sucesso('Gestor excluído.');
      setExcluindo(null);
      await carregar();
    } catch (err) {
      toast.erro(mensagemErro(err));
    } finally {
      setProcessando(false);
    }
  }

  async function inativar() {
    setProcessando(true);
    try {
      await alterarSituacaoGestor(excluindo.gestor.id, false);
      toast.sucesso('Gestor marcado como inativo. O histórico foi mantido.');
      setExcluindo(null);
      await carregar();
    } catch (err) {
      toast.erro(mensagemErro(err));
    } finally {
      setProcessando(false);
    }
  }

  async function alternarSituacao(gestor) {
    try {
      await alterarSituacaoGestor(gestor.id, !gestor.ativo);
      setGestores((lista) => lista.map((g) => (g.id === gestor.id ? { ...g, ativo: !g.ativo } : g)));
    } catch (err) {
      toast.erro(mensagemErro(err));
    }
  }

  const proximaOrdem = gestores.reduce((max, g) => Math.max(max, g.ordem ?? 0), 0) + 1;

  return (
    <>
      <PageHeader
        titulo="Gestores"
        subtitulo="Cadastre os gestores, suas funções e horários. Nomes e cargos podem ser alterados a qualquer momento."
        acoes={
          isAdmin && (
            <Button onClick={abrirNovo}>
              <IconeMais className="h-4 w-4" /> Novo gestor
            </Button>
          )
        }
      />

      {carregando ? (
        <Carregando />
      ) : gestores.length === 0 ? (
        <Card className="p-10 text-center">
          <IconeUsuarios className="mx-auto h-10 w-10 text-navy-300" />
          <p className="mt-3 text-sm text-slate-500">Nenhum gestor cadastrado.</p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-navy-800 text-left text-white">
                <tr>
                  <th className="w-14 px-4 py-3 font-semibold">Ordem</th>
                  <th className="px-4 py-3 font-semibold">Nome</th>
                  <th className="px-4 py-3 font-semibold">Função / cargo</th>
                  <th className="px-4 py-3 font-semibold">Horário</th>
                  <th className="px-4 py-3 font-semibold">Situação</th>
                  {isAdmin && <th className="px-4 py-3 text-right font-semibold">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {gestores.map((g) => (
                  <tr key={g.id} className={`hover:bg-slate-50 ${g.ativo ? '' : 'text-slate-400'}`}>
                    <td className="px-4 py-3 text-slate-500">{g.ordem}</td>
                    <td className="px-4 py-3 font-semibold text-navy-900">{g.nome}</td>
                    <td className="px-4 py-3">{g.cargo}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {g.horario_entrada || g.horario_saida
                        ? `${formatarHora(g.horario_entrada) || '--:--'} às ${formatarHora(g.horario_saida) || '--:--'}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() => alternarSituacao(g)}
                        title={isAdmin ? 'Clique para alterar a situação' : undefined}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${
                          g.ativo ? 'bg-emerald-50 text-emerald-700 ring-emerald-300' : 'bg-slate-100 text-slate-600 ring-slate-300'
                        } ${isAdmin ? 'cursor-pointer hover:brightness-95' : 'cursor-default'}`}
                      >
                        {g.ativo ? 'Ativo' : 'Inativo'}
                      </button>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button variante="ghost" tamanho="sm" onClick={() => abrirEdicao(g)} title="Editar">
                            <IconeEditar className="h-4 w-4" />
                            <span className="sr-only">Editar</span>
                          </Button>
                          <Button
                            variante="ghost"
                            tamanho="sm"
                            className="text-red-600 hover:bg-red-50"
                            onClick={() => pedirExclusao(g)}
                            title="Excluir"
                          >
                            <IconeLixeira className="h-4 w-4" />
                            <span className="sr-only">Excluir</span>
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <GestorFormModal
        aberto={formAberto}
        gestor={editando}
        proximaOrdem={proximaOrdem}
        onFechar={() => setFormAberto(false)}
        onSalvar={salvar}
      />

      <ConfirmDialog
        aberto={Boolean(excluindo)}
        titulo="Excluir gestor"
        mensagem={
          excluindo && (
            <>
              <p>
                Excluir o gestor <strong>{excluindo.gestor.nome}</strong>?
              </p>
              {excluindo.marcacoes > 0 && (
                <p className="mt-2 rounded-lg bg-amber-50 p-3 text-amber-900">
                  Ele possui <strong>{excluindo.marcacoes}</strong> marcação(ões) em escalas, que também serão apagadas. Para
                  manter o histórico, prefira marcá-lo como <strong>inativo</strong>.
                  {excluindo.gestor.ativo && (
                    <button type="button" onClick={inativar} className="mt-2 block font-bold text-navy-700 underline">
                      Marcar como inativo em vez de excluir
                    </button>
                  )}
                </p>
              )}
            </>
          )
        }
        textoConfirmar="Excluir"
        carregando={processando}
        onConfirmar={confirmarExclusao}
        onCancelar={() => setExcluindo(null)}
      />
    </>
  );
}
