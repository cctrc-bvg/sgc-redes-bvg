import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { NOME_CANAL } from '@/lib/ausencias/mensagens';
import { configuracaoEvolution } from '@/lib/comunicacao/evolution';
import { FormularioCanal } from '../formulario-envio';
import { TrilhaComunicacao } from '../trilha';

export const metadata: Metadata = { title: 'Contatos e e-mails — SGC-Redes' };

export default async function PaginaContatos() {
  await exigirPermissao('comunicacao:enviar');
  const canais = await prisma.configuracaoCanal.findMany({ orderBy: { canal: 'asc' } });
  const automatico = configuracaoEvolution() !== null;

  return (
    <>
      <TrilhaComunicacao atual="Contatos e e-mails" />
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Contatos e e-mails</h1>
      <p className="mt-1 text-slate-700">
        E-mail institucional e saudação de cada grupo ou setor, usados nas mensagens prontas. Os grupos de docentes (todos, por turma e por ano) são
        montados sozinhos pelas ofertas do ano e aparecem na nova mensagem. Cada setor abre recolhido: clique no nome para editar.
      </p>
      <ul className="mt-4 space-y-3">
        {canais.map((c) => (
          <li key={c.id} className="rounded-lg border border-slate-200 bg-white shadow-sm">
            <details className="group" open={!c.email}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3">
                <span className="font-semibold text-slate-900">{NOME_CANAL[c.canal]}</span>
                <span className="text-sm text-slate-700">
                  {c.email ? c.email : <span className="font-semibold text-if-vermelho-700"><span aria-hidden="true">⚠ </span>sem e-mail cadastrado</span>}
                  <span aria-hidden="true" className="ml-2 inline-block transition-transform group-open:rotate-90">▸</span>
                </span>
              </summary>
              <div className="border-t border-slate-200 px-5 py-4">
                <FormularioCanal
                  canalId={c.id}
                  titulo={NOME_CANAL[c.canal]}
                  nomeExibicao={c.nomeExibicao}
                  email={c.email ?? ''}
                  saudacao={c.saudacao ?? ''}
                  destinoId={c.destinoId ?? ''}
                  ativo={c.ativo}
                  comApi={automatico}
                />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
