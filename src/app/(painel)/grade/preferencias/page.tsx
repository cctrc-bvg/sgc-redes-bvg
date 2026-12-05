import type { Metadata } from 'next';
import Link from 'next/link';
import { Alerta } from '@/components/campo';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { dataDoBanco, formatarData, hojeEmFortaleza } from '@/lib/ausencias/regras';
import { DIAS_SEMANA, NOME_DIA } from '@/lib/grade/regras';
import { AVISO_PREFERENCIA, agruparPorSemestre, descreverDias, janelaAbertaPara } from '@/lib/grade/preferencias';
import { FormularioPreferencia } from './formulario';
import { resumoDaCargaDoDocente } from '@/lib/grade/consultas';

export const metadata: Metadata = { title: 'Minha preferência de dias — SGC-Redes' };

export default async function PaginaPreferencia() {
  const { usuario } = await exigirPermissao('preferencia:informar');
  const hoje = hojeEmFortaleza();
  const [janelas, minhas] = await Promise.all([
    prisma.janelaPreferencia.findMany({
      where: { encerradaEm: null },
      orderBy: { fim: 'asc' },
      include: { docentes: { select: { professorId: true } } },
    }),
    prisma.preferenciaAlocacao.findMany({ where: { professorId: usuario.id }, orderBy: [{ anoLetivo: 'desc' }, { semestreLetivo: 'desc' }] }),
  ]);
  const abertas = agruparPorSemestre(
    janelas
      .filter((j) => janelaAbertaPara({ inicio: dataDoBanco(j.inicio), fim: dataDoBanco(j.fim), encerrada: false, todos: j.todos, docentes: j.docentes.map((d) => d.professorId) }, usuario.id, hoje))
      .map((j) => ({ id: j.id, anoLetivo: j.anoLetivo, semestreLetivo: j.semestreLetivo, inicio: dataDoBanco(j.inicio), fim: dataDoBanco(j.fim), extraordinaria: j.extraordinaria, observacao: j.observacao })),
  );
  const cargas = new Map(await Promise.all(abertas.map(async (j) => [`${j.anoLetivo}.${j.semestreLetivo}`, await resumoDaCargaDoDocente(usuario.id, j.anoLetivo, j.semestreLetivo)] as const)));
  const dias = DIAS_SEMANA.map((n) => ({ numero: n, nome: NOME_DIA[n] }));
  const dePeriodo = (ano: number, sem: number) => minhas.find((m) => m.anoLetivo === ano && m.semestreLetivo === sem);

  return (
    <div>
      <nav aria-label="Trilha" className="text-sm">
        <Link href="/grade/minha" className="text-if-verde-700 underline underline-offset-2">Minha grade</Link>
        <span aria-hidden="true" className="text-slate-500"> / </span>
        <span aria-current="page" className="text-slate-700">Minha preferência de dias</span>
      </nav>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Minha preferência de dias no campus</h1>
      <div className="mt-3 max-w-3xl">
        <Alerta tipo="info">{AVISO_PREFERENCIA}</Alerta>
      </div>

      {abertas.length === 0 ? (
        <p className="mt-6 max-w-3xl rounded-lg border border-dashed border-slate-300 p-6 text-slate-700">
          Nenhum período aberto para você agora. A Coordenação abre a indicação de preferências, em geral no fim do semestre, para o semestre seguinte. Quando abrir, ela aparece aqui.
        </p>
      ) : (
        <ul className="mt-6 max-w-3xl space-y-6">
          {abertas.map((j) => {
            const atual = dePeriodo(j.anoLetivo, j.semestreLetivo);
            return (
              <li key={`${j.anoLetivo}.${j.semestreLetivo}`} className="rounded-lg border border-if-verde-700 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">
                  Preferência para {j.anoLetivo}.{j.semestreLetivo}
                  {j.extraordinaria && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-sm font-semibold text-amber-900">extraordinário</span>}
                </h2>
                {(() => {
                  const c = cargas.get(`${j.anoLetivo}.${j.semestreLetivo}`);
                  return c ? <p className="mt-1 text-sm text-slate-800">Como referência, na grade de {c.anoLetivo}.{c.semestreLetivo} você tem {c.aulas} aula(s) por semana em {c.turmas} turma(s), em {c.dias.length} dia(s) ({descreverDias(c.dias)}).</p> : null;
                })()}
                <p className="mb-4 mt-1 text-sm text-slate-700">
                  Aberto de {formatarData(j.inicio)} a {formatarData(j.fim)}.{j.observacao ? ` ${j.observacao}` : ''}
                </p>
                <FormularioPreferencia janelaId={j.janelaId} dias={dias} marcados={atual?.dias ?? []} observacao={atual?.observacao ?? ''} />
              </li>
            );
          })}
        </ul>
      )}

      {minhas.length > 0 && (
        <section aria-labelledby="registradas" className="mt-8 max-w-3xl">
          <h2 id="registradas" className="text-lg font-semibold text-slate-900">Preferências que já informei</h2>
          <ul className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
            {minhas.map((m) => (
              <li key={m.id} className="px-4 py-3 text-sm">
                <span className="font-semibold text-slate-900">{m.anoLetivo}.{m.semestreLetivo}:</span> {descreverDias(m.dias)}
                {m.observacao && <span className="block text-slate-700">{m.observacao}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
