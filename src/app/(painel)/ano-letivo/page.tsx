import type { Metadata } from 'next';
import Link from 'next/link';
import { BarraDeAcoes } from '@/components/barra-de-acoes';
import { exigirPermissao } from '@/lib/auth/dal';
import { resumoDoRoteiro, type EstadoDoPasso } from '@/lib/ano-letivo/roteiro';
import { resumoDosAnos, roteiroDoAno } from '@/lib/ano-letivo/servidor';
import { anoLetivoAtual, lerAnoLetivo } from '@/lib/ofertas/regras';

export const metadata: Metadata = { title: 'Preparar o ano letivo — SGC-Redes' };

const ROTULO: Record<EstadoDoPasso, { texto: string; icone: string; classe: string }> = {
  feito: { texto: 'Feito', icone: '✔', classe: 'bg-if-verde-50 text-if-verde-800' },
  atencao: { texto: 'Conferir', icone: '⚠', classe: 'bg-amber-100 text-amber-900' },
  falta: { texto: 'Falta fazer', icone: '⏳', classe: 'bg-if-vermelho-50 text-if-vermelho-700' },
};

const botao = 'inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-4 font-semibold text-slate-800 hover:bg-slate-100';
const botaoPrimario = 'inline-flex min-h-11 items-center rounded-md bg-if-verde-700 px-4 font-semibold text-white hover:bg-if-verde-800';

function Selo({ estado, children }: { estado: EstadoDoPasso; children: React.ReactNode }) {
  const r = ROTULO[estado];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.classe}`}>
      <span aria-hidden="true">{r.icone}</span> {children}
    </span>
  );
}

export default async function PaginaAnoLetivo({ searchParams }: { searchParams: Promise<{ ano?: string }> }) {
  await exigirPermissao('calendario:gerenciar');
  const atual = anoLetivoAtual();
  const ano = lerAnoLetivo((await searchParams).ano);

  // Etapa 1 do assistente: escolher o ano (o corrente vem em destaque), vendo quanto cada um já está pronto.
  if (!ano) {
    const resumos = await resumoDosAnos([atual, atual + 1, atual - 1]);
    return (
      <div className="max-w-4xl">
        <p className="text-sm font-semibold text-slate-600">Etapa 1 de 2</p>
        <h1 className="text-2xl font-bold text-slate-900">Preparar o ano letivo</h1>
        <p className="mt-1 text-slate-700">Escolha o ano que você quer preparar. O progresso é calculado agora, a partir do que já está cadastrado.</p>
        <BarraDeAcoes rotulo="Ações de preparar o ano" ajuda="calendario" grupos={[]} />
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {resumos.map((r) => (
            <li key={r.ano} className={`flex flex-col rounded-lg border bg-white p-4 shadow-sm ${r.ano === atual ? 'border-if-verde-700 ring-2 ring-if-verde-700/30' : 'border-slate-200'}`}>
              <h2 className="text-xl font-bold text-slate-900">{r.ano}</h2>
              <p className="text-xs font-semibold text-slate-600">{r.ano === atual ? 'Ano corrente' : r.ano > atual ? 'Próximo ano' : 'Ano anterior (revisão)'}</p>
              <p className="mt-3 text-sm text-slate-800">
                {r.feitos} de {r.total} passos prontos
              </p>
              <progress className="mt-1 h-3 w-full" max={r.total} value={r.feitos} aria-label={`Passos prontos em ${r.ano}`} />
              <p className="mt-3 text-xs font-semibold text-slate-700">Grade de horários</p>
              <p className="mt-1 flex flex-wrap gap-1">
                <Selo estado={r.grade1}>1º semestre</Selo>
                <Selo estado={r.grade2}>2º semestre</Selo>
              </p>
              <Link href={`/ano-letivo?ano=${r.ano}`} className={`mt-4 ${r.ano === atual ? botaoPrimario : botao}`}>
                {r.feitos === r.total ? 'Revisar' : r.feitos === 0 ? 'Começar' : 'Continuar'} {r.ano}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-slate-600">
          Outro ano? Acrescente <code>?ano=AAAA</code> ao endereço desta página.
        </p>
      </div>
    );
  }

  // Etapa 2: os passos do ano escolhido. O próximo a fazer fica em destaque; o que já está pronto fica numa linha só.
  const passos = await roteiroDoAno(ano);
  const { feitos, total } = resumoDoRoteiro(passos);
  const proximo = passos.find((p) => p.estado !== 'feito');
  const restantes = passos.filter((p) => p !== proximo);

  return (
    <div className="max-w-4xl">
      <p className="text-sm font-semibold text-slate-600">
        Etapa 2 de 2 ·{' '}
        <Link href="/ano-letivo?escolher=1" className="text-if-verde-700 underline underline-offset-2">
          trocar o ano
        </Link>
      </p>
      <h1 className="text-2xl font-bold text-slate-900">Preparar o ano letivo {ano}</h1>
      <BarraDeAcoes rotulo="Ações de preparar o ano" ajuda="calendario" grupos={[]} />
      <p className="mt-3 text-lg font-semibold text-slate-900" role="status">
        {feitos} de {total} passos prontos
        <progress className="ml-3 h-3 w-48 align-middle" max={total} value={feitos} aria-label="Passos prontos" />
      </p>

      {proximo ? (
        <section aria-labelledby="proximo" className="mt-4 rounded-lg border-2 border-if-verde-700 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-if-verde-800">Próximo passo · {passos.indexOf(proximo) + 1} de {total}</p>
          <h2 id="proximo" className="mt-1 text-lg font-semibold text-slate-900">
            {proximo.titulo}
          </h2>
          <p className="mt-1 text-sm text-slate-700">{proximo.detalhe}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link href={proximo.href} className={botaoPrimario}>
              {proximo.botao}
              <span className="sr-only"> — {proximo.titulo}</span>
            </Link>
            <Selo estado={proximo.estado}>{ROTULO[proximo.estado].texto}</Selo>
          </div>
        </section>
      ) : (
        <p className="mt-4 rounded-lg border border-if-verde-700 bg-if-verde-50 p-4 font-semibold text-if-verde-800">
          <span aria-hidden="true">✔ </span>Tudo pronto para {ano}: os passos estão completos, inclusive a grade dos dois semestres.
        </p>
      )}

      <h2 className="mt-6 text-sm font-semibold text-slate-700">{proximo ? 'Demais passos' : 'Passos'}</h2>
      <ol className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
        {restantes.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900">
                <span className="mr-2 text-slate-600">{passos.indexOf(p) + 1}.</span>
                {p.titulo}
              </p>
              {p.estado !== 'feito' && <p className="mt-0.5 text-sm text-slate-700">{p.detalhe}</p>}
            </div>
            <Selo estado={p.estado}>{ROTULO[p.estado].texto}</Selo>
            <Link href={p.href} className={botao}>
              {p.botao}
              <span className="sr-only"> — {p.titulo}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
