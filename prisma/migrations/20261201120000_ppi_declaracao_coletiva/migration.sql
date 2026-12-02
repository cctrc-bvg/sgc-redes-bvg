-- CreateEnum
CREATE TYPE "StatusDeclaracaoPpi" AS ENUM ('PENDENTE', 'APROVADA', 'ANULADA');

-- CreateTable
CREATE TABLE "PpiDeclaracaoColetiva" (
    "id" TEXT NOT NULL,
    "turmaNome" TEXT NOT NULL,
    "regraId" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "dataRealizacao" TIMESTAMP(3) NOT NULL,
    "quantidade" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "referencia" TEXT,
    "responsavelId" TEXT NOT NULL,
    "status" "StatusDeclaracaoPpi" NOT NULL DEFAULT 'PENDENTE',
    "aprovadoPorId" TEXT,
    "motivoAnulacao" TEXT,
    "excluidos" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PpiDeclaracaoColetiva_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "PpiAtividade" ADD COLUMN "declaracaoId" TEXT;

-- CreateIndex
CREATE INDEX "PpiDeclaracaoColetiva_turmaNome_status_idx" ON "PpiDeclaracaoColetiva"("turmaNome", "status");

-- AddForeignKey
ALTER TABLE "PpiDeclaracaoColetiva" ADD CONSTRAINT "PpiDeclaracaoColetiva_regraId_fkey" FOREIGN KEY ("regraId") REFERENCES "PpiRegraCategoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PpiDeclaracaoColetiva" ADD CONSTRAINT "PpiDeclaracaoColetiva_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PpiDeclaracaoColetiva" ADD CONSTRAINT "PpiDeclaracaoColetiva_aprovadoPorId_fkey" FOREIGN KEY ("aprovadoPorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PpiAtividade" ADD CONSTRAINT "PpiAtividade_declaracaoId_fkey" FOREIGN KEY ("declaracaoId") REFERENCES "PpiDeclaracaoColetiva"("id") ON DELETE CASCADE ON UPDATE CASCADE;
