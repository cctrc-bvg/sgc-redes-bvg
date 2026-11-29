import Link from 'next/link';

export default function PaginaNaoEncontrada() {
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-xl font-bold text-slate-900">Página não encontrada</h1>
      <p className="mt-2 text-slate-800">O endereço não existe no SGC-Redes.</p>
      <Link href="/painel" className="mt-4 inline-flex min-h-11 items-center rounded-md bg-if-verde-700 px-4 font-semibold text-white hover:bg-if-verde-800">
        Ir para o Início
      </Link>
    </main>
  );
}
