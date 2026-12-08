import { STATUS_ESCALA } from '../../lib/escala';

export default function StatusBadge({ status }) {
  const info = STATUS_ESCALA[status] || STATUS_ESCALA.rascunho;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${info.classe}`}>
      {info.rotulo}
    </span>
  );
}
