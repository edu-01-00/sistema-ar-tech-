import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { getStorageDriver } from "@/lib/storage";
import { buildFileDownloadResponse } from "@/lib/download-response";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_sgq.view");
    const complaint = await prisma.complaint.findUnique({ where: { id: params.id } });
    if (!complaint?.clientResponseKey || !complaint.clientResponseFile) throw new ApiError("Nenhum comprovante anexado.", 404);
    const buffer = await getStorageDriver().read(complaint.clientResponseKey);
    return buildFileDownloadResponse(buffer, complaint.clientResponseFile, "application/pdf");
  } catch (error) {
    return handleApiError(error);
  }
}
