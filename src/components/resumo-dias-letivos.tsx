import { Fragment } from 'react';
import type { GrupoDoResumo } from '@/lib/calendario/editor';
import { MESES } from '@/lib/calendario/regras';

const cel = 'border border-slate-400 px-2 py-1';

/** "Resumo dos dias letivos": por semestre e mês, quantas segundas a sextas são letivas e a que grade seguem os sábados/domingos letivos. */
export function ResumoDiasLetivos({ grupos, colunas = 2 }: { grupos: GrupoDoResumo[]; colunas?: 1 | 2 }) {
  return (
    <div className={`grid gap-4 ${colunas === 2 ? 'xl:grid-cols-2' : ''}`}>
      {grupos.map((g) => (
        <div key={g.rotulo} className="overflow-x-auto" tabIndex={0} role="region" aria-label={`Resumo dos dias letivos — ${g.rotulo}`}>
          <table className="w-full border-collapse text-center text-sm">
            <caption className="border border-slate-400 bg-slate-100 px-2 py-1 font-bold text-slate-900">Resumo dos dias letivos — {g.rotulo}</caption>
            <thead>
              <tr className="bg-slate-50">
                <th scope="col" className={cel} colSpan={2}>Mês</th>
                {['Seg', 'Ter', 'Qua', 'Qui', 'Sex'].map((d) => <th key={d} scope="col" className={cel}>{d}</th>)}
                <th scope="col" className={cel}>Soma</th>
                <th scope="col" className={cel}>Total</th>
              </tr>
            </thead>
            <tbody>
              {g.linhas.map((l) => {
                const somaU = l.uteis.reduce((a, b) => a + b, 0);
                const somaS = l.fimDeSemana.reduce((a, b) => a + b, 0);
                return (
                  <Fragment key={l.mes}>
                    <tr>
                      <th scope="row" rowSpan={2} className={`${cel} font-semibold capitalize`}>{MESES[l.mes - 1]!.slice(0, 3)}</th>
                      <th scope="row" className={`${cel} font-normal`}>Úteis</th>
                      {l.uteis.map((n, k) => <td key={k} className={cel}>{n}</td>)}
                      <td className={cel}>{somaU}</td>
                      <td rowSpan={2} className={`${cel} font-semibold`}>{somaU + somaS}</td>
                    </tr>
                    <tr>
                      <th scope="row" className={`${cel} font-normal`}>Sáb./dom.</th>
                      {l.fimDeSemana.map((n, k) => <td key={k} className={`${cel} ${n ? '' : 'bg-slate-100 text-slate-400'}`}>{n || ''}</td>)}
                      <td className={cel}>{somaS}</td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 font-semibold">
                <th scope="row" colSpan={2} className={cel}>Subtotal — {g.rotulo}</th>
                {g.subtotal.map((n, k) => <td key={k} className={cel}>{n}</td>)}
                <td colSpan={2} className={cel}>{g.total}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      ))}
    </div>
  );
}
