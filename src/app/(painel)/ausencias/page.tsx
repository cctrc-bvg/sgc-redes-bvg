import type { Metadata } from 'next';
import Link from 'next/link';
import { BarraDeAcoes } from '@/components/barra-de-acoes';
import { Download, Plus } from 'lucide-react';
import { Alerta } from '@/components/campo';
import { BuscaLista, ColunaOrdenavel } from '@/components/busca-lista';
import { combinaComBusca, compararValores, lerBusca, lerOrdem } from '@/lib/lista';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { dataDoBanco, dataParaBanco, formatarData, hojeEmFortaleza, somarDias } from '@/lib/ausencias/regras';
import { SituacaoAusencia } from './situacao';

export const metadata: Metadata = { title: 'Ausências — SGC-Redes' };

const AVISOS: Record<string, string> = {
  registradas: 'Ausências registradas, uma por turma e disciplina. Abra cada uma para decidir a ocupação dos horários.',
  cancelada: 'Registro de ausência cancelado. Os avisos de refeição ligados a ele foram cancelados.',
};

export default async function PaginaAusencias({ searchParams }: { searchParams: Promise<{ aviso?: string; q?: string; ordem?: string }> }) {
  await exigirPermissao('ausencias:registrar');
  const sp = await searchParams;
  const aviso = sp.aviso;
  const q = lerBusca(sp.q);
  const ordem = lerOrdem(sp.ordem, ['data', 'docente', 'situacao']);
  const params = { q: q || undefined };
  const hoje = hojeEmFortaleza();
  const ausencias = await prisma.ausenciaDocente.findMany({
    where: { dataAula: { gte: dataParaBanco(somarDias(hoje, -30)) } },
    orderBy: [{ dataAula: 'asc' }, { blocosAfetados: 'asc' }],
    select: {
      id: true,
      dataAula: true,
      blocosAfetados: true,
      status: true,
      informadaPeloDocente: true,
      turma: { select: { nome: true } },
      professorAusente: { select: { nome: true } },
      oferta: { select: { disciplina: { select: { nome: true } } } },
    },
  });
  const achadas = ausencias.filter((a) => combinaComBusca(q, a.professorAusente.nome, a.turma.nome, a.oferta.disciplina.nome));
  const proximas = achadas.filter((a) => dataDoBanco(a.dataAula) >= hoje);
  const anteriores = achadas.filter((a) => dataDoBanco(a.dataAula) < hoje).reverse();
  if (ordem) {
    const chave = (a: (typeof ausencias)[number]) => (ordem.campo === 'data' ? a.dataAula : ordem.campo === 'docente' ? a.professorAusente.nome : a.status);
    const ordenar = (l: typeof ausencias) => l.sort((x, y) => compararValores(chave(x), chave(y), ordem.desc) || x.professorAusente.nome.localeCompare(y.professorAusente.nome, 'pt-BR'));
    ordenar(proximas);
    ordenar(anteriores);
  }
  const pendentes = ausencias.filter((a) => dataDoBanco(a.dataAula) >= hoje).filter((a) => a.status === 'PENDENTE_DECISAO').length;

  const tabela = (lista: typeof ausencias, titulo: string) => (
    <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[44rem] text-left text-sm">
        <caption className="sr-only">{titulo}</caption>
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
          <tr>
            <ColunaOrdenavel base="/ausencias" campo="data" ordem={ordem} params={params}>Data</ColunaOrdenavel>
            <ColunaOrdenavel base="/ausencias" campo="docente" ordem={ordem} params={params}>Docente</ColunaOrdenavel>
            <th scope="col" className="px-4 py-3 font-semibold">Turma e disciplina</th>
            <th scope="col" className="px-4 py-3 font-semibold">Horários</th>
            <ColunaOrdenavel base="/ausencias" campo="situacao" ordem={ordem} params={params}>Situação</ColunaOrdenavel>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {lista.map((a) => (
            <tr key={a.id}>
              <th scope="row" className="px-4 py-3 font-normal">
                <Link href={`/ausencias/${a.id}`} className="font-semibold text-if-verde-700 underline underline-offset-2 hover:text-if-verde-800">
                  {formatarData(dataDoBanco(a.dataAula))}
                </Link>
              </th>
              <td className="px-4 py-3">
                {a.professorAusente.nome}
                {a.informadaPeloDocente && <span className="block text-xs font-semibold text-docencia-800">Informada pelo docente</span>}
              </td>
              <td className="px-4 py-3">
                {a.turma.nome}
                <span className="block text-slate-600">{a.oferta.disciplina.nome}</span>
              </td>
              <td className="px-4 py-3 tabular-nums">{a.blocosAfetados.replaceAll(',', ', ')}</td>
              <td className="px-4 py-3">
                <SituacaoAusencia status={a.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Ausências e substituições</h1>
      <p className="mt-1 text-slate-700">
        Registro de ausência docente, sugestão de substituto ou adiantamento e aviso automático de refeições (RF02–RF04).
      </p>
      <BarraDeAcoes
        rotulo="Ações de ausências"
        ajuda="ausencias"
        grupos={[
          { titulo: 'Exportar', acoes: [{ href: '/exportar/ausencias', rotulo: 'Exportar .xlsx', Icone: Download, arquivo: true }, { href: '/exportar/ausencias?formato=csv', rotulo: 'Exportar .csv', Icone: Download, arquivo: true }] },
          { titulo: 'Criar', acoes: [{ href: '/ausencias/nova', rotulo: 'Registrar ausência', Icone: Plus, destaque: true }] },
        ]}
      />

      {aviso && AVISOS[aviso] && (
        <div className="mt-4">
          <Alerta tipo="sucesso">{AVISOS[aviso]}</Alerta>
        </div>
      )}

      <BuscaLista base="/ausencias" q={q} rotulo="Buscar por docente, turma ou disciplina" mantidos={{ ordem: ordem ? sp.ordem : undefined }} />
      {q && <p className="mt-2 text-sm text-slate-700" role="status">{achadas.length === 0 ? 'Nenhuma ausência encontrada.' : `${achadas.length} encontrada(s).`}</p>}

      <section aria-labelledby="proximas" className="mt-6">
        <h2 id="proximas" className="text-lg font-semibold text-slate-900">
          Hoje e próximos dias
          {pendentes > 0 && <span className="ml-2 text-base font-normal text-amber-900">· {pendentes} aguardando decisão</span>}
        </h2>
        {proximas.length === 0 ? (
          <p className="mt-2 text-slate-700">Nenhuma ausência registrada a partir de hoje ({formatarData(hoje)}).</p>
        ) : (
          tabela(proximas, 'Ausências de hoje em diante')
        )}
      </section>

      {anteriores.length > 0 && (
        <section aria-labelledby="anteriores" className="mt-8">
          <h2 id="anteriores" className="text-lg font-semibold text-slate-900">Últimos 30 dias</h2>
          {tabela(anteriores, 'Ausências dos últimos 30 dias')}
        </section>
      )}
    </>
  );
}
