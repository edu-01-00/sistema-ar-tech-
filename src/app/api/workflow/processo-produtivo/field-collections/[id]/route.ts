import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { fieldCollectionSchema } from "@/lib/validations/workflow-processo-produtivo";
import { getStorageDriver, ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from "@/lib/storage";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const fieldCollection = await prisma.fieldCollection.findUnique({
      where: { id: params.id },
      include: {
        serviceOrder: { include: { proposal: { include: { client: true } } } },
        technician: { select: { id: true, name: true } },
        samples: { include: { test: { select: { name: true } } }, orderBy: { code: "asc" } },
      },
    });
    if (!fieldCollection) throw new ApiError("Ficha de Campo não encontrada.", 404);
    return NextResponse.json({ fieldCollection });
  } catch (error) {
    return handleApiError(error);
  }
}

// Preenchimento da Ficha de Campo (Item 7.3): campos dinâmicos por matriz,
// observações de Ringelmann (com foto opcional por observação) e Declaração
// de Consumo de Combustível assinada digitalmente (Item 7.3.g).
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireAnyPermission(["workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const existing = await prisma.fieldCollection.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Ficha de Campo não encontrada.", 404);

    const formData = await request.formData();
    const raw = formData.get("data");
    if (typeof raw !== "string") throw new ApiError("Dados inválidos.", 422);
    const data = parseBody(fieldCollectionSchema, JSON.parse(raw));

    const observations = [...data.ringelmannObservations];
    for (let i = 0; i < observations.length; i++) {
      const file = formData.get(`ringelmannPhoto_${i}`);
      if (file instanceof File && file.size > 0) {
        if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) throw new ApiError("A foto do Ringelmann deve ser um arquivo JPG ou PNG.", 422);
        if (file.size > MAX_IMAGE_SIZE_BYTES) throw new ApiError("A foto do Ringelmann excede o tamanho máximo permitido (5MB).", 422);
        const buffer = Buffer.from(await file.arrayBuffer());
        const storageKey = await getStorageDriver().save({ category: "field-collection-ringelmann", fileName: file.name, buffer });
        observations[i] = { ...observations[i], photoStorageKey: storageKey, photoFileName: file.name, photoMimeType: file.type };
      }
    }

    const fieldCollection = await prisma.fieldCollection.update({
      where: { id: existing.id },
      data: {
        collectionPointId: data.collectionPointId || null,
        pointLabel: data.pointLabel,
        scheduledAt: data.scheduledAt,
        technicianId: data.technicianId || null,
        equipmentIds: data.equipmentIds,
        fieldData: data.fieldData ?? undefined,
        ringelmannObservations: observations,
        deviations: data.deviations || null,
        gpsLatitude: data.gpsLatitude || null,
        gpsLongitude: data.gpsLongitude || null,
        fuelType: data.fuelType || null,
        fuelConsumptionRate: data.fuelConsumptionRate || null,
        operationalLoadPercent: data.operationalLoadPercent || null,
        declarantName: data.declarantName || null,
        declarantRole: data.declarantRole || null,
        signatureDataUrl: data.signatureDataUrl || null,
      },
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "FieldCollection",
      entityId: fieldCollection.id,
      description: `Ficha de Campo ${fieldCollection.code} atualizada.`,
    });

    return NextResponse.json({ fieldCollection });
  } catch (error) {
    return handleApiError(error);
  }
}
