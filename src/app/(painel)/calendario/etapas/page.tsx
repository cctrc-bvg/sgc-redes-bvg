import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { dataDoBanco } from '@/lib/ausencias/regras';
import { Alerta } from '@/components/campo';
import { ResumoDiasLetivos } from '@/components/resumo-dias-letivos';
import { contarInstantaneo, inferirEtapas, resumoDosDiasLetivos, type Instantaneo } from '@/lib/calendario/editor';
import { DIAS_LETIVOS_ANO, DIAS_POR_ETAPA, nomeEtapa } from '@/lib/calendario/regras';
import { instantaneoAtual } from '@/lib/calendario/revisoes';
import { formatarData } from '@/lib/ausencias/regras';
import { anoLetivoAtual, lerAnoLetivo } from '@/lib/ofertas/regras';
import { FormularioEtapas } from '../formularios';

export const metadata: Metadata = { title: 'Etapas e semestres — SGC-Redes' };

export default async function PaginaEtapas({ searchParams }: { searchParams: Promise<{ ano?: string; calcular?: string }> }) {
  await exigirPermissao('calendario:gerenciar');
  const sp = await searchParams;
  const ano = lerAnoLetivo(sp.ano) ?? anoLetivoAtual();
  const calcular = sp.calcular === '1';
  const [etapas, semestres] = await Promise.all([
    prisma.etapaLetiva.findMany({ where: { anoLetivo: ano } }),
    prisma.periodoLetivo.findMany({ where: { anoLetivo: ano } }),
  ]);
  const atual = await instantaneoAtual(ano);
  const sugerido = calcular ? inferirEtapas(atual, ano) : null;
  const inicial: Record<string, string> = {};
  if (sugerido) {
    sugerido.etapas.forEach((e, k) => e && Object.assign(inicial, { [`etapa${k + 1}:inicio`]: e.inicio, [`etapa${k + 1}:fim`]: e.fim }));
    sugerido.semestres.forEach((e, k) => e && Object.assign(inicial, { [`semestre${k + 1}:inicio`]: e.inicio, [`semestre${k + 1}:fim`]: e.fim }));
  } else for (const e of etapas) Object.assign(inicial, { [`etapa${e.numero}:inicio`]: dataDoBanco(e.inicio), [`etapa${e.numero}:fim`]: dataDoBanco(e.fim) });
  if (!sugerido) for (const s of semestres) Object.assign(inicial, { [`semestre${s.semestreLetivo}:inicio`]: dataDoBanco(s.inicio), [`semestre${s.semestreLetivo}:fim`]: dataDoBanco(s.fim) });
  // Os dias letivos contados com as datas que estão no formulário (salvas ou sugeridas).
  const par = (prefixo: string) => (inicial[`${prefixo}:inicio`] && inicial[`${prefixo}:fim`] ? { inicio: inicial[`${prefixo}:inicio`]!, fim: inicial[`${prefixo}:fim`]! } : null);
  const mostrado: Instantaneo = { ...atual, etapas: [1, 2, 3, 4].map((n) => par(`etapa${n}`)), semestres: [1, 2].map((n) => par(`semestre${n}`)) };
  const contagem = contarInstantaneo(mostrado, ano);
  const saldo = (n: number, meta: number) => (n === meta ? '✔ na meta' : n > meta ? `+${n - meta}` : `⚠ faltam ${meta - n}`);
  return (
    <div className="max-w-5xl">
      <nav aria-label="Trilha" className="text-sm">
        <Link href={`/calendario?ano=${ano}`} className="text-if-verde-700 underline underline-offset-2">
          Calendário {ano}
        </Link>
        <span aria-hidden="true" className="text-slate-500"> / </span>
        <span aria-current="page" className="text-slate-700">Etapas e semestres</span>
      </nav>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Etapas e semestres de {ano}</h1>
      <p className="mt-1 text-slate-700">
        Início e término de cada etapa (meta de {DIAS_POR_ETAPA} dias letivos cada) e de cada semestre. A contagem aparece no calendário.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link href={`/calendario/etapas?ano=${ano}&calcular=1`} className="inline-flex min-h-11 items-center rounded-md bg-if-verde-700 px-4 font-semibold text-white hover:bg-if-verde-800">
          Calcular pelos dias letivos
        </Link>
        {calcular && (
          <Link href={`/calendario/etapas?ano=${ano}`} className="text-sm text-if-verde-700 underline underline-offset-2">Voltar ao que está salvo</Link>
        )}
      </div>
      {sugerido && (
        <div className="mt-4">
          <Alerta tipo={sugerido.faltam > 0 ? 'erro' : 'info'}>
            Sugestão calculada pelos dias letivos marcados no calendário: a N1 começa no primeiro dia letivo e cada etapa tem {DIAS_POR_ETAPA} dias letivos, até {DIAS_LETIVOS_ANO};
            os semestres seguem as etapas (N1+N2 e N3+N4).
            {sugerido.faltam > 0 ? ` Faltam ${sugerido.faltam} dias letivos para fechar o ano: marque mais dias no editor.` : ''}
            {sugerido.sobram > 0 ? ` Sobram ${sugerido.sobram} dias letivos depois da N4.` : ''} Confira as datas e use "Salvar etapas e semestres" para gravar.
          </Alerta>
        </div>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)]">
        <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <FormularioEtapas key={calcular ? 'calculado' : 'salvo'} ano={ano} inicial={inicial} />
        </div>
        <div className="space-y-4">
          <section aria-labelledby="conta" className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h2 id="conta" className="text-base font-bold text-slate-900">Dias letivos em cada período</h2>
            <table className="mt-2 w-full text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-left text-slate-700">
                  <th scope="col" className="py-1 pr-2">Período</th>
                  <th scope="col" className="py-1 pr-2">Datas</th>
                  <th scope="col" className="py-1 pr-2 text-right">Dias letivos</th>
                  <th scope="col" className="py-1 text-right">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {mostrado.etapas.map((e, k) => (
                  <tr key={k} className="border-b border-slate-100">
                    <th scope="row" className="py-1 pr-2 text-left font-semibold">{nomeEtapa(k + 1)}</th>
                    <td className="py-1 pr-2">{e ? `${formatarData(e.inicio)} a ${formatarData(e.fim)}` : 'não definida'}</td>
                    <td className="py-1 pr-2 text-right">{contagem.porEtapa[k] ?? '—'}</td>
                    <td className="py-1 text-right">{contagem.porEtapa[k] == null ? '—' : saldo(contagem.porEtapa[k]!, DIAS_POR_ETAPA)}</td>
                  </tr>
                ))}
                {mostrado.semestres.map((e, k) => (
                  <tr key={`s${k}`} className="border-b border-slate-100">
                    <th scope="row" className="py-1 pr-2 text-left font-semibold">{k + 1}º semestre</th>
                    <td className="py-1 pr-2">{e ? `${formatarData(e.inicio)} a ${formatarData(e.fim)}` : 'não definido'}</td>
                    <td className="py-1 pr-2 text-right">{contagem.porSemestre[k] ?? '—'}</td>
                    <td className="py-1 text-right">{contagem.porSemestre[k] == null ? '—' : saldo(contagem.porSemestre[k]!, DIAS_LETIVOS_ANO / 2)}</td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <th scope="row" className="py-1 pr-2 text-left">Ano</th>
                  <td />
                  <td className="py-1 pr-2 text-right">{contagem.letivos}</td>
                  <td className="py-1 text-right">{saldo(contagem.letivos, DIAS_LETIVOS_ANO)}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-2 text-xs text-slate-600">A contagem usa as datas do formulário ao lado; o que ainda não foi salvo só vale depois de salvar.</p>
          </section>
          <section aria-labelledby="semana" className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h2 id="semana" className="text-base font-bold text-slate-900">Dias letivos por dia da semana</h2>
            <div className="mt-2">
              <ResumoDiasLetivos grupos={resumoDosDiasLetivos(mostrado, ano)} colunas={1} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
