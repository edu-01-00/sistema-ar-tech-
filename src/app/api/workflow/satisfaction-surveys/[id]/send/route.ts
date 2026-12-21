import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";

// Gera o link único de resposta e move a pesquisa para "Aguardando resposta".
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.satisfactionSurvey.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Pesquisa não encontrada.", 404);

    const responseToken = crypto.randomBytes(24).toString("hex");
    const survey = await prisma.satisfactionSurvey.update({
      where: { id: params.id },
      data: { status: "AGUARDANDO_RESPOSTA", responseToken, sentAt: new Date() },
    });

    await writeAuditLog({ userId: session.user.id, action: "SEND", entityType: "SatisfactionSurvey", entityId: survey.id, description: `Link de resposta gerado/enviado para a Pesquisa de Satisfação ${survey.code}.` });

    return NextResponse.json({ survey });
  } catch (error) {
    return handleApiError(error);
  }
}
