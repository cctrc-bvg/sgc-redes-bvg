/** Mostrado enquanto a página carrega (o banco pode demorar quando o servidor está ocupado). */
export default function Carregando() {
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 py-10 text-slate-700">
      <span aria-hidden="true" className="inline-block size-5 animate-spin rounded-full border-2 border-slate-300 border-t-if-verde-700" />
      <span>Carregando…</span>
    </div>
  );
}
