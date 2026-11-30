-- CreateTable
CREATE TABLE "NoiteDocente" (
    "id" TEXT NOT NULL,
    "professorId" TEXT NOT NULL,
    "anoLetivo" INTEGER NOT NULL,
    "semestreLetivo" INTEGER NOT NULL,
    "diaSemana" INTEGER NOT NULL,

    CONSTRAINT "NoiteDocente_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "NoiteDocente_unico" ON "NoiteDocente"("professorId", "anoLetivo", "semestreLetivo", "diaSemana");

-- AddForeignKey
ALTER TABLE "NoiteDocente" ADD CONSTRAINT "NoiteDocente_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
