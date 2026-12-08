import { useEffect, useState } from 'react';
import { Alert, Button, Campo, Modal, classeInput } from '../ui';
import { formatarHora } from '../../lib/datas';

const VAZIO = { nome: '', cargo: '', horario_entrada: '', horario_saida: '', ativo: true, ordem: 0 };

export default function GestorFormModal({ aberto, gestor, proximaOrdem = 0, onFechar, onSalvar }) {
  const [form, setForm] = useState(VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!aberto) return;
    setErro('');
    setForm(
      gestor
        ? {
            nome: gestor.nome,
            cargo: gestor.cargo,
            horario_entrada: formatarHora(gestor.horario_entrada),
            horario_saida: formatarHora(gestor.horario_saida),
            ativo: gestor.ativo,
            ordem: gestor.ordem ?? 0,
          }
        : { ...VAZIO, ordem: proximaOrdem },
    );
  }, [aberto, gestor, proximaOrdem]);

  const alterar = (campo) => (e) =>
    setForm((f) => ({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    if (!form.nome.trim() || !form.cargo.trim()) return setErro('Preencha o nome e a função/cargo.');
    setSalvando(true);
    try {
      await onSalvar(form);
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      aberto={aberto}
      titulo={gestor ? 'Editar gestor' : 'Novo gestor'}
      onFechar={salvando ? undefined : onFechar}
      rodape={
        <>
          <Button variante="secondary" onClick={onFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button type="submit" form="form-gestor" carregando={salvando}>
            Salvar
          </Button>
        </>
      }
    >
      <form id="form-gestor" onSubmit={enviar} className="space-y-4">
        {erro && <Alert tipo="erro">{erro}</Alert>}
        <Campo rotulo="Nome do gestor" htmlFor="gestor-nome">
          <input id="gestor-nome" className={classeInput} value={form.nome} onChange={alterar('nome')} maxLength={100} required autoFocus />
        </Campo>
        <Campo rotulo="Função / cargo" htmlFor="gestor-cargo">
          <input id="gestor-cargo" className={classeInput} value={form.cargo} onChange={alterar('cargo')} maxLength={100} required />
        </Campo>
        <div className="grid grid-cols-2 gap-4">
          <Campo rotulo="Horário de entrada" htmlFor="gestor-entrada">
            <input id="gestor-entrada" type="time" className={classeInput} value={form.horario_entrada} onChange={alterar('horario_entrada')} />
          </Campo>
          <Campo rotulo="Horário de saída" htmlFor="gestor-saida">
            <input id="gestor-saida" type="time" className={classeInput} value={form.horario_saida} onChange={alterar('horario_saida')} />
          </Campo>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Campo rotulo="Ordem na escala" htmlFor="gestor-ordem" ajuda="Menor número aparece primeiro.">
            <input id="gestor-ordem" type="number" min="0" className={classeInput} value={form.ordem} onChange={alterar('ordem')} />
          </Campo>
          <Campo rotulo="Situação" htmlFor="gestor-ativo">
            <label className="flex h-[38px] cursor-pointer items-center gap-2 text-sm">
              <input id="gestor-ativo" type="checkbox" className="h-4 w-4 accent-navy-700" checked={form.ativo} onChange={alterar('ativo')} />
              {form.ativo ? 'Ativo' : 'Inativo'}
            </label>
          </Campo>
        </div>
      </form>
    </Modal>
  );
}
