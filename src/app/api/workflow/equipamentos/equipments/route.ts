import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { equipmentSchema } from "@/lib/validations/workflow-equipamentos";
import { getStorageDriver, ALLOWED_DOCUMENT_MIME_TYPES, MAX_DOCUMENT_SIZE_BYTES, ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from "@/lib/storage";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const equipments = await prisma.equipment.findMany({
      where: q
        ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { name: { contains: q, mode: "insensitive" as const } }] }
        : {},
      orderBy: { code: "asc" },
    });
    return NextResponse.json({ equipments });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_equipamentos.manage");
    const formData = await request.formData();
    const raw = formData.get("data");
    if (typeof raw !== "string") throw new ApiError("Dados inválidos.", 422);
    const data = parseBody(equipmentSchema, JSON.parse(raw));

    let manualStorageKey: string | null = null;
    let manualFileName: string | null = null;
    let manualMimeType: string | null = null;
    const manual = formData.get("manual");
    if (manual instanceof File && manual.size > 0) {
      if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(manual.type)) throw new ApiError("O manual deve ser um arquivo PDF.", 422);
      if (manual.size > MAX_DOCUMENT_SIZE_BYTES) throw new ApiError("O manual excede o tamanho máximo permitido (20MB).", 422);
      const buffer = Buffer.from(await manual.arrayBuffer());
      manualStorageKey = await getStorageDriver().save({ category: "equipment-manuals", fileName: manual.name, buffer });
      manualFileName = manual.name;
      manualMimeType = manual.type;
    }

    let photoStorageKey: string | null = null;
    let photoFileName: string | null = null;
    let photoMimeType: string | null = null;
    const photo = formData.get("photo");
    if (photo instanceof File && photo.size > 0) {
      if (!ALLOWED_IMAGE_MIME_TYPES.includes(photo.type)) throw new ApiError("A foto deve ser um arquivo JPG ou PNG.", 422);
      if (photo.size > MAX_IMAGE_SIZE_BYTES) throw new ApiError("A foto excede o tamanho máximo permitido (5MB).", 422);
      const buffer = Buffer.from(await photo.arrayBuffer());
      photoStorageKey = await getStorageDriver().save({ category: "equipment-photos", fileName: photo.name, buffer });
      photoFileName = photo.name;
      photoMimeType = photo.type;
    }

    const equipment = await prisma.equipment.create({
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
        status: data.status || "EM_USO",
        manualStorageKey,
        manualFileName,
        manualMimeType,
        photoStorageKey,
        photoFileName,
        photoMimeType,
        createdById: session.user.id,
      },
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "CREATE",
      entityType: "Equipment",
      entityId: equipment.id,
      description: `Equipamento "${equipment.name}" (${equipment.code}) cadastrado.`,
    });

    return NextResponse.json({ equipment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
