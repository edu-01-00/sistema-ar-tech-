import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { auditReportSchema } from "@/lib/validations/workflow-sgq";

// Editar o relatório depois de aprovado exige nova aprovação (zera
// approvedAt/approvedById e incrementa a revisão), conforme exigido no
// documento de especificação ("revisão ao editar após aprovação").
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const program = await prisma.auditProgram.findUnique({ where: { id: params.id }, include: { report: true } });
    if (!program) throw new ApiError("Auditoria não encontrada.", 404);
    const data = parseBody(auditReportSchema, await request.json());

    const wasApproved = Boolean(program.report?.approvedAt);

    const report = await prisma.$transaction(async (tx) => {
      if (wasApproved && program.report) {
        // Preserva a versão aprovada anterior como revisão obsoleta antes de sobrescrever.
        await tx.auditReportRevision.create({
          data: {
            auditReportId: program.report.id,
            revision: program.report.revision,
            findings: program.report.findings ?? [],
            summary: program.report.summary,
            approvedById: program.report.approvedById,
            approvedAt: program.report.approvedAt,
            createdById: session.user.id,
          },
        });
      }
      return tx.auditReport.upsert({
        where: { auditProgramId: program.id },
        create: {
          auditProgramId: program.id,
          findings: data.findings ?? [],
          summary: data.summary || null,
          createdById: session.user.id,
        },
        update: {
          findings: data.findings ?? [],
          summary: data.summary || null,
          ...(wasApproved ? { approvedAt: null, approvedById: null, revision: { increment: 1 } } : {}),
        },
      });
    });

    await prisma.auditProgram.update({ where: { id: program.id }, data: { updatedById: session.user.id } });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "AuditReport",
      entityId: report.id,
      description: `Relatório de Auditoria ${program.code} ${wasApproved ? "revisado (nova aprovação necessária; versão anterior preservada como obsoleta)" : "atualizado"}.`,
    });

    return NextResponse.json({ report });
  } catch (error) {
    return handleApiError(error);
  }
}
