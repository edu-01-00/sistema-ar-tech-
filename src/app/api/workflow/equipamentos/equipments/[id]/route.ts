import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { equipmentSchema } from "@/lib/validations/workflow-equipamentos";
import { getStorageDriver, ALLOWED_DOCUMENT_MIME_TYPES, MAX_DOCUMENT_SIZE_BYTES, ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from "@/lib/storage";

// Ficha Vida do Equipamento: dados cadastrais + histórico completo de
// calibrações, verificações intermediárias e manutenções vinculados ao código.
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const equipment = await prisma.equipment.findUnique({
      where: { id: params.id },
      include: {
        calibrations: { orderBy: { calibrationDate: "desc" } },
        verifications: { include: { responsible: { select: { name: true } } }, orderBy: { performedAt: "desc" } },
        maintenances: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!equipment) throw new ApiError("Equipamento não encontrado.", 404);
    return NextResponse.json({ equipment });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_equipamentos.manage");
    const existing = await prisma.equipment.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Equipamento não encontrado.", 404);

    const formData = await request.formData();
    const raw = formData.get("data");
    if (typeof raw !== "string") throw new ApiError("Dados inválidos.", 422);
    const data = parseBody(equipmentSchema, JSON.parse(raw));

    let manualStorageKey = existing.manualStorageKey;
    let manualFileName = existing.manualFileName;
    let manualMimeType = existing.manualMimeType;
    const manual = formData.get("manual");
    if (manual instanceof File && manual.size > 0) {
      if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(manual.type)) throw new ApiError("O manual deve ser um arquivo PDF.", 422);
      if (manual.size > MAX_DOCUMENT_SIZE_BYTES) throw new ApiError("O manual excede o tamanho máximo permitido (20MB).", 422);
      const buffer = Buffer.from(await manual.arrayBuffer());
      manualStorageKey = await getStorageDriver().save({ category: "equipment-manuals", fileName: manual.name, buffer });
      manualFileName = manual.name;
      manualMimeType = manual.type;
    }

    let photoStorageKey = existing.photoStorageKey;
    let photoFileName = existing.photoFileName;
    let photoMimeType = existing.photoMimeType;
    const photo = formData.get("photo");
    if (photo instanceof File && photo.size > 0) {
      if (!ALLOWED_IMAGE_MIME_TYPES.includes(photo.type)) throw new ApiError("A foto deve ser um arquivo JPG ou PNG.", 422);
      if (photo.size > MAX_IMAGE_SIZE_BYTES) throw new ApiError("A foto excede o tamanho máximo permitido (5MB).", 422);
      const buffer = Buffer.from(await photo.arrayBuffer());
      photoStorageKey = await getStorageDriver().save({ category: "equipment-photos", fileName: photo.name, buffer });
      photoFileName = photo.name;
      photoMimeType = photo.type;
    }

    const equipment = await prisma.equipment.update({
      where: { id: existing.id },
      data: {
        code: data.code,
        name: data.name,
        category: data.category,
        manufacturer: data.manufacturer || null,
        model: data.model || null,
        serialNumber: data.serialNumber || null,
        location: data.location,
        measuringRange: data.measuringRange || null,
        resolution: data.resolution || null,
        receivedAt: data.receivedAt || null,
        procedureReference: data.procedureReference || null,
        status: data.status || existing.status,
        manualStorageKey,
        manualFileName,
        manualMimeType,
        photoStorageKey,
        photoFileName,
        photoMimeType,
      },
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "Equipment",
      entityId: equipment.id,
      description: `Equipamento "${equipment.name}" (${equipment.code}) atualizado.`,
    });

    return NextResponse.json({ equipment });
  } catch (error) {
    return handleApiError(error);
  }
}
