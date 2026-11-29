import Link from 'next/link';
import { CalendarCheck, CalendarPlus, CalendarRange, ChevronDown, Download, Layers, PencilRuler, Printer, Upload, type LucideIcon } from 'lucide-react';
import { MESES } from '@/lib/calendario/regras';

interface Acao {
  href: string;
  rotulo: string;
  Icone: LucideIcon;
  /** Link de arquivo (não é navegação do app): usa <a>. */
  arquivo?: boolean;
  destaque?: boolean;
}

const base =
  'inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700';
const normal = `${base} text-slate-800 hover:bg-slate-100`;
const primaria = `${base} bg-if-verde-700 text-white hover:bg-if-verde-800`;

function Grupo({ titulo, acoes, antes }: { titulo: string; acoes: Acao[]; antes?: React.ReactNode }) {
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
          return (
            <li key={a.rotulo}>
              {a.arquivo ? (
                <a href={a.href} className={a.destaque ? primaria : normal}>
                  {conteudo}
                </a>
              ) : (
                <Link href={a.href} className={a.destaque ? primaria : normal}>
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

const classeSelect =
  'mt-1 block min-h-10 w-full rounded-md border border-slate-400 bg-white px-2 text-sm text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700';

/** Imprimir o ano inteiro ou só um recorte (semestre, etapa, mês ou intervalo de meses). Disclosure nativo: funciona sem JavaScript. */
function MenuImprimir({ ano }: { ano: number }) {
  const atalhos = [
    { rotulo: 'Ano inteiro', q: '' },
    { rotulo: '1º semestre', q: '&sem=1' },
    { rotulo: '2º semestre', q: '&sem=2' },
    { rotulo: 'Etapa N1', q: '&etapa=1' },
    { rotulo: 'Etapa N2', q: '&etapa=2' },
    { rotulo: 'Etapa N3', q: '&etapa=3' },
    { rotulo: 'Etapa N4', q: '&etapa=4' },
  ];
  return (
    <details className="group relative">
      <summary className={`${normal} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        <Printer aria-hidden="true" focusable="false" className="size-4 shrink-0" strokeWidth={1.9} />
        Imprimir / PDF
        <ChevronDown aria-hidden="true" focusable="false" className="size-4 shrink-0 transition-transform group-open:rotate-180" strokeWidth={1.9} />
      </summary>
      <div className="absolute left-0 z-20 mt-1 w-72 rounded-md border border-slate-200 bg-white p-3 shadow-lg">
        <p className="text-xs font-semibold text-slate-700">O que imprimir</p>
        <ul className="mt-1 grid grid-cols-2 gap-1">
          {atalhos.map((a) => (
            <li key={a.rotulo}>
              <Link href={`/calendario/imprimir?ano=${ano}${a.q}`} className="flex min-h-10 items-center rounded-md px-2 text-sm font-semibold text-slate-800 hover:bg-slate-100">
                {a.rotulo}
              </Link>
            </li>
          ))}
        </ul>
        <form method="get" action="/calendario/imprimir" className="mt-3 border-t border-slate-200 pt-3">
          <input type="hidden" name="ano" value={ano} />
          <fieldset>
            <legend className="text-xs font-semibold text-slate-700">Um mês ou um intervalo de meses</legend>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="imprimir-de" className="block text-xs text-slate-700">De</label>
                <select id="imprimir-de" name="de" defaultValue="1" className={classeSelect}>
                  {MESES.map((m, i) => (
                    <option key={m} value={i + 1} className="capitalize">{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="imprimir-ate" className="block text-xs text-slate-700">Até</label>
                <select id="imprimir-ate" name="ate" defaultValue="1" className={classeSelect}>
                  {MESES.map((m, i) => (
                    <option key={m} value={i + 1} className="capitalize">{m}</option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>
          <button type="submit" className="mt-2 inline-flex min-h-10 w-full items-center justify-center rounded-md border border-slate-400 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-100">
            Imprimir estes meses
          </button>
        </form>
      </div>
    </details>
  );
}

/**
 * Barra única de ações do calendário: poucos botões compactos, com ícone e texto (o texto fica sempre visível, o ícone só ajuda
 * a achar), agrupados por finalidade. Quem não edita vê só o grupo de saída (imprimir e exportar).
 */
export function BarraAcoesCalendario({ ano, mes, podeEditar }: { ano: number; mes: number | null; podeEditar: boolean }) {
  const inicioEvento = mes ? `?inicio=${ano}-${String(mes).padStart(2, '0')}-01` : '';
  const editar: Acao[] = [
    { href: `/calendario/editor?ano=${ano}`, rotulo: 'Editor visual e histórico', Icone: PencilRuler, destaque: true },
    { href: `/calendario/eventos/novo${inicioEvento}`, rotulo: 'Novo evento', Icone: CalendarPlus },
  ];
  const configurar: Acao[] = [
    { href: `/calendario/etapas?ano=${ano}`, rotulo: 'Etapas', Icone: Layers },
    { href: '/periodos', rotulo: 'Períodos especiais', Icone: CalendarRange },
    { href: '/grade/sabados', rotulo: 'Sábados letivos', Icone: CalendarCheck },
    { href: `/calendario/importar?ano=${ano}`, rotulo: 'Importar', Icone: Upload },
  ];
  const saida: Acao[] = [
    { href: `/exportar/calendario?ano=${ano}`, rotulo: 'Planilha .xlsx', Icone: Download, arquivo: true },
    { href: `/exportar/calendario?ano=${ano}&formato=csv`, rotulo: '.csv', Icone: Download, arquivo: true },
  ];
  const separador = <li aria-hidden="true" className="mx-1 hidden h-6 w-px bg-slate-300 sm:block" />;

  return (
    <nav aria-label="Ações do calendário" className="mt-4 rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm">
      <ul className="flex flex-wrap items-center gap-x-1 gap-y-1">
        {podeEditar && (
          <>
            <Grupo titulo="Editar" acoes={editar} />
            {separador}
            <Grupo titulo="Configurar" acoes={configurar} />
            {separador}
          </>
        )}
        <Grupo titulo="Imprimir e exportar" acoes={saida} antes={<MenuImprimir ano={ano} />} />
      </ul>
    </nav>
  );
}
