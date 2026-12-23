import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { correctiveActionSchema } from "@/lib/validations/workflow-sgq";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const year = request.nextUrl.searchParams.get("year");
    const status = request.nextUrl.searchParams.get("status")?.trim();
    const actions = await prisma.correctiveAction.findMany({
      where: { ...(year ? { year: Number(year) } : {}), ...(status ? { status: status as never } : {}) },
      include: {
        nonConformingWork: { select: { code: true } },
        complaint: { select: { code: true } },
        proficiencyReport: { select: { code: true } },
        closedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ actions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(correctiveActionSchema, await request.json());
    const year = data.openedAt.getFullYear();

    const action = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "AC", year);
      return tx.correctiveAction.create({
        data: {
          code,
          year,
          origin: data.origin,
          externalReference: data.externalReference || null,
          nonConformingWorkId: data.nonConformingWorkId || null,
          complaintId: data.complaintId || null,
          proficiencyReportId: data.proficiencyReportId || null,
          openedAt: data.openedAt,
          description: data.description,
          createdById: session.user.id,
          updatedById: session.user.id,
        },
      });
    });

    await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "CorrectiveAction", entityId: action.id, description: `Ação Corretiva ${action.code} aberta.` });

    return NextResponse.json({ action }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
