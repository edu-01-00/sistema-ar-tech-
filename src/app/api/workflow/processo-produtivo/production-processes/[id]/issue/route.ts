import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { productionProcessIssueSchema } from "@/lib/validations/workflow-processo-produtivo";

// Fluxo de Emissão, Assinatura e Envio ao Cliente (Item 7.8): somente
// Gerente Técnico, Gerente da Qualidade ou Gerente do Laboratório
// (workflow_processo_produtivo.manage) podem aprovar/assinar o Relatório
// Final, mediante bloco obrigatório de Controle de Qualidade interno.
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_processo_produtivo.manage");
    const data = parseBody(productionProcessIssueSchema, await request.json());

    const existing = await prisma.productionProcess.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Processo Produtivo não encontrado.", 404);
    if (existing.status === "EMITIDO" || existing.status === "ENTREGUE") {
      throw new ApiError("Este Relatório já foi emitido.", 422);
    }
    if (!data.cqBlankOk || !data.cqLeakTestOk || !data.cqSpanOk || !data.cqAcousticVerificationOk || !data.cqDuplicateOk) {
      throw new ApiError("Todos os itens do Controle de Qualidade interno devem estar conformes antes de liberar o laudo.", 422);
    }

    const productionProcess = await prisma.productionProcess.update({
      where: { id: existing.id },
      data: {
        status: "EMITIDO",
        cqBlankOk: data.cqBlankOk,
        cqLeakTestOk: data.cqLeakTestOk,
        cqSpanOk: data.cqSpanOk,
        cqAcousticVerificationOk: data.cqAcousticVerificationOk,
        cqDuplicateOk: data.cqDuplicateOk,
        cqNotes: data.cqNotes || null,
        conformityDeclaration: data.conformityDeclaration || null,
        issuedById: session.user.id,
        issuedAt: new Date(),
      },
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "STATUS_CHANGE",
      entityType: "ProductionProcess",
      entityId: productionProcess.id,
      description: `Relatório Final ${productionProcess.code} emitido e assinado.`,
    });

    return NextResponse.json({ productionProcess });
  } catch (error) {
    return handleApiError(error);
  }
}
