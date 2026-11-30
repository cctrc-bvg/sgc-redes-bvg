import type { Metadata } from 'next';
import Link from 'next/link';
import { BarraDeAcoes } from '@/components/barra-de-acoes';
import { Download, Plus, Upload } from 'lucide-react';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { NOME_PERFIL } from '@/lib/auth/rbac';
import { BuscaLista, ColunaOrdenavel, Paginacao } from '@/components/busca-lista';
import { combinaComBusca, compararValores, lerBusca, lerOrdem, paginar } from '@/lib/lista';

export const metadata: Metadata = { title: 'Usuários — SGC-Redes' };

const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Fortaleza' });

export default async function PaginaUsuarios({ searchParams }: { searchParams: Promise<{ q?: string; pagina?: string; ordem?: string }> }) {
  await exigirPermissao('usuarios:gerenciar');
  const sp = await searchParams;
  const q = lerBusca(sp.q);
  const ordem = lerOrdem(sp.ordem, ['nome', 'perfil', 'situacao', 'acesso']);
  const params = { q: q || undefined, ordem: sp.ordem && ordem ? sp.ordem : undefined };
  const usuarios = await prisma.user.findMany({
    orderBy: [{ ativo: 'desc' }, { nome: 'asc' }],
    select: { id: true, nome: true, email: true, role: true, leciona: true, ativo: true, deveTrocarSenha: true, ultimoLoginEm: true },
  });
  const ativos = usuarios.filter((u) => u.ativo).length;
  const achados = usuarios.filter((u) => combinaComBusca(q, u.nome, u.email, NOME_PERFIL[u.role]));
  if (ordem) {
    const chave = (u: (typeof usuarios)[number]) =>
      ordem.campo === 'nome' ? u.nome : ordem.campo === 'perfil' ? NOME_PERFIL[u.role] : ordem.campo === 'situacao' ? (!u.ativo ? 2 : u.deveTrocarSenha ? 1 : 0) : u.ultimoLoginEm;
    achados.sort((a, b) => compararValores(chave(a), chave(b), ordem.desc) || a.nome.localeCompare(b.nome, 'pt-BR'));
  }
  const pag = paginar(achados.length, sp.pagina);
  const visiveis = achados.slice(pag.inicio, pag.fim);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Usuários</h1>
          <p className="mt-1 text-slate-700">
            {ativos} com acesso ativo{usuarios.length > ativos ? ` · ${usuarios.length - ativos} desativado(s)` : ''}.
          </p>
        </div>
      </div>

      <BarraDeAcoes rotulo="Ações de usuários" ajuda="cadastros" grupos={[
          { titulo: 'Planilhas', acoes: [
            { href: '/exportar/usuarios', rotulo: 'Exportar .xlsx', Icone: Download, arquivo: true },
            { href: '/exportar/usuarios&formato=csv', rotulo: 'Exportar .csv', Icone: Download, arquivo: true },
            { href: '/usuarios/importar', rotulo: 'Importar planilha', Icone: Upload },
          ] },
          { titulo: 'Cadastro', acoes: [{ href: '/usuarios/novo', rotulo: 'Cadastrar usuário', Icone: Plus, destaque: true }] }
        ]} />

      <BuscaLista base="/usuarios" q={q} rotulo="Buscar por nome, e-mail ou perfil" mantidos={{ ordem: params.ordem }} />
      {q && <p className="mt-2 text-sm text-slate-700" role="status">{achados.length === 0 ? 'Nenhum usuário encontrado.' : `${achados.length} encontrado(s).`}</p>}

      <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <caption className="sr-only">Usuários do sistema, com perfil, situação e último acesso</caption>
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
            <tr>
              <ColunaOrdenavel base="/usuarios" campo="nome" ordem={ordem} params={{ q: params.q }}>Nome</ColunaOrdenavel>
              <ColunaOrdenavel base="/usuarios" campo="perfil" ordem={ordem} params={{ q: params.q }}>Perfil</ColunaOrdenavel>
              <ColunaOrdenavel base="/usuarios" campo="situacao" ordem={ordem} params={{ q: params.q }}>Situação</ColunaOrdenavel>
              <ColunaOrdenavel base="/usuarios" campo="acesso" ordem={ordem} params={{ q: params.q }}>Último acesso</ColunaOrdenavel>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visiveis.map((u) => (
              <tr key={u.id} className={u.ativo ? '' : 'bg-slate-50 text-slate-600'}>
                <th scope="row" className="px-4 py-3 font-normal">
                  <Link href={`/usuarios/${u.id}`} className="font-semibold text-if-verde-700 underline underline-offset-2 hover:text-if-verde-800">
                    {u.nome}
                  </Link>
                  <span className="block text-slate-600">{u.email}</span>
                </th>
                <td className="px-4 py-3">
                  {NOME_PERFIL[u.role]}
                  {u.leciona && u.role !== 'PROFESSOR' && <span className="ml-1 font-semibold text-docencia-800">+ Docência</span>}
                </td>
                <td className="px-4 py-3">
                  {!u.ativo ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                      <span aria-hidden="true">⏸</span> Desativado
                    </span>
                  ) : u.deveTrocarSenha ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      <span aria-hidden="true">🔑</span> Senha provisória
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-if-verde-50 px-2.5 py-0.5 text-xs font-semibold text-if-verde-800">
                      <span aria-hidden="true">✔</span> Ativo
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">{u.ultimoLoginEm ? dataHora.format(u.ultimoLoginEm) : 'Nunca acessou'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginacao base="/usuarios" pagina={pag} total={achados.length} params={params} />
    </>
  );
}
