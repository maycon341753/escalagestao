import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import TabelaSemana from '../components/escala/TabelaSemana';
import CoberturaBarras from '../components/escala/CoberturaBarras';
import Legenda from '../components/escala/Legenda';
import StatusBadge from '../components/escala/StatusBadge';
import NovaEscalaModal from '../components/escala/NovaEscalaModal';
import {
  Alert,
  Button,
  Card,
  CardCabecalho,
  Carregando,
  IconeAlerta,
  IconeCalendario,
  IconeCheck,
  IconeMais,
  IconeUsuarios,
  classeInput,
} from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { listarGestores } from '../services/gestoresService';
import { listarEscalas, obterEscala } from '../services/escalasService';
import { formatarData, hojeISO } from '../lib/datas';
import { escalaVigente, gestoresDaEscala, resumoSemana, semanaAtual } from '../lib/escala';
import { mensagemErro } from '../lib/erros';

export default function Dashboard() {
  const toast = useToast();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [gestores, setGestores] = useState([]);
  const [escalas, setEscalas] = useState([]);
  const [escalaId, setEscalaId] = useState('');
  const [escala, setEscala] = useState(null);
  const [numeroSemana, setNumeroSemana] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [carregandoEscala, setCarregandoEscala] = useState(false);
  const [novaAberta, setNovaAberta] = useState(false);

  useEffect(() => {
    let ativo = true;
    Promise.all([listarGestores(), listarEscalas()])
      .then(([g, e]) => {
        if (!ativo) return;
        setGestores(g);
        setEscalas(e);
        setEscalaId(escalaVigente(e, hojeISO())?.id || '');
      })
      .catch((err) => toast.erro(mensagemErro(err)))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [toast]);

  useEffect(() => {
    if (!escalaId) {
      setEscala(null);
      return undefined;
    }
    let ativo = true;
    setCarregandoEscala(true);
    obterEscala(escalaId)
      .then((e) => {
        if (!ativo) return;
        setEscala(e);
        if (e) setNumeroSemana(semanaAtual(e, hojeISO()));
      })
      .catch((err) => toast.erro(mensagemErro(err)))
      .finally(() => ativo && setCarregandoEscala(false));
    return () => {
      ativo = false;
    };
  }, [escalaId, toast]);

  const gestoresEscala = useMemo(() => gestoresDaEscala(escala, gestores), [escala, gestores]);
  const ids = useMemo(() => gestoresEscala.map((g) => g.id), [gestoresEscala]);
  const semana = escala?.semanas.find((s) => s.numero_semana === numeroSemana);
  const resumo = useMemo(() => (semana ? resumoSemana(semana, ids) : null), [semana, ids]);
  const resumoGeral = useMemo(() => (escala ? escala.semanas.map((s) => resumoSemana(s, ids)) : []), [escala, ids]);

  const ativos = gestores.filter((g) => g.ativo).length;
  const inconsistenciasGerais = resumoGeral.reduce((s, r) => s + r.inconsistencias.length, 0);
  const diasUmGeral = resumoGeral.reduce((s, r) => s + r.diasComUmGestor, 0);

  if (carregando) return <Carregando />;

  return (
    <>
      <PageHeader
        titulo="Dashboard"
        subtitulo="Visão geral da escala e da cobertura de gestores."
        acoes={
          isAdmin && (
            <Button onClick={() => setNovaAberta(true)}>
              <IconeMais className="h-4 w-4" /> Nova Escala
            </Button>
          )
        }
      />

      {escalas.length === 0 ? (
        <Card className="p-10 text-center">
          <IconeCalendario className="mx-auto h-10 w-10 text-navy-300" />
          <h2 className="mt-3 text-lg font-bold text-navy-900">Nenhuma escala cadastrada</h2>
          <p className="mt-1 text-sm text-slate-500">
            {gestores.length
              ? 'Crie a primeira escala de 3 semanas para começar.'
              : 'Cadastre os gestores e depois crie a primeira escala.'}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            {!gestores.length && (
              <Button variante="secondary" onClick={() => navigate('/gestores')}>
                Cadastrar gestores
              </Button>
            )}
            {isAdmin && <Button onClick={() => setNovaAberta(true)}>Nova Escala</Button>}
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
              <label htmlFor="dash-escala" className="text-sm font-semibold text-slate-700">
                Escala
              </label>
              <select
                id="dash-escala"
                className={`${classeInput} sm:max-w-md`}
                value={escalaId}
                onChange={(e) => setEscalaId(e.target.value)}
              >
                {escalas.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nome} ({formatarData(e.data_inicio)} a {formatarData(e.data_fim)})
                  </option>
                ))}
              </select>
              {escala && <StatusBadge status={escala.status} />}
            </div>
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Semana">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="tab"
                  aria-selected={numeroSemana === n}
                  onClick={() => setNumeroSemana(n)}
                  className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition ${
                    numeroSemana === n ? 'bg-navy-700 text-white shadow' : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  Semana {n}
                </button>
              ))}
            </div>
          </Card>

          {carregandoEscala || !resumo ? (
            <Carregando texto="Carregando escala..." />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                <StatCard titulo="Gestores cadastrados" valor={gestores.length} detalhe={`${ativos} ativo(s)`} Icone={IconeUsuarios} />
                <StatCard
                  titulo="Semana selecionada"
                  valor={`Semana ${numeroSemana}`}
                  detalhe={`${formatarData(semana.data_inicio)} a ${formatarData(semana.data_fim)}`}
                  Icone={IconeCalendario}
                />
                <StatCard titulo="Dias trabalhados" valor={resumo.totalTrabalho} detalhe="marcações T na semana" Icone={IconeCheck} cor="verde" />
                <StatCard titulo="Folgas programadas" valor={resumo.totalFolga} detalhe="marcações F na semana" Icone={IconeCalendario} cor="laranja" />
                <StatCard
                  titulo="Dias com 1 gestor"
                  valor={resumo.diasComUmGestor}
                  detalhe={`${diasUmGeral} nas 3 semanas`}
                  Icone={IconeAlerta}
                  cor={resumo.diasComUmGestor ? 'ambar' : 'cinza'}
                  destaque={resumo.diasComUmGestor > 0}
                />
                <StatCard
                  titulo="Inconsistências 5x2"
                  valor={resumo.inconsistencias.length}
                  detalhe={`${inconsistenciasGerais} nas 3 semanas`}
                  Icone={IconeAlerta}
                  cor={resumo.inconsistencias.length ? 'vermelho' : 'cinza'}
                />
              </div>

              {resumo.diasSemGestor > 0 && (
                <Alert tipo="erro" titulo="Dia sem cobertura">
                  Existe(m) {resumo.diasSemGestor} dia(s) nesta semana sem nenhum gestor trabalhando.
                </Alert>
              )}

              <Card>
                <CardCabecalho
                  titulo="Cobertura de gestores por dia"
                  subtitulo={`Semana ${numeroSemana} — calculado automaticamente a partir das marcações T e F`}
                />
                <div className="p-5">
                  <CoberturaBarras datas={resumo.datas} cobertura={resumo.cobertura} totalGestores={ids.length} />
                </div>
              </Card>

              <Card className="overflow-hidden">
                <CardCabecalho
                  titulo={`${escala.nome} — Semana ${numeroSemana}`}
                  subtitulo="Visualização rápida. Para alterar T/F, abra a escala."
                  acoes={
                    <Link to={`/escalas/${escala.id}`}>
                      <Button variante="secondary" tamanho="sm">
                        Abrir escala
                      </Button>
                    </Link>
                  }
                />
                <TabelaSemana semana={semana} gestores={gestoresEscala} />
                <div className="border-t border-slate-100 px-5 py-3">
                  <Legenda />
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      <NovaEscalaModal
        aberto={novaAberta}
        onFechar={() => setNovaAberta(false)}
        onCriada={(nova) => navigate(`/escalas/${nova.id}`)}
      />
    </>
  );
}
