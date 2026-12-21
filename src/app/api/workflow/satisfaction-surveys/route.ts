import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { satisfactionSurveySchema } from "@/lib/validations/workflow-sgq";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const surveys = await prisma.satisfactionSurvey.findMany({
      where: q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { client: { corporateName: { contains: q, mode: "insensitive" as const } } }] } : {},
      include: { client: { select: { corporateName: true, tradeName: true } }, proposal: { select: { code: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ surveys });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(satisfactionSurveySchema, await request.json());
    const year = new Date().getFullYear();

    const survey = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "PS", year);
      return tx.satisfactionSurvey.create({
        data: { code, clientId: data.clientId, proposalId: data.proposalId || null, createdById: session.user.id },
        include: { client: { select: { corporateName: true } } },
      });
    });

    await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "SatisfactionSurvey", entityId: survey.id, description: `Pesquisa de Satisfação ${survey.code} criada para ${survey.client.corporateName}.` });

    return NextResponse.json({ survey }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
