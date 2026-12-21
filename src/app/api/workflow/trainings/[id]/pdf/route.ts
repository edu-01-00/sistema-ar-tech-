import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import { buildWorkflowDocumentHtml } from "@/lib/pdf/workflow-template";
import { getCompanyLogoDataUri } from "@/lib/pdf/logo";
import { escapeHtml } from "@/lib/pdf/html-utils";
import { buildFileDownloadResponse } from "@/lib/download-response";
import { formatDateTime } from "@/lib/format";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_sgq.view");
    const record = await prisma.trainingRecord.findUnique({
      where: { id: params.id },
      include: { employee: true, signedBy: { select: { name: true } } },
    });
    if (!record) throw new ApiError("Registro não encontrado.", 404);

    const company = await prisma.company.findFirst();
    const logoDataUri = await getCompanyLogoDataUri(company);

    const trainings = (record.trainings as { topic?: string; type?: string; place?: string; date?: string; effective?: boolean }[]) ?? [];
    const supervisions = (record.supervisions as { activity?: string; opinion?: string; notes?: string }[]) ?? [];
    const checklist = (record.competencyChecklist as { item?: string; conformity?: string; opinion?: string }[]) ?? [];

    const bodyHtml = `
      <table class="data">
        <tr><th>Colaborador</th><td>${escapeHtml(record.employee.name)}</td><th>Cargo/Setor</th><td>${escapeHtml(record.employee.position)} / ${escapeHtml(record.employee.sector)}</td></tr>
      </table>
      <div class="section-title">Treinamentos</div>
      <table class="data">
        <thead><tr><th>Tema</th><th>Tipo</th><th>Local</th><th>Data</th><th>Eficaz</th></tr></thead>
        <tbody>${trainings.map((t) => `<tr><td>${escapeHtml(t.topic)}</td><td>${escapeHtml(t.type)}</td><td>${escapeHtml(t.place)}</td><td>${escapeHtml(t.date)}</td><td>${t.effective ? "Sim" : "Não"}</td></tr>`).join("") || `<tr><td colspan="5">Nenhum.</td></tr>`}</tbody>
      </table>
      <div class="section-title">Supervisão</div>
      <table class="data">
        <thead><tr><th>Atividade</th><th>Parecer</th><th>Observações</th></tr></thead>
        <tbody>${supervisions.map((s) => `<tr><td>${escapeHtml(s.activity)}</td><td>${escapeHtml(s.opinion)}</td><td>${escapeHtml(s.notes)}</td></tr>`).join("") || `<tr><td colspan="3">Nenhum.</td></tr>`}</tbody>
      </table>
      <div class="section-title">Monitoramento de Competência</div>
      <table class="data">
        <thead><tr><th>Item</th><th>Conformidade</th><th>Parecer</th></tr></thead>
        <tbody>${checklist.map((c) => `<tr><td>${escapeHtml(c.item)}</td><td>${escapeHtml(c.conformity)}</td><td>${escapeHtml(c.opinion)}</td></tr>`).join("") || `<tr><td colspan="3">Nenhum.</td></tr>`}</tbody>
      </table>
      <div class="section-title">Conclusão</div>
      <p><strong>${escapeHtml(record.conclusion) || "Pendente"}</strong>${record.signedBy ? ` — assinado por ${escapeHtml(record.signedBy.name)} em ${formatDateTime(record.signedAt!)}` : ""}</p>
    `;

    const html = buildWorkflowDocumentHtml({ title: "Registro de Treinamento e Monitoramento de Competência", code: record.code, company, logoDataUri, bodyHtml });
    const pdf = await renderHtmlToPdf(html);
    return buildFileDownloadResponse(pdf, `${record.code}.pdf`, "application/pdf");
  } catch (error) {
    return handleApiError(error);
  }
}
