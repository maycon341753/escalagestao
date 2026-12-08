import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import TabelaSemana from '../components/escala/TabelaSemana';
import Legenda from '../components/escala/Legenda';
import StatusBadge from '../components/escala/StatusBadge';
import ImpressaoEscala from '../components/escala/ImpressaoEscala';
import CopiarEscalaModal from '../components/escala/CopiarEscalaModal';
import IncluirGestoresModal from '../components/escala/IncluirGestoresModal';
import {
  Alert,
  Button,
  Campo,
  Card,
  Carregando,
  ConfirmDialog,
  IconeAlerta,
  IconeCadeado,
  IconeCheck,
  IconeCopiar,
  IconeEditar,
  IconeImprimir,
  IconeLixeira,
  IconeMais,
  IconeNuvem,
  IconeRepetir,
  IconeVoltar,
  Modal,
  Spinner,
  classeInput,
} from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { listarGestores } from '../services/gestoresService';
import {
  atualizarEscala,
  copiarSemana,
  excluirEscala,
  incluirGestoresNaEscala,
  obterEscala,
  removerGestorDaEscala,
  salvarMarcacao,
} from '../services/escalasService';
import { formatarData, formatarDataHora } from '../lib/datas';
import { STATUS_ESCALA, descreverInconsistencia, gestoresDaEscala, resumoSemana } from '../lib/escala';
import { mensagemErro } from '../lib/erros';

function substituirMarcacao(escala, semanaId, gestorId, data, tipo) {
  return {
    ...escala,
    semanas: escala.semanas.map((s) => {
      if (s.id !== semanaId) return s;
      const outras = s.marcacoes.filter((m) => !(m.gestor_id === gestorId && m.data === data));
      return { ...s, marcacoes: tipo ? [...outras, { semana_id: semanaId, gestor_id: gestorId, data, tipo }] : outras };
    }),
  };
}

export default function EscalaEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { isAdmin } = useAuth();

  const [escala, setEscala] = useState(null);
  const [gestores, setGestores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [desbloqueada, setDesbloqueada] = useState(false);

  const [pendentes, setPendentes] = useState(0);
  const [ultimoSalvo, setUltimoSalvo] = useState(null);
  const [falhaSalvar, setFalhaSalvar] = useState(false);
  const fila = useRef(Promise.resolve());

  const [modal, setModal] = useState(null); // { tipo, ...dados }
  const [processando, setProcessando] = useState(false);
  const [erroModal, setErroModal] = useState('');
  const [nomeEditado, setNomeEditado] = useState('');

  const recarregar = useCallback(async () => {
    const [e, g] = await Promise.all([obterEscala(id), listarGestores()]);
    setEscala(e);
    setGestores(g);
    return e;
  }, [id]);

  useEffect(() => {
    setCarregando(true);
    setErroCarga('');
    setDesbloqueada(false);
    recarregar()
      .catch((err) => setErroCarga(mensagemErro(err)))
      .finally(() => setCarregando(false));
  }, [recarregar]);

  // Avisa antes de sair da página com alterações ainda sendo gravadas.
  useEffect(() => {
    if (!pendentes) return undefined;
    const aviso = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [pendentes]);

  const gestoresEscala = useMemo(() => gestoresDaEscala(escala, gestores), [escala, gestores]);
  const ids = useMemo(() => gestoresEscala.map((g) => g.id), [gestoresEscala]);
  const resumos = useMemo(() => (escala ? escala.semanas.map((s) => resumoSemana(s, ids)) : []), [escala, ids]);
  const faltantes = useMemo(
    () => gestores.filter((g) => g.ativo && !ids.includes(g.id)),
    [gestores, ids],
  );

  const bloqueada = escala && escala.status !== 'rascunho' && !desbloqueada;
  const editavel = Boolean(isAdmin && escala && !bloqueada);

  /** Grava em fila (uma por vez) para que cliques rápidos fiquem na ordem certa. */
  const enfileirar = useCallback((tarefa) => {
    setPendentes((n) => n + 1);
    const execucao = fila.current.then(tarefa);
    fila.current = execucao.catch(() => {});
    return execucao.finally(() => setPendentes((n) => n - 1));
  }, []);

  const alternar = useCallback(
    (semana, gestorId, data, tipoAtual) => {
      const novo = tipoAtual === 'T' ? 'F' : 'T';
      setEscala((e) => substituirMarcacao(e, semana.id, gestorId, data, novo));
      enfileirar(() => salvarMarcacao({ semana_id: semana.id, gestor_id: gestorId, data, tipo: novo }))
        .then(() => {
          setFalhaSalvar(false);
          setUltimoSalvo(new Date());
        })
        .catch((err) => {
          setEscala((e) => substituirMarcacao(e, semana.id, gestorId, data, tipoAtual));
          setFalhaSalvar(true);
          toast.erro(`Não foi possível salvar: ${mensagemErro(err)}`);
        });
    },
    [enfileirar, toast],
  );

  function abrirModal(tipo, dados = {}) {
    setErroModal('');
    setModal({ tipo, ...dados });
  }

  async function executar(acao, mensagemSucesso) {
    setProcessando(true);
    setErroModal('');
    try {
      await acao();
      if (mensagemSucesso) toast.sucesso(mensagemSucesso);
      setModal(null);
    } catch (err) {
      setErroModal(mensagemErro(err));
      toast.erro(mensagemErro(err));
    } finally {
      setProcessando(false);
    }
  }

  async function alterarStatus(status) {
    const anterior = escala.status;
    setEscala((e) => ({ ...e, status }));
    try {
      const atualizada = await atualizarEscala(escala.id, { status });
      setEscala((e) => ({ ...e, ...atualizada }));
      setDesbloqueada(false);
      toast.sucesso(`Escala marcada como "${STATUS_ESCALA[status].rotulo}".`);
    } catch (err) {
      setEscala((e) => ({ ...e, status: anterior }));
      toast.erro(mensagemErro(err));
    }
  }

  function salvarNome(e) {
    e.preventDefault();
    const nome = nomeEditado.trim();
    if (!nome) return setErroModal('Informe um nome.');
    return executar(async () => {
      const atualizada = await atualizarEscala(escala.id, { nome });
      setEscala((esc) => ({ ...esc, ...atualizada }));
    }, 'Nome atualizado.');
  }

  if (carregando) return <Carregando texto="Carregando escala..." />;
  if (erroCarga) return <Alert tipo="erro" titulo="Erro ao carregar a escala">{erroCarga}</Alert>;
  if (!escala) {
    return (
      <Card className="p-10 text-center">
        <p className="text-slate-600">Escala não encontrada. Ela pode ter sido excluída.</p>
        <Link to="/escalas" className="mt-4 inline-block font-semibold text-navy-700 hover:underline">
          Voltar para as escalas
        </Link>
      </Card>
    );
  }

  const inconsistencias = resumos.flatMap((r, i) =>
    r.inconsistencias.map((v) => ({
      semana: escala.semanas[i].numero_semana,
      gestor: gestoresEscala.find((g) => g.id === v.gestorId)?.nome,
      texto: descreverInconsistencia(v),
    })),
  );
  const diasComUm = resumos.reduce((s, r) => s + r.diasComUmGestor, 0);
  const diasSemGestor = resumos.reduce((s, r) => s + r.diasSemGestor, 0);

  return (
    <div className="pb-24 print:pb-0">
      <ImpressaoEscala escala={escala} gestores={gestoresEscala} />

      <div className="no-print space-y-5">
        {/* Cabeçalho */}
        <div>
          <Link to="/escalas" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-navy-700">
            <IconeVoltar className="h-4 w-4" /> Escalas
          </Link>
          <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{escala.nome}</h1>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setNomeEditado(escala.nome);
                      abrirModal('renomear');
                    }}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-700"
                    title="Renomear escala"
                    aria-label="Renomear escala"
                  >
                    <IconeEditar className="h-4 w-4" />
                  </button>
                )}
                <StatusBadge status={escala.status} />
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Período: <strong>{formatarData(escala.data_inicio)}</strong> a <strong>{formatarData(escala.data_fim)}</strong>
                <span className="mx-2 text-slate-300">|</span>
                Criada em {formatarDataHora(escala.created_at)}
                <span className="mx-2 text-slate-300">|</span>
                Atualizada em {formatarDataHora(escala.updated_at)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {isAdmin && (
                <select
                  aria-label="Situação da escala"
                  className={`${classeInput} w-auto font-semibold`}
                  value={escala.status}
                  onChange={(e) => alterarStatus(e.target.value)}
                >
                  {Object.entries(STATUS_ESCALA).map(([valor, info]) => (
                    <option key={valor} value={valor}>
                      {info.rotulo}
                    </option>
                  ))}
                </select>
              )}
              <Button variante="secondary" onClick={() => window.print()}>
                <IconeImprimir className="h-4 w-4" /> Imprimir escala
              </Button>
              {isAdmin && (
                <>
                  <Button variante="secondary" onClick={() => abrirModal('repetir')} title="Cria uma nova escala com o mesmo padrão">
                    <IconeRepetir className="h-4 w-4" /> Repetir rodízio
                  </Button>
                  <Button variante="secondary" onClick={() => abrirModal('duplicar')}>
                    <IconeCopiar className="h-4 w-4" /> Duplicar
                  </Button>
                  <Button variante="ghost" className="text-red-600 hover:bg-red-50" onClick={() => abrirModal('excluir')}>
                    <IconeLixeira className="h-4 w-4" /> Excluir
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Avisos */}
        {isAdmin && bloqueada && (
          <Alert tipo="info" titulo={`Escala ${STATUS_ESCALA[escala.status].rotulo.toLowerCase()} — edição bloqueada`}>
            <p>Para evitar alterações acidentais, as marcações desta escala estão protegidas.</p>
            <button type="button" onClick={() => setDesbloqueada(true)} className="mt-1 inline-flex items-center gap-1 font-bold underline">
              <IconeCadeado className="h-4 w-4" /> Desbloquear para editar
            </button>
          </Alert>
        )}

        {inconsistencias.length > 0 && (
          <Alert tipo="erro" titulo={`${inconsistencias.length} inconsistência(s) na regra 5x2`}>
            <ul className="list-disc space-y-0.5 pl-5">
              {inconsistencias.map((i) => (
                <li key={`${i.semana}-${i.gestor}`}>
                  <strong>Semana {i.semana}</strong> · {i.gestor}: {i.texto}
                </li>
              ))}
            </ul>
          </Alert>
        )}
        {diasSemGestor > 0 && (
          <Alert tipo="erro">Há {diasSemGestor} dia(s) sem nenhum gestor trabalhando.</Alert>
        )}
        {diasComUm > 0 && (
          <Alert tipo="aviso">
            Há {diasComUm} dia(s) com apenas 1 gestor trabalhando (destacados em amarelo na linha de cobertura).
          </Alert>
        )}
        {inconsistencias.length === 0 && gestoresEscala.length > 0 && (
          <Alert tipo="sucesso">Todos os gestores estão com 5 dias de trabalho e 2 folgas em cada semana.</Alert>
        )}

        {editavel && faltantes.length > 0 && (
          <div className="flex flex-col gap-2 rounded-xl border border-dashed border-navy-200 bg-white px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="text-slate-600">
              {faltantes.length} gestor(es) ativo(s) fora desta escala: {faltantes.map((g) => g.nome).join(', ')}.
            </span>
            <Button tamanho="sm" variante="secondary" onClick={() => abrirModal('incluir')}>
              <IconeMais className="h-4 w-4" /> Incluir na escala
            </Button>
          </div>
        )}

        {/* Navegação rápida */}
        <nav className="flex gap-2 overflow-x-auto" aria-label="Semanas">
          {escala.semanas.map((s, i) => (
            <a
              key={s.id}
              href={`#semana-${s.numero_semana}`}
              className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-navy-800 shadow-sm hover:border-navy-300"
            >
              Semana {s.numero_semana}
              {resumos[i]?.inconsistencias.length ? (
                <IconeAlerta className="h-4 w-4 text-red-600" />
              ) : (
                <IconeCheck className="h-4 w-4 text-emerald-600" />
              )}
            </a>
          ))}
        </nav>

        {/* As três semanas */}
        {escala.semanas.map((semana, i) => (
          <Card key={semana.id} id={`semana-${semana.numero_semana}`} className="scroll-mt-4 overflow-hidden">
            <div className="flex flex-col gap-2 border-b border-slate-200 bg-navy-50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-navy-900">Semana {semana.numero_semana}</h2>
                <p className="text-sm text-slate-600">
                  {formatarData(semana.data_inicio)} a {formatarData(semana.data_fim)}
                </p>
              </div>
              {editavel && i > 0 && (
                <Button variante="secondary" tamanho="sm" onClick={() => abrirModal('copiarSemana', { indice: i })}>
                  <IconeCopiar className="h-4 w-4" /> Copiar semana anterior
                </Button>
              )}
            </div>
            <TabelaSemana
              semana={semana}
              gestores={gestoresEscala}
              editavel={editavel}
              onAlternar={alternar}
              onRemoverGestor={(gestor) => abrirModal('remover', { gestor })}
            />
          </Card>
        ))}
      </div>

      {/* Barra fixa: legenda sempre visível + estado do salvamento */}
      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Legenda />
          <div className="flex items-center gap-2 text-sm font-medium">
            {pendentes > 0 ? (
              <span className="flex items-center gap-2 text-navy-700">
                <Spinner className="h-4 w-4" /> Salvando...
              </span>
            ) : falhaSalvar ? (
              <span className="flex items-center gap-2 text-red-600">
                <IconeAlerta className="h-4 w-4" /> Falha ao salvar a última alteração
              </span>
            ) : ultimoSalvo ? (
              <span className="flex items-center gap-2 text-emerald-700">
                <IconeNuvem className="h-4 w-4" /> Salvo automaticamente às{' '}
                {ultimoSalvo.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </span>
            ) : editavel ? (
              <span className="text-slate-500">Clique em um dia para alternar entre T e F. Tudo é salvo automaticamente.</span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Modais */}
      <Modal
        aberto={modal?.tipo === 'renomear'}
        titulo="Renomear escala"
        onFechar={() => setModal(null)}
        rodape={
          <>
            <Button variante="secondary" onClick={() => setModal(null)} disabled={processando}>
              Cancelar
            </Button>
            <Button type="submit" form="form-renomear" carregando={processando}>
              Salvar
            </Button>
          </>
        }
      >
        <form id="form-renomear" onSubmit={salvarNome} className="space-y-3">
          {erroModal && <Alert tipo="erro">{erroModal}</Alert>}
          <Campo rotulo="Nome / identificação" htmlFor="renomear-nome">
            <input
              id="renomear-nome"
              className={classeInput}
              value={nomeEditado}
              onChange={(e) => setNomeEditado(e.target.value)}
              maxLength={120}
              autoFocus
            />
          </Campo>
        </form>
      </Modal>

      <ConfirmDialog
        aberto={modal?.tipo === 'copiarSemana'}
        titulo="Copiar semana anterior"
        variante="primary"
        textoConfirmar="Copiar"
        carregando={processando}
        mensagem={
          modal?.tipo === 'copiarSemana' && (
            <>
              As marcações da <strong>Semana {modal.indice}</strong> serão copiadas para a{' '}
              <strong>Semana {modal.indice + 1}</strong>, substituindo o que estiver nela (mesmo dia da semana).
            </>
          )
        }
        onCancelar={() => setModal(null)}
        onConfirmar={() =>
          executar(async () => {
            await enfileirar(() => copiarSemana(escala.semanas[modal.indice - 1], escala.semanas[modal.indice]));
            await recarregar();
            setUltimoSalvo(new Date());
          }, `Semana ${modal.indice} copiada para a Semana ${modal.indice + 1}.`)
        }
      />

      <ConfirmDialog
        aberto={modal?.tipo === 'remover'}
        titulo="Remover gestor da escala"
        textoConfirmar="Remover"
        carregando={processando}
        mensagem={
          modal?.tipo === 'remover' && (
            <>
              Remover <strong>{modal.gestor.nome}</strong> desta escala? As marcações dele nas 3 semanas serão apagadas. O
              cadastro do gestor não é alterado.
            </>
          )
        }
        onCancelar={() => setModal(null)}
        onConfirmar={() =>
          executar(async () => {
            await enfileirar(() => removerGestorDaEscala(escala, modal.gestor.id));
            await recarregar();
          }, 'Gestor removido da escala.')
        }
      />

      <ConfirmDialog
        aberto={modal?.tipo === 'excluir'}
        titulo="Excluir escala"
        textoConfirmar="Excluir"
        carregando={processando}
        mensagem={
          <>
            Excluir a escala <strong>{escala.nome}</strong> e todas as suas marcações? Esta ação não pode ser desfeita.
          </>
        }
        onCancelar={() => setModal(null)}
        onConfirmar={() =>
          executar(async () => {
            await excluirEscala(escala.id);
            navigate('/escalas', { replace: true });
          }, 'Escala excluída.')
        }
      />

      <IncluirGestoresModal
        aberto={modal?.tipo === 'incluir'}
        gestores={faltantes}
        salvando={processando}
        erro={erroModal}
        onFechar={() => setModal(null)}
        onConfirmar={(gestorIds, modo) =>
          executar(async () => {
            await enfileirar(() => incluirGestoresNaEscala(escala, gestorIds, modo, gestoresEscala.length));
            await recarregar();
          }, 'Gestor(es) incluído(s) na escala.')
        }
      />

      <CopiarEscalaModal
        aberto={modal?.tipo === 'duplicar' || modal?.tipo === 'repetir'}
        escala={escala}
        modo={modal?.tipo === 'repetir' ? 'repetir' : 'duplicar'}
        onFechar={() => setModal(null)}
        onConcluido={(nova) => {
          setModal(null);
          navigate(`/escalas/${nova.id}`);
        }}
      />
    </div>
  );
}
