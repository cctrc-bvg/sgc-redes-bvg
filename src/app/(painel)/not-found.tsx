import Link from 'next/link';

/** Registro ou página que não existe (ou que a pessoa não pode ver). */
export default function NaoEncontrado() {
  return (
    <div className="mx-auto max-w-xl rounded-lg border border-slate-300 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Não encontramos o que você procurava</h1>
      <p className="mt-2 text-slate-800">O endereço pode estar errado, o registro pode ter sido removido ou você pode não ter acesso a ele.</p>
      <Link href="/painel" className="mt-4 inline-flex min-h-11 items-center rounded-md bg-if-verde-700 px-4 font-semibold text-white hover:bg-if-verde-800">
        Ir para o Início
      </Link>
    </div>
  );
}
