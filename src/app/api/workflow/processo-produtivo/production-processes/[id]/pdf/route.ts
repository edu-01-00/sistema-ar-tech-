import { prisma } from "@/lib/prisma";
import { requireAnyPermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import { buildWorkflowDocumentHtml } from "@/lib/pdf/workflow-template";
import { getCompanyLogoDataUri } from "@/lib/pdf/logo";
import { escapeHtml } from "@/lib/pdf/html-utils";
import { buildFileDownloadResponse } from "@/lib/download-response";
import { TEST_MATRIX_LABELS, formatDate } from "@/lib/format";

// Relatório Final (Item 7.8): consolida os itens internos e subcontratados
// da mesma campanha, marcando com (*) os resultados terceirizados (Item
// 7.8.2.1.p). Somente emitido após o bloco de Controle de Qualidade.
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const productionProcess = await prisma.productionProcess.findUnique({
      where: { id: params.id },
      include: {
        serviceOrder: { include: { proposal: { include: { client: true } }, fieldCollections: { include: { samples: true } } } },
        issuedBy: { select: { name: true } },
      },
    });
    if (!productionProcess) throw new ApiError("Processo Produtivo não encontrado.", 404);

    const company = await prisma.company.findFirst();
    const logoDataUri = await getCompanyLogoDataUri(company);

    const hasSubcontractedResults = productionProcess.serviceOrder.fieldCollections.some((fc) => fc.samples.some((s) => s.destination === "SUBCONTRATADA"));

    const bodyHtml = `
      <table class="data">
        <tr><th>Relatório</th><td>${escapeHtml(productionProcess.code)}${productionProcess.revision > 0 ? ` (Rev. ${String(productionProcess.revision).padStart(2, "0")})` : ""}</td><th>Nº OS</th><td>${escapeHtml(productionProcess.serviceOrder.code)}</td></tr>
        <tr><th>Cliente</th><td>${escapeHtml(productionProcess.serviceOrder.proposal.client.corporateName)}</td><th>Matriz</th><td>${TEST_MATRIX_LABELS[productionProcess.serviceOrder.matrix]}</td></tr>
        <tr><th>Status</th><td>${productionProcess.status}</td><th>Emitido por</th><td>${escapeHtml(productionProcess.issuedBy?.name)} ${productionProcess.issuedAt ? `em ${formatDate(productionProcess.issuedAt)}` : ""}</td></tr>
      </table>

      <div class="section-title">Dados Brutos, Cálculos e Resultados</div>
      <pre style="white-space:pre-wrap;font-size:11px;border:1px solid #ddd;padding:8px;">${escapeHtml(productionProcess.resultsData ? JSON.stringify(productionProcess.resultsData, null, 2) : "Nenhum dado lançado.")}</pre>
      ${productionProcess.calculationsNotes ? `<p><strong>Observações de Cálculo:</strong> ${escapeHtml(productionProcess.calculationsNotes)}</p>` : ""}
      ${hasSubcontractedResults ? `<p>(*) Ensaios/parâmetros marcados com asterisco foram realizados por laboratório subcontratado. ${escapeHtml(productionProcess.subcontractedResultsNotes)}</p>` : ""}

      <div class="section-title">Controle de Qualidade Interno</div>
      <table class="data">
        <tr><th>Branco</th><td>${productionProcess.cqBlankOk ? "Aprovado" : "-"}</td><th>Teste de Estanqueidade</th><td>${productionProcess.cqLeakTestOk ? "Aprovado" : "-"}</td></tr>
        <tr><th>Span do Analisador</th><td>${productionProcess.cqSpanOk ? "Aprovado" : "-"}</td><th>Verificação Acústica</th><td>${productionProcess.cqAcousticVerificationOk ? "Aprovado" : "-"}</td></tr>
        <tr><th>Duplicata</th><td colspan="3">${productionProcess.cqDuplicateOk ? "Aprovado" : "-"}</td></tr>
      </table>
      ${productionProcess.cqNotes ? `<p><strong>Notas do CQ:</strong> ${escapeHtml(productionProcess.cqNotes)}</p>` : ""}

      <div class="section-title">Declaração de Conformidade</div>
      <p>${escapeHtml(productionProcess.conformityDeclaration) || "-"}</p>
    `;

    const html = buildWorkflowDocumentHtml({ title: "Relatório Final de Ensaios", code: productionProcess.code, company, logoDataUri, bodyHtml });
    const pdf = await renderHtmlToPdf(html);
    return buildFileDownloadResponse(pdf, `Relatorio-Final-${productionProcess.code}.pdf`, "application/pdf");
  } catch (error) {
    return handleApiError(error);
  }
}
