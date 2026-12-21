import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { concludeFieldCollectionSchema } from "@/lib/validations/workflow-processo-produtivo";
import { generateSamplesForFieldCollection } from "@/lib/services/processo-produtivo-service";

// Conclui a Ficha de Campo e gera automaticamente a Recepção de Amostras
// (Item 7.4) para os parâmetros marcados como Local = Laboratório nesta OS.
// Parâmetros marcados como Local = Campo não geram amostra/etiqueta.
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireAnyPermission(["workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const data = parseBody(concludeFieldCollectionSchema, await request.json().catch(() => ({})));

    const fieldCollection = await prisma.fieldCollection.findUnique({ where: { id: params.id }, include: { serviceOrder: true } });
    if (!fieldCollection) throw new ApiError("Ficha de Campo não encontrada.", 404);
    if (fieldCollection.status === "CONCLUIDA") throw new ApiError("Esta Ficha de Campo já foi concluída.", 422);

    const { updated, samples } = await prisma.$transaction(async (tx) => {
      const updatedFieldCollection = await tx.fieldCollection.update({
        where: { id: fieldCollection.id },
        data: { status: "CONCLUIDA", performedAt: data.performedAt || new Date() },
      });
      const createdSamples = await generateSamplesForFieldCollection(tx, updatedFieldCollection, fieldCollection.serviceOrder, fieldCollection.serviceOrder.year);
      return { updated: updatedFieldCollection, samples: createdSamples };
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "STATUS_CHANGE",
      entityType: "FieldCollection",
      entityId: updated.id,
      description: `Ficha de Campo ${updated.code} concluída. ${samples.length} amostra(s) geradas para Recepção.`,
    });

    return NextResponse.json({ fieldCollection: updated, samples });
  } catch (error) {
    return handleApiError(error);
  }
}
