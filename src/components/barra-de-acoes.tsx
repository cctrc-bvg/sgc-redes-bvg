import Link from 'next/link';
import { Fragment } from 'react';
import { BookText, CircleHelp, type LucideIcon } from 'lucide-react';

export interface AcaoDaBarra {
  href: string;
  rotulo: string;
  Icone: LucideIcon;
  /** Link de arquivo (não é navegação do app): usa <a>. */
  arquivo?: boolean;
  destaque?: boolean;
}

export interface GrupoDaBarra {
  /** Lido por leitores de tela antes do grupo ("Editar:", "Imprimir e exportar:"). */
  titulo: string;
  acoes: AcaoDaBarra[];
  /** Conteúdo extra antes das ações (ex.: um menu com <details>). */
  antes?: React.ReactNode;
}

export const classeAcaoBase =
  'inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700';
export const classeAcao = `${classeAcaoBase} text-slate-800 hover:bg-slate-100`;
const classeDestaque = `${classeAcaoBase} bg-if-verde-700 text-white hover:bg-if-verde-800`;

function Grupo({ titulo, acoes, antes }: GrupoDaBarra) {
  return (
    <li className="flex items-center gap-1">
      <span className="sr-only">{titulo}:</span>
      <ul className="flex flex-wrap items-center gap-1">
        {antes && <li>{antes}</li>}
        {acoes.map((a) => {
          const conteudo = (
            <>
              <a.Icone aria-hidden="true" focusable="false" className="size-4 shrink-0" strokeWidth={1.9} />
              {a.rotulo}
            </>
          );
          const classe = a.destaque ? classeDestaque : classeAcao;
          return (
            <li key={a.rotulo}>
              {a.arquivo ? (
                <a href={a.href} className={classe}>
                  {conteudo}
                </a>
              ) : (
                <Link href={a.href} className={classe}>
                  {conteudo}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </li>
  );
}

/**
 * Barra única de ações de uma tela: poucos botões compactos, com ícone e texto (o texto fica sempre visível; o ícone só ajuda a
 * achar), agrupados por finalidade e separados por um traço. Padrão do Calendário e da Grade horária.
 */
export function BarraDeAcoes({ rotulo, grupos, ajuda }: { rotulo: string; grupos: GrupoDaBarra[]; ajuda?: string }) {
  const visiveis = grupos.filter((g) => g.acoes.length > 0 || g.antes);
  const classeAjuda = `${classeAcaoBase} border border-if-verde-700 bg-if-verde-50 text-if-verde-800 hover:bg-if-verde-100`;
  // Tela sem ações próprias (só ajuda): os mesmos dois botões, sem a caixa vazia ao lado.
  if (visiveis.length === 0 && ajuda) {
    return (
      <nav aria-label={rotulo} className="mt-4 flex flex-wrap items-center justify-end gap-1 print:hidden">
        <Link href={`/ajuda/${ajuda}`} className={classeAjuda}>
          <CircleHelp aria-hidden="true" focusable="false" className="size-4 shrink-0" strokeWidth={1.9} />
          Como funciona esta tela
        </Link>
        <Link href="/ajuda/glossario" className={classeAjuda}>
          <BookText aria-hidden="true" focusable="false" className="size-4 shrink-0" strokeWidth={1.9} />
          Glossário
        </Link>
      </nav>
    );
  }
  return (
    <nav aria-label={rotulo} className="mt-4 rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm print:hidden">
      <ul className="flex flex-wrap items-center gap-x-1 gap-y-1">
        {visiveis.map((g, i) => (
          <Fragment key={g.titulo}>
            {i > 0 && <li aria-hidden="true" className="mx-1 hidden h-6 w-px bg-slate-300 sm:block" />}
            <Grupo {...g} />
          </Fragment>
        ))}
        {ajuda && (
          <li className="ml-auto flex flex-wrap items-center gap-1 sm:border-l sm:border-slate-300 sm:pl-2">
            <span className="sr-only">Ajuda:</span>
            <Link href={`/ajuda/${ajuda}`} className={classeAjuda}>
              <CircleHelp aria-hidden="true" focusable="false" className="size-4 shrink-0" strokeWidth={1.9} />
              Como funciona esta tela
            </Link>
            <Link href="/ajuda/glossario" className={classeAjuda}>
              <BookText aria-hidden="true" focusable="false" className="size-4 shrink-0" strokeWidth={1.9} />
              Glossário
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
