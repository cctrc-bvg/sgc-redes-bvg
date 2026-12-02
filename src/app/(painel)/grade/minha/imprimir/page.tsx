import type { Metadata } from 'next';
import { BarraImpressao } from '@/components/barra-impressao';
import { QuadroGrade, type ConteudoCelula } from '@/components/quadro-grade';
import { exigirPermissao } from '@/lib/auth/dal';
import { blocosOrdenados, celulasDoProfessor } from '@/lib/grade/consultas';
import { chaveCelula, periodoDaUrl } from '@/lib/grade/regras';

export const metadata: Metadata = { title: 'Minha grade (impressão) — SGC-Redes' };

/** A grade do próprio docente no período escolhido, para imprimir ou salvar em PDF. */
export default async function PaginaImprimirMinhaGrade({ searchParams }: { searchParams: Promise<{ ano?: string; sem?: string }> }) {
  const { usuario } = await exigirPermissao('grade:ver');
  const { anoLetivo, semestreLetivo } = periodoDaUrl(await searchParams);
  const [todosBlocos, celulas] = await Promise.all([blocosOrdenados(), celulasDoProfessor(usuario.id, anoLetivo, semestreLetivo)]);
  const idsNoite = new Set(todosBlocos.filter((b) => b.turno === 'NOITE').map((b) => b.id));
  const blocos = todosBlocos.filter((b) => b.turno !== 'NOITE' || celulas.some((c) => idsNoite.has(c.blocoId)));
  const conteudo = new Map<string, ConteudoCelula[]>();
  for (const c of celulas) {
    const chave = chaveCelula(c.diaSemana, c.blocoId);
    conteudo.set(chave, [...(conteudo.get(chave) ?? []), { titulo: c.turma.nome, detalhe: c.oferta?.disciplina.nome }]);
  }
  return (
    <div className="bg-white p-4 text-slate-900 print:p-0">
      <BarraImpressao voltar={`/grade/minha?ano=${anoLetivo}&sem=${semestreLetivo}`} rotulo="Voltar à minha grade" paisagem />
      <header className="mb-3 text-center">
        <p className="text-sm font-semibold">INSTITUTO FEDERAL DO CEARÁ — CAMPUS BOA VIAGEM · Curso Técnico Integrado em Redes de Computadores</p>
        <h1 className="text-lg font-bold">
          Grade horária de {usuario.nome} — {anoLetivo}.{semestreLetivo}
        </h1>
        <p className="text-sm">
          {celulas.length} aula(s) por semana em {new Set(celulas.map((c) => c.turma.nome)).size} turma(s)
        </p>
      </header>
      <QuadroGrade blocos={blocos} celulas={conteudo} legenda={`Grade de ${usuario.nome} em ${anoLetivo}.${semestreLetivo}`} />
    </div>
  );
}
