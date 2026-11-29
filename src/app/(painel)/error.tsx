'use client';

import Link from 'next/link';

/** Erro inesperado numa tela: mensagem em português, sem detalhes técnicos (só um código para a TI). */
export default function ErroNaTela({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-xl rounded-lg border border-if-vermelho-700 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Não foi possível abrir esta tela</h1>
      <p className="mt-2 text-slate-800">
        Algo deu errado do nosso lado. O que você já salvou está guardado. Tente de novo; se continuar, avise a Coordenação ou a TI.
      </p>
      {error.digest && <p className="mt-2 text-sm text-slate-600">Código para informar: {error.digest}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className="inline-flex min-h-11 items-center rounded-md bg-if-verde-700 px-4 font-semibold text-white hover:bg-if-verde-800">
          Tentar de novo
        </button>
        <Link href="/painel" className="inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-4 font-semibold text-slate-800 hover:bg-slate-100">
          Ir para o Início
        </Link>
      </div>
    </div>
  );
}
