import { prisma } from "@/lib/prisma";
import { requireAnyPermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { getStorageDriver } from "@/lib/storage";
import { buildFileDownloadResponse } from "@/lib/download-response";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const productionProcess = await prisma.productionProcess.findUnique({ where: { id: params.id } });
    if (!productionProcess?.subcontractedReportStorageKey || !productionProcess.subcontractedReportFileName || !productionProcess.subcontractedReportMimeType) {
      throw new ApiError("Nenhum laudo de subcontratado anexado.", 404);
    }
    const buffer = await getStorageDriver().read(productionProcess.subcontractedReportStorageKey);
    return buildFileDownloadResponse(buffer, productionProcess.subcontractedReportFileName, productionProcess.subcontractedReportMimeType);
  } catch (error) {
    return handleApiError(error);
  }
}
