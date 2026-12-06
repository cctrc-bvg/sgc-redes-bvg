import type { Metadata } from 'next';
import Link from 'next/link';
import { BarraDeAcoes } from '@/components/barra-de-acoes';
import { Download, Upload } from 'lucide-react';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { Alerta } from '@/components/campo';
import { temPermissao } from '@/lib/auth/rbac';
import { professoresAptos } from '@/lib/ofertas/consultas';
import { planejarCopia } from '@/lib/ofertas/copiar';
import { anoLetivoAtual, lerAnoLetivo } from '@/lib/ofertas/regras';
import { copiarOfertasDoAnoAnterior } from './actions';

export const metadata: Metadata = { title: 'Ofertas — SGC-Redes' };

const classeBotao =
  'inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-4 font-semibold text-slate-800 hover:bg-slate-100';

export default async function PaginaOfertas({ searchParams }: { searchParams: Promise<{ ano?: string; aviso?: string; n?: string; d?: string; g?: string }> }) {
  const { usuario } = await exigirPermissao('ofertas:gerenciar');
  const atual = anoLetivoAtual();
  const sp = await searchParams;
  const anoLetivo = lerAnoLetivo(sp.ano) ?? atual;

  const [turmas, anosComOferta, porProfessor] = await Promise.all([
    prisma.turma.findMany({
      where: { ativa: true },
      orderBy: [{ anoCurso: { sort: 'asc', nulls: 'last' } }, { nome: 'asc' }],
      select: { id: true, nome: true, anoCurso: true, noturna: true, _count: { select: { ofertas: { where: { anoLetivo } } } } },
    }),
    prisma.disciplinaOferta.findMany({ distinct: ['anoLetivo'], select: { anoLetivo: true } }),
    prisma.disciplinaOferta.findMany({
      where: { anoLetivo },
      select: { professor: { select: { id: true, nome: true } }, disciplina: { select: { cargaHoraria: true } } },
    }),
  ]);

  // Disciplinas ativas da matriz por ano do curso, para comparar com as ofertas de cada turma.
  const porAnoCurso = new Map(
    (await prisma.disciplina.groupBy({ by: ['anoCurso'], where: { ativa: true }, _count: true })).map((g) => [g.anoCurso, g._count]),
  );
  // Ano sem nenhuma oferta e anterior com ofertas: oferece começar a partir do anterior (com prévia do que vai e do que fica).
  const semOfertas = porProfessor.length === 0;
  const anteriores = semOfertas
    ? await prisma.disciplinaOferta.findMany({
        where: { anoLetivo: anoLetivo - 1 },
        select: { id: true, turmaId: true, disciplinaId: true, professorId: true, semestreLetivo: true, disciplina: { select: { ativa: true } }, turma: { select: { ativa: true } } },
      })
    : [];
  const previa =
    anteriores.length > 0
      ? planejarCopia({
          ofertas: anteriores,
          horarios: [],
          professoresAptos: new Set((await professoresAptos()).map((p) => p.id)),
          disciplinasAtivas: new Set(anteriores.filter((o) => o.disciplina.ativa).map((o) => o.disciplinaId)),
          turmasAtivas: new Set(anteriores.filter((o) => o.turma.ativa).map((o) => o.turmaId)),
          copiarGrade: false,
        })
      : null;
  const podeGrade = temPermissao(usuario, 'grade:editar');
  const AVISOS: Record<string, string> = {
    ocupado: `${anoLetivo} já tem ofertas: nada foi copiado.`,
    'sem-anterior': `${anoLetivo - 1} não tem ofertas para servir de modelo.`,
  };
  const anos = [...new Set([atual - 1, atual, atual + 1, anoLetivo, ...anosComOferta.map((a) => a.anoLetivo)])].sort();

  const carga = new Map<string, { id: string; nome: string; ofertas: number; horas: number }>();
  for (const o of porProfessor) {
    const c = carga.get(o.professor.id) ?? { id: o.professor.id, nome: o.professor.nome, ofertas: 0, horas: 0 };
    c.ofertas += 1;
    c.horas += o.disciplina.cargaHoraria;
    carga.set(o.professor.id, c);
  }
  // Carga real na grade: aulas por semana e dias com aula em cada semestre (a hora/aula do cadastro não mostra o peso do horário).
  const celulasDoAno = await prisma.gradeHorario.findMany({ where: { anoLetivo, ofertaId: { not: null } }, select: { semestreLetivo: true, diaSemana: true, oferta: { select: { professorId: true } } } });
  const naGrade = new Map<string, { aulas: [number, number]; dias: [Set<number>, Set<number>] }>();
  for (const c of celulasDoAno) {
    const id = c.oferta!.professorId;
    const g = naGrade.get(id) ?? { aulas: [0, 0] as [number, number], dias: [new Set<number>(), new Set<number>()] as [Set<number>, Set<number>] };
    const i = c.semestreLetivo === 2 ? 1 : 0;
    g.aulas[i] += 1;
    g.dias[i].add(c.diaSemana);
    naGrade.set(id, g);
  }
  const professores = [...carga.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ofertas de disciplinas</h1>
          <p className="mt-1 text-slate-700">Distribuição das disciplinas aos professores por turma e ano letivo (Art. 22, XXIV).</p>
        </div>
      </div>

      <BarraDeAcoes rotulo="Ações de ofertas" ajuda="cadastros" grupos={[
          { titulo: 'Planilhas', acoes: [
            { href: `/exportar/ofertas?ano=${anoLetivo}`, rotulo: 'Exportar .xlsx', Icone: Download, arquivo: true },
            { href: `/exportar/ofertas?ano=${anoLetivo}&formato=csv`, rotulo: 'Exportar .csv', Icone: Download, arquivo: true },
            { href: '/ofertas/importar', rotulo: 'Importar planilha', Icone: Upload },
          ] }
        ]} />

      {sp.aviso === 'copiado' && (
        <div className="mt-4">
          <Alerta tipo="sucesso">
            Distribuição de {anoLetivo - 1} copiada: {sp.n ?? 0} disciplina(s) com professor
            {Number(sp.g) > 0 ? `, ${sp.g} horário(s) da grade` : ''}.
            {Number(sp.d) > 0 ? ` ${sp.d} ficaram de fora (professor sem acesso, disciplina ou turma desativada): distribua à mão em cada turma.` : ''} Confira e ajuste o que mudou.
          </Alerta>
        </div>
      )}
      {sp.aviso && AVISOS[sp.aviso] && (
        <div className="mt-4">
          <Alerta tipo="erro">{AVISOS[sp.aviso]}</Alerta>
        </div>
      )}
      {previa && previa.copiar.length > 0 && (
        <section aria-labelledby="copiar" className="mt-4 rounded-lg border border-if-verde-700 bg-if-verde-50 p-4">
          <h2 id="copiar" className="text-lg font-bold text-slate-900">Começar {anoLetivo} a partir de {anoLetivo - 1}</h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-800">
            {previa.copiar.length} disciplina(s) com o mesmo professor e turma de {anoLetivo - 1} serão copiadas.
            {previa.deixadas.length > 0 ? ` ${previa.deixadas.length} ficam de fora (professor sem acesso ativo, disciplina ou turma desativada) e precisam ser distribuídas à mão.` : ''}{' '}
            Depois é só trocar o que mudou em cada turma.
          </p>
          <form action={copiarOfertasDoAnoAnterior} className="mt-3 flex flex-wrap items-center gap-4">
            <input type="hidden" name="ano" value={anoLetivo} />
            {podeGrade && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="grade" className="h-5 w-5" /> Copiar também a grade de horários
              </label>
            )}
            <button type="submit" className="inline-flex min-h-11 items-center rounded-md bg-if-verde-700 px-4 font-semibold text-white hover:bg-if-verde-800">
              Copiar de {anoLetivo - 1}
            </button>
          </form>
        </section>
      )}

      <form method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="ano" className="block text-sm font-semibold text-slate-800">
            Ano letivo
          </label>
          <select
            id="ano"
            name="ano"
            defaultValue={String(anoLetivo)}
            className="mt-1 block min-h-11 rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700"
          >
            {anos.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={classeBotao}>
          Ver ano
        </button>
      </form>

      <section aria-labelledby="turmas" className="mt-6">
        <h2 id="turmas" className="text-lg font-semibold text-slate-900">
          Turmas em {anoLetivo}
        </h2>
        <ul className="mt-3 grid gap-4 sm:grid-cols-3">
          {turmas.map((t) => {
            const total = t.anoCurso ? (porAnoCurso.get(t.anoCurso) ?? 0) : t.noturna ? (porAnoCurso.get(null) ?? 0) : 0;
            const completa = total > 0 && t._count.ofertas >= total;
            return (
              <li key={t.id} className="flex flex-col rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-slate-900">{t.nome}</h3>
                <p className="mt-1 flex-1 text-sm text-slate-700">
                  {t.anoCurso || t.noturna ? `${t._count.ofertas} de ${total} disciplina(s) ${t.noturna ? 'avulsa(s) ' : ''}com professor` : 'Ano do curso não definido'}
                </p>
                <p className="mt-2">
                  {completa ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-if-verde-50 px-2.5 py-0.5 text-xs font-semibold text-if-verde-800">
                      <span aria-hidden="true">✔</span> Completa
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      <span aria-hidden="true">⏳</span> Pendente
                    </span>
                  )}
                </p>
                <Link
                  href={`/ofertas/${t.id}?ano=${anoLetivo}`}
                  className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-if-verde-700 px-4 font-semibold text-white hover:bg-if-verde-800"
                >
                  Distribuir disciplinas<span className="sr-only"> de {t.nome}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="carga" className="mt-8">
        <h2 id="carga" className="text-lg font-semibold text-slate-900">
          Carga por professor em {anoLetivo}
        </h2>
        {professores.length === 0 ? (
          <p className="mt-2 text-slate-700">Nenhuma disciplina distribuída neste ano.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">Quantidade de disciplinas, carga horária anual e carga na grade de cada professor</caption>
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Professor</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Disciplinas</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Carga horária no ano</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Aulas por semana na grade (1º / 2º sem.)</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Dias com aula (1º / 2º sem.)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {professores.map((p) => (
                  <tr key={p.id}>
                    <th scope="row" className="px-4 py-3 font-normal">{p.nome}</th>
                    <td className="px-4 py-3 text-right tabular-nums">{p.ofertas}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{p.horas}h</td>
                    <td className="px-4 py-3 text-right tabular-nums">{naGrade.get(p.id) ? `${naGrade.get(p.id)!.aulas[0]} / ${naGrade.get(p.id)!.aulas[1]}` : 'sem grade'}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{naGrade.get(p.id) ? `${naGrade.get(p.id)!.dias[0].size} / ${naGrade.get(p.id)!.dias[1].size}` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
