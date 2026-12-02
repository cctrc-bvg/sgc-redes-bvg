import type { Metadata } from 'next';
import Link from 'next/link';
import { exigirPermissao } from '@/lib/auth/dal';
import { carregarModelos, opcoesDeDestino, opcoesDosCampos } from '@/lib/comunicacao/servidor';
import { FormularioAvulsa } from '../formulario-avulsa';
import { TrilhaComunicacao } from '../trilha';

export const metadata: Metadata = { title: 'Nova mensagem — SGC-Redes' };

export default async function PaginaNovaMensagem() {
  const { usuario } = await exigirPermissao('comunicacao:enviar');
  const [destinos, modelos, opcoesCampos] = await Promise.all([opcoesDeDestino(), carregarModelos(), opcoesDosCampos()]);

  return (
    <>
      <TrilhaComunicacao atual="Nova mensagem" />
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Nova mensagem</h1>
      <p className="mt-1 text-slate-700">
        Para grupos, setores, grupos de docentes (todos, por turma ou por ano) ou pessoas. Gera uma mensagem por destinatário, com o e-mail e a
        saudação do cadastro. Depois de enviar, registre o envio para ele entrar no{' '}
        <Link href="/comunicacao/historico" className="text-if-verde-700 underline underline-offset-2">histórico</Link>.{' '}
        <Link href="/comunicacao/modelos" className="text-if-verde-700 underline underline-offset-2">Editar textos-padrão</Link>.
      </p>
      <section aria-label="Mensagem avulsa" className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <FormularioAvulsa
          modelos={modelos}
          canais={destinos.canais}
          docentes={destinos.docentes}
          usuarios={destinos.usuarios}
          opcoes={opcoesCampos}
          mostrarWhatsapp={usuario.usaWhatsapp}
        />
      </section>
    </>
  );
}
