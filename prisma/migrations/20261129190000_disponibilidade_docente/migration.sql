-- Dias no campus e indisponibilidades de horário do docente. Aditivo.
CREATE TABLE "DiaNoCampus" (
    "id" TEXT NOT NULL,
    "professorId" TEXT NOT NULL,
    "anoLetivo" INTEGER NOT NULL,
    "semestreLetivo" INTEGER NOT NULL,
    "diaSemana" INTEGER NOT NULL,

    CONSTRAINT "DiaNoCampus_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DiaNoCampus_unico" ON "DiaNoCampus"("professorId", "anoLetivo", "semestreLetivo", "diaSemana");

ALTER TABLE "DiaNoCampus" ADD CONSTRAINT "DiaNoCampus_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "IndisponibilidadeDocente" (
    "id" TEXT NOT NULL,
    "professorId" TEXT NOT NULL,
    "anoLetivo" INTEGER NOT NULL,
    "semestreLetivo" INTEGER NOT NULL,
    "diaSemana" INTEGER NOT NULL,
    "blocoId" TEXT NOT NULL,
    "motivo" TEXT,

    CONSTRAINT "IndisponibilidadeDocente_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "IndisponibilidadeDocente_unico" ON "IndisponibilidadeDocente"("professorId", "anoLetivo", "semestreLetivo", "diaSemana", "blocoId");

ALTER TABLE "IndisponibilidadeDocente" ADD CONSTRAINT "IndisponibilidadeDocente_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "IndisponibilidadeDocente" ADD CONSTRAINT "IndisponibilidadeDocente_blocoId_fkey" FOREIGN KEY ("blocoId") REFERENCES "BlocoHorario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
