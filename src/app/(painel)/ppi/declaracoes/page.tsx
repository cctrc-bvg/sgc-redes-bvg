import type { Metadata } from 'next';
import Link from 'next/link';
import { BarraDeAcoes } from '@/components/barra-de-acoes';
import { ClipboardList } from 'lucide-react';
import { Alerta } from '@/components/campo';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { temPermissao } from '@/lib/auth/rbac';
import { dataDoBanco, formatarData } from '@/lib/ausencias/regras';
import { formatarHoras, NOME_GRUPO_ROMANO, NOME_STATUS_DECLARACAO } from '@/lib/ppi/regras';
import { BotaoAprovarDeclaracao, FormularioAnularDeclaracao, FormularioDeclaracao, FormularioExcluidos } from './formularios';

export const metadata: Metadata = { title: 'PPI: declarações coletivas — SGC-Redes' };

export default async function PaginaDeclaracoesPpi() {
  const { usuario } = await exigirPermissao('ppi:declarar');
  const coordenacao = temPermissao(usuario, 'ppi:gerenciar');
  const [declaracoes, turmas, regras] = await Promise.all([
    prisma.ppiDeclaracaoColetiva.findMany({
      orderBy: [{ status: 'asc' }, { dataRealizacao: 'desc' }],
      take: 200,
      include: { regra: true, responsavel: { select: { nome: true } }, _count: { select: { atividades: true } } },
    }),
    prisma.turma.findMany({ where: { ativa: true }, orderBy: [{ anoCurso: { sort: 'asc', nulls: 'last' } }, { nome: 'asc' }], select: { codigo: true, nome: true } }),
    prisma.ppiRegraCategoria.findMany({ orderBy: [{ grupo: 'asc' }, { descricao: 'asc' }] }),
  ]);

  const nomeDaTurma = new Map(turmas.map((t) => [t.codigo, t.nome]));

  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">PPI: declarações coletivas</h1>
      <p className="mt-1 max-w-3xl text-slate-700">
        Atividade que a turma toda fez (visita técnica, palestra…). Cadastrada uma vez, depois de aprovada pela Coordenação ela entra nas 40 horas de todos os estudantes da turma com PPI, inclusive de quem pedir depois.
      </p>
      <BarraDeAcoes
        rotulo="Ações de declarações coletivas"
        ajuda="ppi"
        grupos={coordenacao ? [{ titulo: 'Consultar', acoes: [{ href: '/ppi', rotulo: 'Solicitações de PPI', Icone: ClipboardList }] }] : []}
      />

      <section aria-labelledby="nova" className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 id="nova" className="mb-1 text-lg font-semibold text-slate-900">Nova declaração</h2>
        <p className="mb-4 text-sm text-slate-700">
          {coordenacao ? 'Como Coordenação, a declaração já nasce aprovada e é lançada na hora.' : 'Ela só conta nas 40 horas depois que a Coordenação aprovar.'} Não anexe arquivos: informe só a referência.
        </p>
        <FormularioDeclaracao
          turmas={turmas.map((t) => ({ valor: t.codigo, rotulo: t.nome }))}
          categorias={regras.map((r) => ({ valor: r.id, rotulo: `${NOME_GRUPO_ROMANO[r.grupo]} — ${r.descricao} (${r.ponderacaoTexto})` }))}
          aprovaNaHora={coordenacao}
        />
      </section>

      <section aria-labelledby="lista" className="mt-8">
        <h2 id="lista" className="text-lg font-semibold text-slate-900">Declarações ({declaracoes.length})</h2>
        {declaracoes.length === 0 ? (
          <div className="mt-3">
            <Alerta tipo="info">Nenhuma declaração coletiva cadastrada.</Alerta>
          </div>
        ) : (
          <ul className="mt-3 space-y-4">
            {declaracoes.map((d) => (
              <li key={d.id} className={`rounded-lg border bg-white p-5 shadow-sm ${d.status === 'ANULADA' ? 'border-slate-200 text-slate-600' : 'border-slate-300'}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">{d.descricao}</h3>
                    <p className="mt-1 text-sm text-slate-700">
                      {nomeDaTurma.get(d.turmaNome) ?? d.turmaNome} · {formatarData(dataDoBanco(d.dataRealizacao))} · Grupo {NOME_GRUPO_ROMANO[d.regra.grupo]} — {d.regra.descricao}
                      {' '}({formatarHoras(d.quantidade)} × {formatarHoras(d.regra.horasPorUnidade)}h, até {formatarHoras(d.regra.pontuacaoMaxima)}h)
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Responsável: {d.responsavel.nome}
                      {d.referencia ? ` · Ref.: ${d.referencia}` : ''}
                      {d.status === 'APROVADA' ? ` · lançada em ${d._count.atividades} solicitação(ões)` : ''}
                    </p>
                    {d.motivoAnulacao && <p className="mt-1 text-sm text-slate-700">Motivo da anulação: {d.motivoAnulacao}</p>}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      d.status === 'APROVADA' ? 'bg-if-verde-50 text-if-verde-800' : d.status === 'PENDENTE' ? 'bg-amber-100 text-amber-900' : 'bg-slate-200 text-slate-800'
                    }`}
                  >
                    <span aria-hidden="true">{d.status === 'APROVADA' ? '✔' : d.status === 'PENDENTE' ? '⏳' : '✖'}</span> {NOME_STATUS_DECLARACAO[d.status]}
                  </span>
                </div>

                {coordenacao && d.status !== 'ANULADA' && (
                  <div className="mt-4 grid gap-4 border-t border-slate-200 pt-4 lg:grid-cols-2">
                    <FormularioExcluidos id={d.id} excluidos={d.excluidos.join(' ')} />
                    <div className="space-y-4">
                      {d.status === 'PENDENTE' && <BotaoAprovarDeclaracao id={d.id} />}
                      <FormularioAnularDeclaracao id={d.id} />
                    </div>
                  </div>
                )}
                {coordenacao && d.status === 'ANULADA' && (
                  <div className="mt-4 border-t border-slate-200 pt-4">
                    <BotaoAprovarDeclaracao id={d.id} />
                    <p className="mt-1 text-sm text-slate-600">Reabrir devolve a atividade às solicitações da turma.</p>
                  </div>
                )}
                {!coordenacao && d.status === 'PENDENTE' && <p className="mt-3 text-sm text-slate-700">Aguardando a decisão da Coordenação.</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="mt-6 text-sm text-slate-600">
        As atividades coletivas aparecem na ficha de cada estudante com a marca “coletiva”. Solicitações já deferidas não mudam.{' '}
        {coordenacao && (
          <Link href="/ppi" className="text-if-verde-700 underline underline-offset-2">Voltar às solicitações</Link>
        )}
      </p>
    </>
  );
}
