import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/escala/StatusBadge';
import NovaEscalaModal from '../components/escala/NovaEscalaModal';
import CopiarEscalaModal from '../components/escala/CopiarEscalaModal';
import {
  Button,
  Card,
  Carregando,
  ConfirmDialog,
  IconeCalendario,
  IconeCopiar,
  IconeLixeira,
  IconeMais,
  classeInput,
} from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { excluirEscala, listarEscalas } from '../services/escalasService';
import { formatarData, formatarDataHora, hojeISO } from '../lib/datas';
import { STATUS_ESCALA } from '../lib/escala';
import { mensagemErro } from '../lib/erros';

export default function Escalas() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [escalas, setEscalas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const [novaAberta, setNovaAberta] = useState(false);
  const [duplicando, setDuplicando] = useState(null);
  const [excluindo, setExcluindo] = useState(null);
  const [processando, setProcessando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setEscalas(await listarEscalas());
    } catch (err) {
      toast.erro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }, [toast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return escalas.filter(
      (e) => (!filtroStatus || e.status === filtroStatus) && (!termo || e.nome.toLowerCase().includes(termo)),
    );
  }, [escalas, busca, filtroStatus]);

  async function confirmarExclusao() {
    setProcessando(true);
    try {
      await excluirEscala(excluindo.id);
      toast.sucesso('Escala excluída.');
      setExcluindo(null);
      await carregar();
    } catch (err) {
      toast.erro(mensagemErro(err));
    } finally {
      setProcessando(false);
    }
  }

  const hoje = hojeISO();

  return (
    <>
      <PageHeader
        titulo="Escalas"
        subtitulo="Histórico de todas as escalas criadas."
        acoes={
          isAdmin && (
            <Button onClick={() => setNovaAberta(true)}>
              <IconeMais className="h-4 w-4" /> Nova Escala
            </Button>
          )
        }
      />

      <Card className="mb-4 flex flex-col gap-3 p-4 sm:flex-row">
        <input
          type="search"
          placeholder="Buscar pelo nome..."
          className={classeInput}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          aria-label="Buscar escala"
        />
        <select
          className={`${classeInput} sm:max-w-[200px]`}
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value)}
          aria-label="Filtrar por situação"
        >
          <option value="">Todas as situações</option>
          {Object.entries(STATUS_ESCALA).map(([valor, info]) => (
            <option key={valor} value={valor}>
              {info.rotulo}
            </option>
          ))}
        </select>
      </Card>

      {carregando ? (
        <Carregando />
      ) : filtradas.length === 0 ? (
        <Card className="p-10 text-center">
          <IconeCalendario className="mx-auto h-10 w-10 text-navy-300" />
          <p className="mt-3 text-sm text-slate-500">
            {escalas.length ? 'Nenhuma escala encontrada com esses filtros.' : 'Nenhuma escala criada ainda.'}
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-navy-800 text-left text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Escala</th>
                  <th className="px-4 py-3 font-semibold">Período</th>
                  <th className="px-4 py-3 font-semibold">Situação</th>
                  <th className="px-4 py-3 font-semibold">Criada em</th>
                  <th className="px-4 py-3 font-semibold">Última atualização</th>
                  <th className="px-4 py-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtradas.map((e) => {
                  const vigente = e.data_inicio <= hoje && e.data_fim >= hoje;
                  return (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <Link to={`/escalas/${e.id}`} className="font-semibold text-navy-800 hover:underline">
                          {e.nome}
                        </Link>
                        {vigente && (
                          <span className="ml-2 rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-bold text-navy-700">
                            Vigente
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        {formatarData(e.data_inicio)} a {formatarData(e.data_fim)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={e.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatarDataHora(e.created_at)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatarDataHora(e.updated_at)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button variante="secondary" tamanho="sm" onClick={() => navigate(`/escalas/${e.id}`)}>
                            {isAdmin ? 'Editar' : 'Abrir'}
                          </Button>
                          {isAdmin && (
                            <>
                              <Button variante="ghost" tamanho="sm" onClick={() => setDuplicando(e)} title="Duplicar escala">
                                <IconeCopiar className="h-4 w-4" />
                                <span className="sr-only">Duplicar</span>
                              </Button>
                              <Button
                                variante="ghost"
                                tamanho="sm"
                                className="text-red-600 hover:bg-red-50"
                                onClick={() => setExcluindo(e)}
                                title="Excluir escala"
                              >
                                <IconeLixeira className="h-4 w-4" />
                                <span className="sr-only">Excluir</span>
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <NovaEscalaModal
        aberto={novaAberta}
        onFechar={() => setNovaAberta(false)}
        onCriada={(nova) => navigate(`/escalas/${nova.id}`)}
      />
      <CopiarEscalaModal
        aberto={Boolean(duplicando)}
        escala={duplicando}
        modo="duplicar"
        onFechar={() => setDuplicando(null)}
        onConcluido={(nova) => navigate(`/escalas/${nova.id}`)}
      />
      <ConfirmDialog
        aberto={Boolean(excluindo)}
        titulo="Excluir escala"
        mensagem={
          <>
            Excluir a escala <strong>{excluindo?.nome}</strong> e todas as suas marcações? Esta ação não pode ser desfeita.
          </>
        }
        textoConfirmar="Excluir"
        carregando={processando}
        onConfirmar={confirmarExclusao}
        onCancelar={() => setExcluindo(null)}
      />
    </>
  );
}
