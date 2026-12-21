import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { getStorageDriver } from "@/lib/storage";
import { buildFileDownloadResponse } from "@/lib/download-response";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_equipamentos.view");
    const maintenance = await prisma.equipmentMaintenance.findUnique({ where: { id: params.id } });
    if (!maintenance?.serviceOrderStorageKey || !maintenance.serviceOrderFileName || !maintenance.serviceOrderMimeType) {
      throw new ApiError("Esta manutenção não possui anexo.", 404);
    }
    const buffer = await getStorageDriver().read(maintenance.serviceOrderStorageKey);
    return buildFileDownloadResponse(buffer, maintenance.serviceOrderFileName, maintenance.serviceOrderMimeType);
  } catch (error) {
    return handleApiError(error);
  }
}
