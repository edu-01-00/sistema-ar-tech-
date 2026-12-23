import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import { buildWorkflowDocumentHtml } from "@/lib/pdf/workflow-template";
import { getCompanyLogoDataUri } from "@/lib/pdf/logo";
import { escapeHtml, nl2br } from "@/lib/pdf/html-utils";
import { buildFileDownloadResponse } from "@/lib/download-response";
import { CORRECTIVE_ACTION_ORIGIN_LABELS, CORRECTIVE_ACTION_EFFECTIVENESS_LABELS, formatDate, formatDateTime } from "@/lib/format";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_sgq.view");
    const action = await prisma.correctiveAction.findUnique({ where: { id: params.id }, include: { closedBy: { select: { name: true } } } });
    if (!action) throw new ApiError("Ação Corretiva não encontrada.", 404);

    const company = await prisma.company.findFirst();
    const logoDataUri = await getCompanyLogoDataUri(company);
    const actions = (action.actions as { action?: string; responsibleId?: string; deadline?: string; completedAt?: string; status?: string }[]) ?? [];
    const employeeIds = actions.map((a) => a.responsibleId).filter((id): id is string => Boolean(id));
    const employees = employeeIds.length ? await prisma.employee.findMany({ where: { id: { in: employeeIds } }, select: { id: true, name: true } }) : [];
    const employeeName = (id?: string) => employees.find((e) => e.id === id)?.name ?? "";

    const bodyHtml = `
      <table class="data">
        <tr><th>Origem</th><td>${CORRECTIVE_ACTION_ORIGIN_LABELS[action.origin]}</td><th>Abertura</th><td>${formatDate(action.openedAt)}</td></tr>
      </table>
      <div class="section-title">Descrição</div>
      <p>${nl2br(action.description)}</p>
      <div class="section-title">Análise de Causa Raiz</div>
      <p>${nl2br(action.rootCauseAnalysis)}</p>
      <div class="section-title">Plano de Ação (5W2H)</div>
      <table class="data">
        <thead><tr><th>Ação</th><th>Responsável</th><th>Prazo</th><th>Status</th></tr></thead>
        <tbody>${actions.map((a) => `<tr><td>${escapeHtml(a.action)}</td><td>${escapeHtml(employeeName(a.responsibleId))}</td><td>${escapeHtml(a.deadline)}</td><td>${escapeHtml(a.status)}</td></tr>`).join("") || `<tr><td colspan="4">Nenhuma ação.</td></tr>`}</tbody>
      </table>
      <div class="section-title">Verificação de Eficácia</div>
      <p>${action.effectiveness ? `${CORRECTIVE_ACTION_EFFECTIVENESS_LABELS[action.effectiveness]} — ${nl2br(action.effectivenessEvidence)}` : "Pendente"}</p>
      ${action.status === "ENCERRADA" && action.closedAt ? `<div class="section-title">Encerramento</div><p>Encerrada em ${formatDateTime(action.closedAt)}${action.closedBy?.name ? ` por ${escapeHtml(action.closedBy.name)}` : ""}.</p>` : ""}
    `;

    const code = action.revision > 0 ? `${action.code}_R${String(action.revision).padStart(2, "0")}` : action.code;
    const html = buildWorkflowDocumentHtml({ title: "Ação Corretiva", code, company, logoDataUri, bodyHtml });
    const pdf = await renderHtmlToPdf(html);
    return buildFileDownloadResponse(pdf, `${code}.pdf`, "application/pdf");
  } catch (error) {
    return handleApiError(error);
  }
}
