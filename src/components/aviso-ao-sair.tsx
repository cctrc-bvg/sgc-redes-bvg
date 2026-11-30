'use client';

import { useEffect, useRef } from 'react';

/**
 * Coloque dentro de um `<form>`: se a pessoa digitar ou escolher algo e tentar fechar a aba, recarregar ou voltar para fora do
 * sistema, o navegador pergunta antes de perder o que foi preenchido. Enviar o formulário limpa o aviso. Não cobre a navegação
 * por links dentro do sistema (o Next não dispara `beforeunload` nela).
 */
export function AvisoAoSair() {
  const marca = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const form = marca.current?.closest('form');
    if (!form) return;
    let alterado = false;
    const alterar = () => {
      alterado = true;
    };
    const enviar = () => {
      alterado = false;
    };
    const sair = (e: BeforeUnloadEvent) => {
      if (!alterado) return;
      e.preventDefault();
      e.returnValue = ''; // exigido por alguns navegadores
    };
    form.addEventListener('input', alterar);
    form.addEventListener('change', alterar);
    form.addEventListener('submit', enviar);
    window.addEventListener('beforeunload', sair);
    return () => {
      form.removeEventListener('input', alterar);
      form.removeEventListener('change', alterar);
      form.removeEventListener('submit', enviar);
      window.removeEventListener('beforeunload', sair);
    };
  }, []);
  return <span ref={marca} hidden />;
}
