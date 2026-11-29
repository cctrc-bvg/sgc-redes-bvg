'use client';

import { useRouter } from 'next/navigation';

/** Envolve um título e abre o endereço ao clicar duas vezes nele (o link dentro continua valendo para teclado e leitor de tela). */
export function DuploCliqueAbre({ href, dica, children }: { href: string; dica: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <div title={dica} onDoubleClick={() => router.push(href)}>
      {children}
    </div>
  );
}
