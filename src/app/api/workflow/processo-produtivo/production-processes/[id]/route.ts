import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { productionProcessCalculationsSchema } from "@/lib/validations/workflow-processo-produtivo";
import { getStorageDriver, ALLOWED_DOCUMENT_MIME_TYPES, MAX_DOCUMENT_SIZE_BYTES } from "@/lib/storage";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const productionProcess = await prisma.productionProcess.findUnique({
      where: { id: params.id },
      include: {
        serviceOrder: {
          include: {
            proposal: { include: { client: true, tests: { include: { test: true } } } },
            fieldCollections: { include: { samples: true } },
          },
        },
        issuedBy: { select: { name: true } },
      },
    });
    if (!productionProcess) throw new ApiError("Processo Produtivo não encontrado.", 404);
    return NextResponse.json({ productionProcess });
  } catch (error) {
    return handleApiError(error);
  }
}

// Dados Brutos e Cálculos (Item 7.5/7.6): preenchimento pode ser feito por
// Técnicos (.collect); a emissão final exige .manage (ver /issue).
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireAnyPermission(["workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const existing = await prisma.productionProcess.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Processo Produtivo não encontrado.", 404);
    if (existing.status === "EMITIDO" || existing.status === "ENTREGUE") {
      throw new ApiError("Este Relatório já foi emitido e não pode mais ser editado — gere uma revisão.", 422);
    }

    const formData = await request.formData();
    const raw = formData.get("data");
    if (typeof raw !== "string") throw new ApiError("Dados inválidos.", 422);
    const data = parseBody(productionProcessCalculationsSchema, JSON.parse(raw));

    let subcontractedReportStorageKey = existing.subcontractedReportStorageKey;
    let subcontractedReportFileName = existing.subcontractedReportFileName;
    let subcontractedReportMimeType = existing.subcontractedReportMimeType;
    const file = formData.get("subcontractedReport");
    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) throw new ApiError("O laudo do subcontratado deve ser um arquivo PDF.", 422);
      if (file.size > MAX_DOCUMENT_SIZE_BYTES) throw new ApiError("O arquivo excede o tamanho máximo permitido (20MB).", 422);
      const buffer = Buffer.from(await file.arrayBuffer());
      subcontractedReportStorageKey = await getStorageDriver().save({ category: "production-process-subcontracted", fileName: file.name, buffer });
      subcontractedReportFileName = file.name;
      subcontractedReportMimeType = file.type;
    }

    const productionProcess = await prisma.productionProcess.update({
      where: { id: existing.id },
      data: {
        resultsData: data.resultsData ?? undefined,
        calculationsNotes: data.calculationsNotes || null,
        subcontractedResultsNotes: data.subcontractedResultsNotes || null,
        subcontractedReportStorageKey,
        subcontractedReportFileName,
        subcontractedReportMimeType,
        status: existing.status === "EM_ANDAMENTO" ? "AGUARDANDO_APROVACAO" : existing.status,
      },
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "ProductionProcess",
      entityId: productionProcess.id,
      description: `Dados/cálculos do Processo Produtivo ${productionProcess.code} atualizados.`,
    });

    return NextResponse.json({ productionProcess });
  } catch (error) {
    return handleApiError(error);
  }
}
