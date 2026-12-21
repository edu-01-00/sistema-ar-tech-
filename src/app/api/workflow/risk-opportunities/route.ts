import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { riskOpportunitySchema } from "@/lib/validations/workflow-sgq";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const area = request.nextUrl.searchParams.get("area")?.trim();
    const risks = await prisma.riskOpportunity.findMany({
      where: area ? { area: area as never } : {},
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ risks });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(riskOpportunitySchema, await request.json());
    const year = new Date().getFullYear();

    const risk = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "RO", year);
      return tx.riskOpportunity.create({
        data: {
          code,
          type: data.type,
          area: data.area,
          process: data.process || null,
          description: data.description,
          probability: data.probability,
          impact: data.impact,
          actionPlan: data.actionPlan ?? [],
          createdById: session.user.id,
        },
      });
    });

    await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "RiskOpportunity", entityId: risk.id, description: `${data.type === "RISCO" ? "Risco" : "Oportunidade"} ${risk.code} mapeado.` });

    return NextResponse.json({ risk }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
