import { dataDoBanco, formatarData, hojeEmFortaleza } from '@/lib/ausencias/regras';
import { formatarHoras, NOME_GRUPO_ROMANO, NOME_STATUS_PPI } from '@/lib/ppi/regras';
import type { Prisma } from '@prisma/client';

export type SolicitacaoComAtividades = Prisma.PpiSolicitacaoGetPayload<{ include: { atividades: { include: { regra: true } } } }>;

/** Consulta padrão das fichas: só as atividades aprovadas, por grupo e data. */
export const INCLUIR_ATIVIDADES_DA_FICHA = {
  atividades: { where: { aprovada: true }, include: { regra: true }, orderBy: [{ regra: { grupo: 'asc' } }, { dataRealizacao: 'asc' }] },
} satisfies Prisma.PpiSolicitacaoInclude;

/** Ficha "SOLICITAÇÃO DE PRÁTICA PROFISSIONAL INTEGRADA (PPI)" de um estudante, para imprimir e assinar (RF07). */
export function FichaPpi({ s }: { s: SolicitacaoComAtividades }) {
  return (
    <section aria-label={`Ficha de PPI de ${s.nomeEstudante}`} className="mx-auto max-w-3xl bg-white p-6 text-slate-900 print:p-0">
      <header className="text-center">
        <p className="text-sm font-semibold">INSTITUTO FEDERAL DO CEARÁ — CAMPUS BOA VIAGEM</p>
        <p className="text-sm">Curso Técnico Integrado em Redes de Computadores</p>
        <h1 className="mt-3 text-lg font-bold">SOLICITAÇÃO DE PRÁTICA PROFISSIONAL INTEGRADA (PPI)</h1>
      </header>
      <dl className="mt-6 grid grid-cols-2 gap-2 text-sm">
        <div className="col-span-2">
          <dt className="inline font-semibold">Estudante: </dt>
          <dd className="inline">{s.nomeEstudante}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Matrícula: </dt>
          <dd className="inline">{s.matricula}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Turma: </dt>
          <dd className="inline">{s.turmaAtual}</dd>
        </div>
        <div className="col-span-2">
          <dt className="inline font-semibold">Situação: </dt>
          <dd className="inline">{NOME_STATUS_PPI[s.status]}</dd>
        </div>
      </dl>
      <table className="mt-6 w-full border-collapse text-left text-xs">
        <caption className="sr-only">Atividades validadas</caption>
        <thead>
          <tr>
            <th scope="col" className="border border-slate-400 px-2 py-1">Grupo</th>
            <th scope="col" className="border border-slate-400 px-2 py-1">Atividade / comprovante</th>
            <th scope="col" className="border border-slate-400 px-2 py-1">Certificado</th>
            <th scope="col" className="border border-slate-400 px-2 py-1">Data</th>
            <th scope="col" className="border border-slate-400 px-2 py-1 text-right">Horas</th>
          </tr>
        </thead>
        <tbody>
          {s.atividades.length === 0 && (
            <tr>
              <td colSpan={5} className="border border-slate-400 px-2 py-1 text-slate-700">Nenhuma atividade validada até o momento.</td>
            </tr>
          )}
          {s.atividades.map((a) => (
            <tr key={a.id}>
              <td className="border border-slate-400 px-2 py-1">{NOME_GRUPO_ROMANO[a.regra.grupo]}</td>
              <td className="border border-slate-400 px-2 py-1">
                {a.regra.descricao}
                <span className="block text-slate-700">{a.descricaoComprovante}{a.declaracaoId ? " (atividade coletiva da turma)" : ""}</span>
              </td>
              <td className="border border-slate-400 px-2 py-1">{a.codigoCertificado}</td>
              <td className="border border-slate-400 px-2 py-1">{formatarData(dataDoBanco(a.dataRealizacao))}</td>
              <td className="border border-slate-400 px-2 py-1 text-right tabular-nums">{formatarHoras(a.horasCalculadas)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={4} className="border border-slate-400 px-2 py-1 text-right">
              Total validado (meta {s.metaHoras}h)
            </th>
            <td className="border border-slate-400 px-2 py-1 text-right font-bold tabular-nums">{formatarHoras(s.totalValidado)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="mt-6 text-sm">Boa Viagem (CE), {formatarData(hojeEmFortaleza())}.</p>
      <div className="mt-12 grid grid-cols-3 gap-6 text-center text-xs">
        {['Estudante', 'Coordenação do Curso', 'Direção de Ensino'].map((papel) => (
          <div key={papel}>
            <div className="border-t border-slate-700 pt-1">{papel}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
