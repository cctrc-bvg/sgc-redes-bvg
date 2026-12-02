import Link from 'next/link';

/** Trilha de volta ao painel da Comunicação, usada nas telas internas. */
export function TrilhaComunicacao({ atual }: { atual: string }) {
  return (
    <nav aria-label="Trilha" className="text-sm">
      <Link href="/comunicacao" className="text-if-verde-700 underline underline-offset-2">
        Comunicação
      </Link>
      <span aria-hidden="true" className="text-slate-500"> / </span>
      <span aria-current="page" className="text-slate-700">{atual}</span>
    </nav>
  );
}
