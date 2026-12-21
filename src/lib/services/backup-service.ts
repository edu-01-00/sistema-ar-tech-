import { prisma } from "@/lib/prisma";
import { getStorageDriver } from "@/lib/storage";
import { nextBackupCode } from "@/lib/services/workflow-codes";
import { writeAuditLog } from "@/lib/audit";

// Gera um snapshot JSON das principais tabelas de cadastro do sistema e
// grava no armazenamento configurado (local em dev, Vercel Blob em
// produção). Usado tanto pelo botão "Realizar Backup Agora" quanto pela
// rotina automática (Vercel Cron, ver /api/cron/workflow-backup).
export async function runBackup(shift: "AUTOMATICO_12H" | "AUTOMATICO_16H" | "MANUAL", triggeredById: string | null): Promise<{ id: string; code: string; status: string }> {
  const code = await nextBackupCode(prisma);
  try {
    const [companies, clients, employees, tests, legislations, proposals, users] = await Promise.all([
      prisma.company.findMany(),
      prisma.client.findMany(),
      prisma.employee.findMany(),
      prisma.test.findMany(),
      prisma.legislation.findMany(),
      prisma.proposal.findMany(),
      prisma.user.findMany({ select: { id: true, name: true, email: true, roleId: true, active: true } }),
    ]);

    const snapshot = { generatedAt: new Date().toISOString(), companies, clients, employees, tests, legislations, proposals, users };
    const buffer = Buffer.from(JSON.stringify(snapshot, null, 2));
    const fileName = `${code}.json`;
    const storageKey = await getStorageDriver().save({ category: "backups", fileName, buffer });

    const log = await prisma.backupLog.create({
      data: { code, shift, scope: "Cadastros principais (empresa, clientes, funcionários, ensaios, legislações, propostas, usuários)", status: "CONCLUIDO", storageKey, fileName, triggeredById },
    });
    await writeAuditLog({ userId: triggeredById, action: "CREATE", entityType: "BackupLog", entityId: log.id, description: `Backup ${log.code} realizado com sucesso (${shift}).` });
    return log;
  } catch (error) {
    const log = await prisma.backupLog.create({
      data: { code, shift, status: "FALHA", errorMessage: error instanceof Error ? error.message : "Erro desconhecido", triggeredById },
    });
    await writeAuditLog({ userId: triggeredById, action: "CREATE", entityType: "BackupLog", entityId: log.id, description: `Falha ao realizar o backup ${log.code}.` });
    return log;
  }
}
