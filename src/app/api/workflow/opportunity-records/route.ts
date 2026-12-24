import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { opportunityRecordSchema } from "@/lib/validations/workflow-sgq";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";
import { opportunityPriority } from "@/lib/format";

export async function GET() {
  try {
    await requirePermission("workflow_sgq.view");
    const opportunities = await prisma.opportunityRecord.findMany({ orderBy: { createdAt: "asc" } });
    return NextResponse.json({ opportunities });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(opportunityRecordSchema, await request.json());
    const year = new Date().getFullYear();
    const score = data.technicalViability + data.financialViability + data.sgImpact;

    const opportunity = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "OPT", year);
      return tx.opportunityRecord.create({
        data: {
          code,
          title: data.title,
          expectedGain: data.expectedGain || null,
          implementationPlan: data.implementationPlan || null,
          actionPlanDetail: data.actionPlanDetail || null,
          technicalViability: data.technicalViability,
          financialViability: data.financialViability,
          sgImpact: data.sgImpact,
          score,
          priority: opportunityPriority(score),
          responsibleId: data.responsibleId || null,
          status: data.status || "NAO_INICIADO",
          createdById: session.user.id,
          updatedById: session.user.id,
        },
      });
    });

    await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "OpportunityRecord", entityId: opportunity.id, description: `Oportunidade ${opportunity.code} mapeada.` });

    return NextResponse.json({ opportunity }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
