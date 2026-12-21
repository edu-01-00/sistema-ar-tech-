import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { proficiencyReportSchema } from "@/lib/validations/workflow-sgq";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const reports = await prisma.proficiencyReport.findMany({
      where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { parameter: { contains: q, mode: "insensitive" as const } }] } : {},
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ reports });
  } catch (error) {
    return handleApiError(error);
  }
}

// Quando a avaliação é Insatisfatório, abre automaticamente um Trabalho Não
// Conforme vinculado — gatilho exigido pela especificação do SGQ.
export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(proficiencyReportSchema, await request.json());
    const year = new Date().getFullYear();

    const { report, nonConformingWork } = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "EP", year);
      const createdReport = await tx.proficiencyReport.create({
        data: {
          code,
          round: data.round || null,
          provider: data.provider || null,
          matrix: data.matrix,
          parameter: data.parameter,
          method: data.method || null,
          labCode: data.labCode || null,
          assignedValue: data.assignedValue ?? null,
          labResult: data.labResult ?? null,
          zScore: data.zScore ?? null,
          enIndex: data.enIndex ?? null,
          evaluation: data.evaluation,
          action: data.action || null,
          createdById: session.user.id,
        },
      });

      let createdTnc = null;
      if (data.evaluation === "INSATISFATORIO") {
        const tncCode = await nextYearlyWorkflowCode(tx, "TNC", year);
        createdTnc = await tx.nonConformingWork.create({
          data: {
            code: tncCode,
            year,
            identifiedAt: new Date(),
            sector: "Laboratório",
            origin: "ENSAIO_PROFICIENCIA",
            affectedReference: createdReport.code,
            description: `Resultado insatisfatório no Ensaio de Proficiência ${createdReport.code} (${createdReport.parameter}).`,
            createdById: session.user.id,
          },
        });
      }
      return { report: createdReport, nonConformingWork: createdTnc };
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "CREATE",
      entityType: "ProficiencyReport",
      entityId: report.id,
      description: `Relatório de Ensaio de Proficiência ${report.code} cadastrado (${data.evaluation}).`,
    });
    if (nonConformingWork) {
      await writeAuditLog({
        userId: session.user.id,
        action: "CREATE",
        entityType: "NonConformingWork",
        entityId: nonConformingWork.id,
        description: `Trabalho Não Conforme ${nonConformingWork.code} aberto automaticamente a partir do Ensaio de Proficiência ${report.code}.`,
      });
    }

    return NextResponse.json({ report, nonConformingWork }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
