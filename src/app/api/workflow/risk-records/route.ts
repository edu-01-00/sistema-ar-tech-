import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { riskRecordSchema } from "@/lib/validations/workflow-sgq";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";
import { gutRiskLevel } from "@/lib/format";

export async function GET() {
  try {
    await requirePermission("workflow_sgq.view");
    const risks = await prisma.riskRecord.findMany({ orderBy: { createdAt: "asc" } });
    return NextResponse.json({ risks });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(riskRecordSchema, await request.json());
    const year = new Date().getFullYear();
    const gutTotal = data.gravity * data.urgency * data.tendency;

    const risk = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "RSC", year);
      return tx.riskRecord.create({
        data: {
          code,
          event: data.event,
          cause: data.cause || null,
          gravity: data.gravity,
          urgency: data.urgency,
          tendency: data.tendency,
          gutTotal,
          riskLevel: gutRiskLevel(gutTotal),
          mitigationAction: data.mitigationAction || null,
          responsibleId: data.responsibleId || null,
          deadline: data.deadline ? new Date(data.deadline) : null,
          status: data.status || "NAO_INICIADO",
          effectivenessMethod: data.effectivenessMethod || null,
          effectivenessResult: data.effectivenessResult || null,
          createdById: session.user.id,
          updatedById: session.user.id,
        },
      });
    });

    await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "RiskRecord", entityId: risk.id, description: `Risco ${risk.code} mapeado.` });

    return NextResponse.json({ risk }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
