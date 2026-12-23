import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { satisfactionSurveyResponseSchema } from "@/lib/validations/workflow-sgq";

// Registro manual de resposta (botão "+Registrar Resposta Manual"), para
// quando o cliente responde por telefone/e-mail em vez do link.
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.satisfactionSurvey.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Pesquisa não encontrada.", 404);
    const data = parseBody(satisfactionSurveyResponseSchema, await request.json());
    const { complaintsText, suggestionsText, ...responses } = data;

    const survey = await prisma.satisfactionSurvey.update({
      where: { id: params.id },
      data: { responses, complaintsText: complaintsText || null, suggestionsText: suggestionsText || null, status: "RESPONDIDA", respondedAt: new Date(), updatedById: session.user.id },
    });

    await writeAuditLog({ userId: session.user.id, action: "RESPOND", entityType: "SatisfactionSurvey", entityId: survey.id, description: `Resposta registrada manualmente para a Pesquisa de Satisfação ${survey.code}.` });

    return NextResponse.json({ survey });
  } catch (error) {
    return handleApiError(error);
  }
}
