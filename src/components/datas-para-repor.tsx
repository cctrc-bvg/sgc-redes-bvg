import { formatarData } from '@/lib/ausencias/regras';
import type { DataCandidata } from '@/lib/reposicao/datas';

const NOME_DIA_CURTO = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** Datas com bloco livre para a turma e o docente até o prazo: o ponto de partida para combinar a reposição. */
export function DatasParaRepor({ datas }: { datas: DataCandidata[] | undefined }) {
  if (datas === undefined) return null;
  if (datas.length === 0) {
    return <p className="mt-2 text-sm font-semibold text-amber-900"><span aria-hidden="true">⚠ </span>Nenhum dia letivo até o prazo tem bloco livre ao mesmo tempo na grade da turma e do docente: será preciso combinar um horário extra.</p>;
  }
  return (
    <div className="mt-2 text-sm text-slate-800">
      <p className="font-semibold">Datas com bloco livre para a turma e o docente (pela grade normal):</p>
      <ul className="mt-1 flex flex-wrap gap-2">
        {datas.map((d) => (
          <li key={d.dataISO} className="rounded-md border border-slate-300 bg-slate-50 px-2 py-1">
            {NOME_DIA_CURTO[new Date(`${d.dataISO}T12:00:00Z`).getUTCDay()]} {formatarData(d.dataISO)} · {d.blocos.join(', ')}
          </li>
        ))}
      </ul>
    </div>
  );
}
