-- Decisão da Coordenação sobre a preferência de dias do docente (acatar ou não). Aditivo.
ALTER TABLE "PreferenciaAlocacao" ADD COLUMN "decisao" TEXT NOT NULL DEFAULT 'PENDENTE';
ALTER TABLE "PreferenciaAlocacao" ADD COLUMN "decididaEm" TIMESTAMP(3);
ALTER TABLE "PreferenciaAlocacao" ADD COLUMN "decididaPorId" TEXT;
ALTER TABLE "PreferenciaAlocacao" ADD COLUMN "justificativa" TEXT;
