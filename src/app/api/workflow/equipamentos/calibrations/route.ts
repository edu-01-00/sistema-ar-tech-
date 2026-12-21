import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { equipmentCalibrationSchema } from "@/lib/validations/workflow-equipamentos";
import { getStorageDriver, ALLOWED_DOCUMENT_MIME_TYPES, MAX_DOCUMENT_SIZE_BYTES } from "@/lib/storage";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const equipmentId = request.nextUrl.searchParams.get("equipmentId")?.trim();
    const calibrations = await prisma.equipmentCalibration.findMany({
      where: {
        ...(equipmentId ? { equipmentId } : {}),
        ...(q
          ? { OR: [{ certificateNumber: { contains: q, mode: "insensitive" as const } }, { equipment: { code: { contains: q, mode: "insensitive" as const } } }] }
          : {}),
      },
      include: { equipment: { select: { code: true, name: true } } },
      orderBy: { calibrationDate: "desc" },
    });
    return NextResponse.json({ calibrations });
  } catch (error) {
    return handleApiError(error);
  }
}

// Registro de calibração com análise crítica do certificado. Se o parecer
// for "Reprovado — Interditar", o equipamento é automaticamente bloqueado
// (status Fora de Uso); se aprovado, o equipamento é liberado e a próxima
// data de calibração é atualizada no cadastro (Item 6.4.9).
export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_equipamentos.manage");
    const formData = await request.formData();
    const raw = formData.get("data");
    if (typeof raw !== "string") throw new ApiError("Dados inválidos.", 422);
    const data = parseBody(equipmentCalibrationSchema, JSON.parse(raw));

    const equipment = await prisma.equipment.findUnique({ where: { id: data.equipmentId } });
    if (!equipment) throw new ApiError("Equipamento não encontrado.", 404);

    let certificateStorageKey: string | null = null;
    let certificateFileName: string | null = null;
    let certificateMimeType: string | null = null;
    const file = formData.get("file");
    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) throw new ApiError("O certificado deve ser um arquivo PDF.", 422);
      if (file.size > MAX_DOCUMENT_SIZE_BYTES) throw new ApiError("O certificado excede o tamanho máximo permitido (20MB).", 422);
      const buffer = Buffer.from(await file.arrayBuffer());
      certificateStorageKey = await getStorageDriver().save({ category: "equipment-certificates", fileName: file.name, buffer });
      certificateFileName = file.name;
      certificateMimeType = file.type;
    }

    const nextCalibrationAt = new Date(data.calibrationDate);
    nextCalibrationAt.setMonth(nextCalibrationAt.getMonth() + data.frequencyMonths);

    const { calibration, newEquipmentStatus } = await prisma.$transaction(async (tx) => {
      const createdCalibration = await tx.equipmentCalibration.create({
        data: {
          equipmentId: equipment.id,
          certificateNumber: data.certificateNumber,
          calibratingLab: data.calibratingLab,
          accreditedRbc: data.accreditedRbc,
          calibrationDate: data.calibrationDate,
          frequencyMonths: data.frequencyMonths,
          nextCalibrationAt,
          ema: data.ema || null,
          maxErrorFound: data.maxErrorFound || null,
          correctionFactorApplicable: data.correctionFactorApplicable,
          correctionFactorValue: data.correctionFactorValue || null,
          opinion: data.opinion,
          certificateStorageKey,
          certificateFileName,
          certificateMimeType,
          createdById: session.user.id,
        },
      });

      let statusAfter = equipment.status;
      if (data.opinion === "REPROVADO_INTERDITAR") {
        statusAfter = "FORA_DE_USO";
      } else if (equipment.status === "FORA_DE_USO" || equipment.status === "EM_CALIBRACAO") {
        statusAfter = "EM_USO";
      }
      await tx.equipment.update({ where: { id: equipment.id }, data: { status: statusAfter, nextCalibrationAt } });

      return { calibration: createdCalibration, newEquipmentStatus: statusAfter };
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "CREATE",
      entityType: "EquipmentCalibration",
      entityId: calibration.id,
      description: `Calibração do equipamento ${equipment.code} registrada (certificado ${calibration.certificateNumber}) — parecer: ${data.opinion}.`,
    });
    if (newEquipmentStatus !== equipment.status) {
      await writeAuditLog({
        userId: session.user.id,
        action: "UPDATE",
        entityType: "Equipment",
        entityId: equipment.id,
        description: `Status do equipamento ${equipment.code} alterado automaticamente para ${newEquipmentStatus} após análise crítica da calibração.`,
      });
    }

    return NextResponse.json({ calibration }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
