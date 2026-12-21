import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { equipmentMaintenanceSchema } from "@/lib/validations/workflow-equipamentos";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";
import { getStorageDriver, ALLOWED_DOCUMENT_MIME_TYPES, MAX_DOCUMENT_SIZE_BYTES } from "@/lib/storage";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const equipmentId = request.nextUrl.searchParams.get("equipmentId")?.trim();
    const maintenances = await prisma.equipmentMaintenance.findMany({
      where: {
        ...(equipmentId ? { equipmentId } : {}),
        ...(q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { equipment: { code: { contains: q, mode: "insensitive" as const } } }] } : {}),
      },
      include: { equipment: { select: { code: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ maintenances });
  } catch (error) {
    return handleApiError(error);
  }
}

// Corretiva (ou preventiva já em andamento) bloqueia o equipamento (Em
// Manutenção) até a conclusão. Se já registrada como concluída, aplica
// imediatamente a trava pós-manutenção (Item 6.4.9).
export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_equipamentos.manage");
    const formData = await request.formData();
    const raw = formData.get("data");
    if (typeof raw !== "string") throw new ApiError("Dados inválidos.", 422);
    const data = parseBody(equipmentMaintenanceSchema, JSON.parse(raw));

    const equipment = await prisma.equipment.findUnique({ where: { id: data.equipmentId } });
    if (!equipment) throw new ApiError("Equipamento não encontrado.", 404);

    let serviceOrderStorageKey: string | null = null;
    let serviceOrderFileName: string | null = null;
    let serviceOrderMimeType: string | null = null;
    const file = formData.get("file");
    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) throw new ApiError("O anexo deve ser um arquivo PDF.", 422);
      if (file.size > MAX_DOCUMENT_SIZE_BYTES) throw new ApiError("O anexo excede o tamanho máximo permitido (20MB).", 422);
      const buffer = Buffer.from(await file.arrayBuffer());
      serviceOrderStorageKey = await getStorageDriver().save({ category: "equipment-maintenances", fileName: file.name, buffer });
      serviceOrderFileName = file.name;
      serviceOrderMimeType = file.type;
    }

    const status = data.status || "PROGRAMADA";
    const year = new Date().getFullYear();

    const { maintenance, newEquipmentStatus } = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "MAN", year);
      const createdMaintenance = await tx.equipmentMaintenance.create({
        data: {
          code,
          equipmentId: equipment.id,
          type: data.type,
          scheduledAt: data.scheduledAt || null,
          performedAt: data.performedAt || null,
          description: data.description,
          executor: data.executor,
          executorName: data.executorName || null,
          postCheck: data.postCheck,
          status,
          serviceOrderStorageKey,
          serviceOrderFileName,
          serviceOrderMimeType,
          createdById: session.user.id,
        },
      });

      let statusAfter = equipment.status;
      if (status === "CONCLUIDA") {
        statusAfter = data.postCheck === "NAO_EXIGE" ? "EM_USO" : "FORA_DE_USO";
      } else if (data.type === "CORRETIVA" || status === "EM_ANDAMENTO") {
        statusAfter = "EM_MANUTENCAO";
      }
      if (statusAfter !== equipment.status) {
        await tx.equipment.update({ where: { id: equipment.id }, data: { status: statusAfter } });
      }

      return { maintenance: createdMaintenance, newEquipmentStatus: statusAfter };
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "CREATE",
      entityType: "EquipmentMaintenance",
      entityId: maintenance.id,
      description: `Manutenção ${maintenance.code} do equipamento ${equipment.code} registrada.`,
    });
    if (newEquipmentStatus !== equipment.status) {
      await writeAuditLog({
        userId: session.user.id,
        action: "UPDATE",
        entityType: "Equipment",
        entityId: equipment.id,
        description: `Status do equipamento ${equipment.code} alterado automaticamente para ${newEquipmentStatus} após manutenção.`,
      });
    }

    return NextResponse.json({ maintenance }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
