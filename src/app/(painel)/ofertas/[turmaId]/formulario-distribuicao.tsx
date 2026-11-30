'use client';

import { useActionState, useMemo, useState } from 'react';
import { Alerta, BotaoPrimario, Selecao } from '@/components/campo';
import { descreverCarga, somarCarga, type CargaSemanal } from '@/lib/ofertas/carga';
import { PREFIXO_CAMPO } from '@/lib/ofertas/regras';
import { salvarDistribuicao, type EstadoDistribuicao } from '../actions';
import { AvisoAoSair } from '@/components/aviso-ao-sair';

export interface LinhaDistribuicao {
  disciplinaId: string;
  nome: string;
  detalhe: string; // ex.: "C.D · 80h"
  professorId: string; // "" = sem professor
  /** Professor atual desativado: entra como opção só nesta linha, para não ser trocado sem querer. */
  professorInativo?: { id: string; nome: string };
  bloqueioRemocao: boolean;
  semestre: 1 | 2 | null; // null = anual
  cargaHoraria: number;
}

export interface GrupoDistribuicao {
  titulo: string;
  linhas: LinhaDistribuicao[];
}

export type CargaDeOutras = CargaSemanal & { detalhes: string[] };

export function FormularioDistribuicao(props: {
  turmaId: string;
  anoLetivo: number;
  grupos: GrupoDistribuicao[];
  professores: { id: string; nome: string }[];
  outrasCargas: Record<string, CargaDeOutras>;
}) {
  const [estado, acao, enviando] = useActionState<EstadoDistribuicao | undefined, FormData>(salvarDistribuicao, undefined);
  const opcoesBase = [{ valor: '', rotulo: '— Sem professor definido —' }, ...props.professores.map((p) => ({ valor: p.id, rotulo: p.nome }))];
  const linhas = useMemo(() => props.grupos.flatMap((g) => g.linhas), [props.grupos]);
  const [escolhas, setEscolhas] = useState<Record<string, string>>(() => Object.fromEntries(linhas.map((l) => [l.disciplinaId, estado?.valores?.[l.disciplinaId] ?? l.professorId])));
  const [sobre, setSobre] = useState<string | null>(null);
  const [filtro, setFiltro] = useState('');

  // Carga nesta turma, somada ao vivo conforme as escolhas.
  const aqui = useMemo(() => {
    const soma = new Map<string, { semestre: 1 | 2 | null; cargaHoraria: number }[]>();
    for (const l of linhas) {
      const id = escolhas[l.disciplinaId];
      if (id) soma.set(id, [...(soma.get(id) ?? []), { semestre: l.semestre, cargaHoraria: l.cargaHoraria }]);
    }
    return new Map([...soma].map(([id, lista]) => [id, somarCarga(lista)]));
  }, [escolhas, linhas]);

  const visiveis = props.professores.filter((p) => p.nome.toLowerCase().includes(filtro.trim().toLowerCase()));

  return (
    <form action={acao} noValidate>
<AvisoAoSair />
      {estado?.mensagem && (
        <div className="mb-4">
          <Alerta tipo={estado.sucesso ? 'sucesso' : 'erro'}>{estado.mensagem}</Alerta>
        </div>
      )}
      <input type="hidden" name="turmaId" value={props.turmaId} />
      <input type="hidden" name="anoLetivo" value={props.anoLetivo} />

      <div className="grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start">
        <aside aria-labelledby="docentes" className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
          <h2 id="docentes" className="font-semibold text-slate-900">
            Docentes
          </h2>
          <p className="mt-1 text-xs text-slate-700">
            Arraste um docente até a disciplina. A carga é em aulas de 60 min por semana: o que já tem em outras turmas/cursos e o que soma aqui.
          </p>
          <label htmlFor="filtro-docente" className="sr-only">
            Filtrar docentes
          </label>
          <input
            id="filtro-docente"
            type="search"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            placeholder="Filtrar por nome"
            className="mt-2 block min-h-11 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700"
          />
          <ul className="mt-3 space-y-2">
            {visiveis.map((p) => {
              const outras = props.outrasCargas[p.id] ?? { s1: 0, s2: 0, detalhes: [] };
              const nesta = aqui.get(p.id) ?? { s1: 0, s2: 0 };
              const total = { s1: outras.s1 + nesta.s1, s2: outras.s2 + nesta.s2 };
              return (
                <li
                  key={p.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', p.id);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  onDragEnd={() => setSobre(null)}
                  title={outras.detalhes.length ? `Em outras turmas: ${outras.detalhes.join('; ')}` : 'Sem aulas em outras turmas neste ano'}
                  className="cursor-grab select-none rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm active:cursor-grabbing"
                >
                  <span aria-hidden="true">⠿ </span>
                  <span className="font-semibold text-slate-900">{p.nome}</span>
                  <span className="block text-xs text-slate-800">{descreverCarga(total)}</span>
                  <span className="block text-xs text-slate-600">
                    aqui: 1º sem. {nesta.s1} · 2º sem. {nesta.s2} · outras turmas: 1º sem. {outras.s1} · 2º sem. {outras.s2}
                  </span>
                </li>
              );
            })}
            {visiveis.length === 0 && <li className="text-sm text-slate-700">Nenhum docente encontrado.</li>}
          </ul>
        </aside>

        <div className="min-w-0 space-y-6">
          {props.grupos.map((g) => (
            <fieldset key={g.titulo} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <legend className="px-1 text-lg font-semibold text-slate-900">{g.titulo}</legend>
              <div className="mt-2 grid gap-4 xl:grid-cols-2">
                {g.linhas.map((l) => {
                  const opcoes = l.professorInativo ? [...opcoesBase, { valor: l.professorInativo.id, rotulo: `${l.professorInativo.nome} (desativado)` }] : opcoesBase;
                  return (
                    <div
                      key={l.disciplinaId}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setSobre(l.disciplinaId);
                      }}
                      onDragLeave={() => setSobre((s) => (s === l.disciplinaId ? null : s))}
                      onDrop={(e) => {
                        e.preventDefault();
                        const id = e.dataTransfer.getData('text/plain');
                        setSobre(null);
                        if (props.professores.some((p) => p.id === id)) setEscolhas((c) => ({ ...c, [l.disciplinaId]: id }));
                      }}
                      className={`rounded-md border p-3 ${sobre === l.disciplinaId ? 'border-if-verde-700 bg-if-verde-50 outline outline-2 outline-if-verde-700' : 'border-slate-200'}`}
                    >
                      <Selecao
                        id={PREFIXO_CAMPO + l.disciplinaId}
                        rotulo={l.nome}
                        dica={l.bloqueioRemocao ? `${l.detalhe} · já usada na grade` : l.detalhe}
                        opcoes={opcoes}
                        value={escolhas[l.disciplinaId] ?? ''}
                        onChange={(e) => setEscolhas((c) => ({ ...c, [l.disciplinaId]: e.target.value }))}
                        erros={estado?.erros?.[l.disciplinaId] ? [estado.erros[l.disciplinaId]] : undefined}
                      />
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <div className="sm:max-w-xs">
            <BotaoPrimario carregando={enviando}>{enviando ? 'Salvando…' : 'Salvar distribuição'}</BotaoPrimario>
          </div>
        </div>
      </div>
    </form>
  );
}
