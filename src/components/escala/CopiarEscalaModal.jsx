import { useEffect, useState } from 'react';
import { Alert, Button, Campo, Modal, classeInput } from '../ui';
import { useToast } from '../../contexts/ToastContext';
import { calcularPeriodo, duplicarEscala } from '../../services/escalasService';
import { formatarData, somarDias } from '../../lib/datas';
import { mensagemErro } from '../../lib/erros';

/**
 * modo "duplicar": cópia da escala (mesmo período por padrão).
 * modo "repetir": aplica o mesmo rodízio de 3 semanas no período seguinte.
 * Em ambos os casos é criada uma NOVA escala; a original não é alterada.
 */
export default function CopiarEscalaModal({ aberto, escala, modo = 'duplicar', onFechar, onConcluido }) {
  const toast = useToast();
  const [form, setForm] = useState({ nome: '', data_inicio: '' });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const repetir = modo === 'repetir';

  useEffect(() => {
    if (!aberto || !escala) return;
    setErro('');
    if (repetir) {
      const inicio = somarDias(escala.data_fim, 1);
      const { fim } = calcularPeriodo(inicio);
      setForm({ nome: `Escala ${formatarData(inicio)} a ${formatarData(fim)}`, data_inicio: inicio });
    } else {
      setForm({ nome: `${escala.nome} (cópia)`, data_inicio: escala.data_inicio });
    }
  }, [aberto, escala, repetir]);

  const periodo = form.data_inicio ? calcularPeriodo(form.data_inicio) : null;

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    if (!form.nome.trim() || !form.data_inicio) return setErro('Preencha o nome e a data inicial.');
    setSalvando(true);
    try {
      const nova = await duplicarEscala(escala.id, form);
      toast.sucesso(repetir ? 'Rodízio repetido em uma nova escala.' : 'Escala duplicada.');
      onConcluido?.(nova);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      aberto={aberto}
      titulo={repetir ? 'Repetir rodízio' : 'Duplicar escala'}
      onFechar={salvando ? undefined : onFechar}
      rodape={
        <>
          <Button variante="secondary" onClick={onFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button type="submit" form="form-copiar-escala" carregando={salvando}>
            {repetir ? 'Repetir rodízio' : 'Duplicar'}
          </Button>
        </>
      }
    >
      <form id="form-copiar-escala" onSubmit={enviar} className="space-y-4">
        <Alert tipo="info">
          {repetir
            ? 'O padrão das 3 semanas desta escala será aplicado a um novo período, em uma nova escala (como rascunho).'
            : 'Será criada uma nova escala (como rascunho) com as mesmas marcações.'}{' '}
          A escala original não será alterada.
        </Alert>
        {erro && <Alert tipo="erro">{erro}</Alert>}
        <Campo rotulo="Nome da nova escala" htmlFor="copia-nome">
          <input
            id="copia-nome"
            className={classeInput}
            value={form.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })}
            maxLength={120}
            required
          />
        </Campo>
        <Campo
          rotulo="Data inicial"
          htmlFor="copia-inicio"
          ajuda={periodo ? `Período: ${formatarData(periodo.inicio)} a ${formatarData(periodo.fim)} (começa na segunda-feira).` : ''}
        >
          <input
            id="copia-inicio"
            type="date"
            className={classeInput}
            value={form.data_inicio}
            onChange={(e) => setForm({ ...form, data_inicio: e.target.value })}
            required
          />
        </Campo>
      </form>
    </Modal>
  );
}
