import { prisma } from "@/lib/prisma";
import { requireAnyPermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import { buildWorkflowDocumentHtml } from "@/lib/pdf/workflow-template";
import { getCompanyLogoDataUri } from "@/lib/pdf/logo";
import { escapeHtml } from "@/lib/pdf/html-utils";
import { buildFileDownloadResponse } from "@/lib/download-response";
import { SERVICE_ORDER_STATUS_LABELS, CONTRACT_FREQUENCY_LABELS, TEST_MATRIX_LABELS, formatDate } from "@/lib/format";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const serviceOrder = await prisma.serviceOrder.findUnique({
      where: { id: params.id },
      include: { proposal: { include: { client: true } }, analyzedBy: { select: { name: true } } },
    });
    if (!serviceOrder) throw new ApiError("Ordem de Serviço não encontrada.", 404);

    const company = await prisma.company.findFirst();
    const logoDataUri = await getCompanyLogoDataUri(company);

    const bodyHtml = `
      <table class="data">
        <tr><th>Nº OS</th><td>${escapeHtml(serviceOrder.code)}</td><th>Status</th><td>${SERVICE_ORDER_STATUS_LABELS[serviceOrder.status]}</td></tr>
        <tr><th>Orçamento</th><td>${escapeHtml(serviceOrder.proposal.code)}</td><th>Cliente</th><td>${escapeHtml(serviceOrder.proposal.client.corporateName)}</td></tr>
        <tr><th>Matriz</th><td>${TEST_MATRIX_LABELS[serviceOrder.matrix]}</td><th>Frequência</th><td>${CONTRACT_FREQUENCY_LABELS[serviceOrder.frequency]}</td></tr>
        <tr><th>Campanha</th><td>${serviceOrder.campaignIndex}/${serviceOrder.totalCampaigns}</td><th>Duração</th><td>${serviceOrder.campaignDurationDays} dia(s)</td></tr>
        <tr><th>Início Previsto</th><td>${serviceOrder.scheduledStartDate ? formatDate(serviceOrder.scheduledStartDate) : "-"}</td><th>Legislação/Limite</th><td>${escapeHtml(serviceOrder.legislationReference)}</td></tr>
        <tr><th>Subcontratação</th><td>${serviceOrder.hasSubcontracting ? `Sim (${escapeHtml(serviceOrder.subcontractedLabName)})` : "Não"}</td><th>Analisado por</th><td>${escapeHtml(serviceOrder.analyzedBy?.name)} ${serviceOrder.analyzedAt ? `em ${formatDate(serviceOrder.analyzedAt)}` : ""}</td></tr>
      </table>
    `;

    const html = buildWorkflowDocumentHtml({ title: "Ordem de Serviço", code: serviceOrder.code, company, logoDataUri, bodyHtml });
    const pdf = await renderHtmlToPdf(html);
    return buildFileDownloadResponse(pdf, `OS-${serviceOrder.code.replace(/\//g, "-")}.pdf`, "application/pdf");
  } catch (error) {
    return handleApiError(error);
  }
}
