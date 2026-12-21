import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, parseBody, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { intermediateVerificationSchema } from "@/lib/validations/workflow-equipamentos";
import { nextYearlyWorkflowCode } from "@/lib/services/workflow-codes";

export async function GET(request: NextRequest) {
  try {
    await requireAnyPermission(["workflow_equipamentos.view", "workflow_equipamentos.manage", "workflow_equipamentos.verify"]);
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const equipmentId = request.nextUrl.searchParams.get("equipmentId")?.trim();
    const year = request.nextUrl.searchParams.get("year")?.trim();
    const verifications = await prisma.intermediateVerification.findMany({
      where: {
        ...(equipmentId ? { equipmentId } : {}),
        ...(year ? { performedAt: { gte: new Date(`${year}-01-01`), lt: new Date(`${Number(year) + 1}-01-01`) } } : {}),
        ...(q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { equipment: { code: { contains: q, mode: "insensitive" as const } } }] } : {}),
      },
      include: { equipment: { select: { code: true, name: true } }, responsible: { select: { name: true } } },
      orderBy: { performedAt: "desc" },
    });
    return NextResponse.json({ verifications });
  } catch (error) {
    return handleApiError(error);
  }
}

// Técnicos/Estagiários podem registrar verificações intermediárias
// (Regra de Permissão específica do item Equipamentos). O resultado é
// calculado automaticamente comparando a diferença/erro com o critério de
// aceitação; se Não Conforme, o equipamento é bloqueado (Fora de Uso).
export async function POST(request: NextRequest) {
  try {
    const session = await requireAnyPermission(["workflow_equipamentos.manage", "workflow_equipamentos.verify"]);
    const data = parseBody(intermediateVerificationSchema, await request.json());

    const equipment = await prisma.equipment.findUnique({ where: { id: data.equipmentId } });
    if (!equipment) throw new ApiError("Equipamento não encontrado.", 404);

    const difference = data.readValue - data.nominalValue;
    const result = Math.abs(difference) <= data.acceptanceCriteria ? "CONFORME" : "NAO_CONFORME";
    const year = data.performedAt.getFullYear();

    let maintenance = null;
    if (data.maintenanceId) {
      maintenance = await prisma.equipmentMaintenance.findUnique({ where: { id: data.maintenanceId } });
    }

    const { verification, newEquipmentStatus } = await prisma.$transaction(async (tx) => {
      const code = await nextYearlyWorkflowCode(tx, "VER", year);
      const createdVerification = await tx.intermediateVerification.create({
        data: {
          code,
          equipmentId: equipment.id,
          performedAt: data.performedAt,
          standardUsed: data.standardUsed || null,
          nominalValue: data.nominalValue,
          readValue: data.readValue,
          difference,
          acceptanceCriteria: data.acceptanceCriteria,
          unit: data.unit || null,
          result,
          responsibleId: data.responsibleId || null,
          maintenanceId: data.maintenanceId || null,
          createdById: session.user.id,
        },
      });

      let statusAfter = equipment.status;
      if (result === "NAO_CONFORME") {
        statusAfter = "FORA_DE_USO";
      } else if (maintenance && maintenance.postCheck === "EXIGE_VERIFICACAO_INTERNA") {
        statusAfter = "EM_USO";
        await tx.equipmentMaintenance.update({ where: { id: maintenance.id }, data: { status: "CONCLUIDA" } });
      }
      if (statusAfter !== equipment.status) {
        await tx.equipment.update({ where: { id: equipment.id }, data: { status: statusAfter } });
      }

      return { verification: createdVerification, newEquipmentStatus: statusAfter };
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "CREATE",
      entityType: "IntermediateVerification",
      entityId: verification.id,
      description: `Verificação Intermediária ${verification.code} do equipamento ${equipment.code} registrada — resultado: ${result}.`,
    });
    if (newEquipmentStatus !== equipment.status) {
      await writeAuditLog({
        userId: session.user.id,
        action: "UPDATE",
        entityType: "Equipment",
        entityId: equipment.id,
        description: `Status do equipamento ${equipment.code} alterado automaticamente para ${newEquipmentStatus} após verificação intermediária.`,
      });
    }

    return NextResponse.json({ verification }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
