import { DIAS_SEMANA, formatarData, formatarDataCurta, formatarDataHora, formatarHora } from '../../lib/datas';
import { chaveMarcacao, resumoSemana } from '../../lib/escala';

/** Versão para impressão / PDF (A4 paisagem). Só aparece ao imprimir. */
export default function ImpressaoEscala({ escala, gestores }) {
  const ids = gestores.map((g) => g.id);

  return (
    <div className="print-only imp-documento">
      <header className="imp-cabecalho">
        <h1 className="imp-titulo">ESCALA GERENCIAL 5x2</h1>
        <p className="imp-sub">
          <strong>{escala.nome}</strong> — Período: {formatarData(escala.data_inicio)} a {formatarData(escala.data_fim)}
        </p>
      </header>

      {escala.semanas.map((semana) => {
        const r = resumoSemana(semana, ids);
        return (
          <section key={semana.id} className="imp-semana">
            <h2>
              SEMANA {semana.numero_semana}
              <span> — {formatarData(semana.data_inicio)} a {formatarData(semana.data_fim)}</span>
            </h2>
            <table className="imp-tabela">
              <colgroup>
                <col style={{ width: '23%' }} />
                {r.datas.map((d) => (
                  <col key={d} style={{ width: '11%' }} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  <th className="imp-esq">Gestor</th>
                  {r.datas.map((d, i) => (
                    <th key={d}>
                      {DIAS_SEMANA[i].longo}
                      <small>{formatarDataCurta(d)}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {gestores.map((g) => (
                  <tr key={g.id}>
                    <td className="imp-gestor">
                      {g.nome}
                      <small>
                        {g.cargo}
                        {g.horario_entrada && g.horario_saida
                          ? ` · ${formatarHora(g.horario_entrada)}–${formatarHora(g.horario_saida)}`
                          : ''}
                      </small>
                    </td>
                    {r.datas.map((d) => {
                      const tipo = r.mapa[chaveMarcacao(g.id, d)]?.tipo;
                      return (
                        <td key={d} className={tipo === 'T' ? 'imp-t' : tipo === 'F' ? 'imp-f' : ''}>
                          {tipo || '–'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className="imp-cob">
                  <td className="imp-gestor">Cobertura diária</td>
                  {r.cobertura.map((c, i) => (
                    <td key={r.datas[i]} className={c <= 1 ? 'imp-alerta' : ''}>
                      {c}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </section>
        );
      })}

      <footer className="imp-rodape">
        <div>
          <strong>Legenda:</strong>
          <span className="imp-leg">
            <b className="imp-t">T</b> = Trabalho
          </span>
          <span className="imp-leg">
            <b className="imp-f">F</b> = Folga
          </span>
          <span className="imp-leg">
            <b className="imp-alerta">&nbsp;</b> Apenas 1 gestor
          </span>
        </div>
        <div>Emitido em {formatarDataHora(new Date())}</div>
      </footer>
    </div>
  );
}
