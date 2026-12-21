import type { Prisma, PrismaClient } from "@prisma/client";
import { nextSequenceNumber } from "@/lib/services/sequence";

type DbClient = PrismaClient | Prisma.TransactionClient;

// Gera códigos do módulo WorkFlow/SGQ no padrão "<prefixo>-XX/AA" (numeração
// sequencial reiniciada a cada ano, ex: "AUD-01/26"), usando a mesma
// sequência atômica (tabela `sequences`) já usada no resto do sistema.
export async function nextYearlyWorkflowCode(client: DbClient, prefix: string, year: number): Promise<string> {
  const number = await nextSequenceNumber(client, `${prefix}_${year}`);
  return `${prefix}-${String(number).padStart(2, "0")}/${String(year).slice(-2)}`;
}

// Controle de Backups usa um código fixo "BKP-XXXX", sem reinício anual.
export async function nextBackupCode(client: DbClient): Promise<string> {
  const number = await nextSequenceNumber(client, "BKP");
  return `BKP-${String(number).padStart(4, "0")}`;
}
