import type { CampoDocumento, ModeloDocumento } from '@/lib/inclusao/documentos';

const dataBr = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : iso);

/** O documento pronto para imprimir (cabeçalho, seções, campos e linhas de assinatura). `destaque`: índice da seção em edição. */
export function PreviaDocumento({ modelo, valores, destaque }: { modelo: ModeloDocumento; valores: Record<string, string>; destaque?: number }) {
  const valorDe = (c: CampoDocumento) => (c.tipo === 'data' ? dataBr(valores[c.id] ?? '') : (valores[c.id] ?? ''));
  return (
    <article aria-label={`Prévia do documento: ${modelo.anexo}`} className="rounded-lg border border-slate-300 bg-white p-6 text-sm text-slate-900 print:border-0 print:p-0">
      <header className="text-center">
        <p className="font-bold uppercase">Instituto Federal de Educação, Ciência e Tecnologia do Ceará</p>
        <p>Campus {valores.campus || '________________'} · {valores.curso || '________________'}</p>
        <p className="mt-3 text-base font-bold uppercase">{modelo.anexo} — {modelo.titulo}</p>
      </header>
      {modelo.secoes.map((s, n) =>
        s.titulo === 'Identificação' ? null : (
          <section key={s.titulo} className={`mt-4 break-inside-avoid-page rounded ${n === destaque ? 'bg-if-verde-50/60 ring-2 ring-if-verde-700/30 print:bg-transparent print:ring-0' : ''}`}>
            <h3 className="border-b border-slate-400 font-bold">{s.titulo}</h3>
            <dl className="mt-1 space-y-2">
              {s.campos.map((c) => (
                <div key={c.id}>
                  <dt className="font-semibold">{c.rotulo}:</dt>
                  <dd className={`whitespace-pre-wrap ${c.tipo === 'area' ? 'min-h-16' : 'min-h-5'} border-b border-dotted border-slate-400`}>{valorDe(c)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ),
      )}
      <div className="mt-10 grid grid-cols-2 gap-x-8 gap-y-10 break-inside-avoid">
        {modelo.assinaturas.map((a) => (
          <p key={a} className="border-t border-slate-900 pt-1 text-center">{a}</p>
        ))}
      </div>
    </article>
  );
}
