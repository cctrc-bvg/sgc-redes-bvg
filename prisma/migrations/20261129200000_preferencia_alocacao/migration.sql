-- Preferência de dias de alocação do docente, informada em períodos abertos pela Coordenação. Aditivo.
CREATE TABLE "JanelaPreferencia" (
    "id" TEXT NOT NULL,
    "anoLetivo" INTEGER NOT NULL,
    "semestreLetivo" INTEGER NOT NULL,
    "extraordinaria" BOOLEAN NOT NULL DEFAULT false,
    "inicio" DATE NOT NULL,
    "fim" DATE NOT NULL,
    "todos" BOOLEAN NOT NULL DEFAULT true,
    "observacao" TEXT,
    "encerradaEm" TIMESTAMP(3),
    "criadaPorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JanelaPreferencia_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "JanelaPreferenciaDocente" (
    "janelaId" TEXT NOT NULL,
    "professorId" TEXT NOT NULL,

    CONSTRAINT "JanelaPreferenciaDocente_pkey" PRIMARY KEY ("janelaId","professorId")
);

CREATE TABLE "PreferenciaAlocacao" (
    "id" TEXT NOT NULL,
    "professorId" TEXT NOT NULL,
    "anoLetivo" INTEGER NOT NULL,
    "semestreLetivo" INTEGER NOT NULL,
    "dias" INTEGER[],
    "observacao" TEXT,
    "atualizadaEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PreferenciaAlocacao_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PreferenciaAlocacao_unico" ON "PreferenciaAlocacao"("professorId", "anoLetivo", "semestreLetivo");

ALTER TABLE "JanelaPreferenciaDocente" ADD CONSTRAINT "JanelaPreferenciaDocente_janelaId_fkey" FOREIGN KEY ("janelaId") REFERENCES "JanelaPreferencia"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JanelaPreferenciaDocente" ADD CONSTRAINT "JanelaPreferenciaDocente_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PreferenciaAlocacao" ADD CONSTRAINT "PreferenciaAlocacao_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
