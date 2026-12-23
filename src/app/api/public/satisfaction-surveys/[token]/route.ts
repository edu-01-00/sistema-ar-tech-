import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { satisfactionSurveyResponseSchema } from "@/lib/validations/workflow-sgq";

// Rota pública (sem sessão): usada pelo link único enviado ao cliente para
// responder a Pesquisa de Satisfação. Protegida apenas pelo token aleatório.
export async function GET(_request: Request, { params }: { params: { token: string } }) {
  try {
    const survey = await prisma.satisfactionSurvey.findUnique({
      where: { responseToken: params.token },
      include: { client: { select: { corporateName: true, tradeName: true } } },
    });
    if (!survey) throw new ApiError("Link inválido ou expirado.", 404);
    return NextResponse.json({
      survey: { code: survey.code, status: survey.status, clientName: survey.client.tradeName || survey.client.corporateName },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest, { params }: { params: { token: string } }) {
  try {
    const existing = await prisma.satisfactionSurvey.findUnique({ where: { responseToken: params.token } });
    if (!existing) throw new ApiError("Link inválido ou expirado.", 404);
    if (existing.status === "RESPONDIDA") throw new ApiError("Esta pesquisa já foi respondida.", 409);
    const data = parseBody(satisfactionSurveyResponseSchema, await request.json());
    const { complaintsText, suggestionsText, ...responses } = data;

    const survey = await prisma.satisfactionSurvey.update({
      where: { id: existing.id },
      data: { responses, complaintsText: complaintsText || null, suggestionsText: suggestionsText || null, status: "RESPONDIDA", respondedAt: new Date() },
    });

    await writeAuditLog({ userId: null, action: "RESPOND", entityType: "SatisfactionSurvey", entityId: survey.id, description: `Pesquisa de Satisfação ${survey.code} respondida pelo cliente.` });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
