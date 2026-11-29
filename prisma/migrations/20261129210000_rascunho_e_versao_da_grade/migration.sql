-- Rascunho automático e versões salvas da grade de cada turma. Aditivo.
CREATE TABLE "RascunhoGrade" (
    "id" TEXT NOT NULL,
    "turmaId" TEXT NOT NULL,
    "anoLetivo" INTEGER NOT NULL,
    "semestreLetivo" INTEGER NOT NULL,
    "autorId" TEXT,
    "dados" JSONB NOT NULL,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RascunhoGrade_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RascunhoGrade_unico" ON "RascunhoGrade"("turmaId", "anoLetivo", "semestreLetivo");

CREATE TABLE "VersaoGrade" (
    "id" TEXT NOT NULL,
    "turmaId" TEXT NOT NULL,
    "anoLetivo" INTEGER NOT NULL,
    "semestreLetivo" INTEGER NOT NULL,
    "numero" INTEGER NOT NULL,
    "autorId" TEXT,
    "dados" JSONB NOT NULL,
    "aulas" INTEGER NOT NULL,
    "resumo" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VersaoGrade_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "VersaoGrade_unico" ON "VersaoGrade"("turmaId", "anoLetivo", "semestreLetivo", "numero");

ALTER TABLE "RascunhoGrade" ADD CONSTRAINT "RascunhoGrade_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RascunhoGrade" ADD CONSTRAINT "RascunhoGrade_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "VersaoGrade" ADD CONSTRAINT "VersaoGrade_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VersaoGrade" ADD CONSTRAINT "VersaoGrade_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
