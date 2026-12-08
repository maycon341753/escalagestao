import Modal from './Modal';
import Button from './Button';

export default function ConfirmDialog({
  aberto,
  titulo,
  mensagem,
  textoConfirmar = 'Confirmar',
  variante = 'danger',
  carregando = false,
  onConfirmar,
  onCancelar,
}) {
  return (
    <Modal
      aberto={aberto}
      titulo={titulo}
      onFechar={carregando ? undefined : onCancelar}
      rodape={
        <>
          <Button variante="secondary" onClick={onCancelar} disabled={carregando}>
            Cancelar
          </Button>
          <Button variante={variante} onClick={onConfirmar} carregando={carregando}>
            {textoConfirmar}
          </Button>
        </>
      }
    >
      <div className="text-sm leading-relaxed text-slate-700">{mensagem}</div>
    </Modal>
  );
}
