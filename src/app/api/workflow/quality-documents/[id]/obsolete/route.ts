import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";

export async function PATCH(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const existing = await prisma.qualityDocument.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Documento não encontrado.", 404);

    const nextStatus = existing.status === "VIGENTE" ? "OBSOLETO" : "VIGENTE";
    const document = await prisma.qualityDocument.update({ where: { id: params.id }, data: { status: nextStatus, updatedById: session.user.id } });

    await writeAuditLog({
      userId: session.user.id,
      action: nextStatus === "OBSOLETO" ? "OBSOLETE" : "REACTIVATE",
      entityType: "QualityDocument",
      entityId: document.id,
      description: `Documento "${document.name}" (${document.code}) marcado como ${nextStatus === "OBSOLETO" ? "obsoleto" : "vigente"}.`,
    });

    return NextResponse.json({ document });
  } catch (error) {
    return handleApiError(error);
  }
}
