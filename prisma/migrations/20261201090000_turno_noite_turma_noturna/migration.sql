-- Turno da noite (blocos A–D noturnos, criados pelo seed) e turma noturna.
ALTER TYPE "Turno" ADD VALUE 'NOITE';

ALTER TABLE "Turma" ADD COLUMN "noturna" BOOLEAN NOT NULL DEFAULT false;

-- As noites do docente passam a ser deduzidas da grade das turmas noturnas: o campo manual sai.
DROP TABLE "NoiteDocente";
