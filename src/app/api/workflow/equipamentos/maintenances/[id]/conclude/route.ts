import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";

// Conclui a manutenção e aplica a trava pós-manutenção (Item 6.4.9):
// NAO_EXIGE libera o equipamento; EXIGE_VERIFICACAO_INTERNA/EXIGE_NOVA_CALIBRACAO
// mantêm o equipamento bloqueado (Fora de Uso) até que o registro
// correspondente seja cadastrado nas sub-abas de Verificação ou Calibração.
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_equipamentos.manage");
    const maintenance = await prisma.equipmentMaintenance.findUnique({ where: { id: params.id }, include: { equipment: true } });
    if (!maintenance) throw new ApiError("Manutenção não encontrada.", 404);

    const statusAfter = maintenance.postCheck === "NAO_EXIGE" ? "EM_USO" : "FORA_DE_USO";

    const updated = await prisma.$transaction(async (tx) => {
      const concludedMaintenance = await tx.equipmentMaintenance.update({
        where: { id: maintenance.id },
        data: { status: "CONCLUIDA", performedAt: maintenance.performedAt ?? new Date() },
      });
      await tx.equipment.update({ where: { id: maintenance.equipmentId }, data: { status: statusAfter } });
      return concludedMaintenance;
    });

    await writeAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "EquipmentMaintenance",
      entityId: updated.id,
      description: `Manutenção ${updated.code} do equipamento ${maintenance.equipment.code} concluída. Equipamento ${statusAfter === "EM_USO" ? "liberado para uso" : "mantido bloqueado aguardando " + (maintenance.postCheck === "EXIGE_VERIFICACAO_INTERNA" ? "verificação interna" : "nova calibração")}.`,
    });

    return NextResponse.json({ maintenance: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
