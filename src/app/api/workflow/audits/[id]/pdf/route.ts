import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import { buildWorkflowDocumentHtml } from "@/lib/pdf/workflow-template";
import { getCompanyLogoDataUri } from "@/lib/pdf/logo";
import { escapeHtml, nl2br } from "@/lib/pdf/html-utils";
import { buildFileDownloadResponse } from "@/lib/download-response";
import { AUDIT_AREA_LABELS, AUDIT_TYPE_LABELS, AUDIT_FINDING_RESULT_LABELS, formatDateTime } from "@/lib/format";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requirePermission("workflow_sgq.view");
    const doc = request.nextUrl.searchParams.get("doc") === "report" ? "report" : "plan";
    const revisionId = request.nextUrl.searchParams.get("revisionId");

    const program = await prisma.auditProgram.findUnique({
      where: { id: params.id },
      include: {
        leadAuditor: { select: { name: true } },
        plan: true,
        report: { include: { approvedBy: { select: { name: true } } } },
      },
    });
    if (!program) throw new ApiError("Auditoria não encontrada.", 404);

    let reportSnapshot: { findings: unknown; summary: string | null; approvedBy: { name: string } | null; approvedAt: Date | null } | null = program.report;
    let revisionLabel = program.report ? program.report.revision : 0;
    if (revisionId && doc === "report") {
      const revision = await prisma.auditReportRevision.findUnique({ where: { id: revisionId }, include: { approvedBy: { select: { name: true } } } });
      if (!revision || revision.auditReportId !== program.report?.id) throw new ApiError("Revisão não encontrada.", 404);
      reportSnapshot = { findings: revision.findings, summary: revision.summary, approvedBy: revision.approvedBy, approvedAt: revision.approvedAt };
      revisionLabel = revision.revision;
    }

    const company = await prisma.company.findFirst();
    const logoDataUri = await getCompanyLogoDataUri(company);

    let bodyHtml = "";
    let title = "";
    if (doc === "plan") {
      if (!program.plan) throw new ApiError("Esta auditoria ainda não possui um Plano de Auditoria preenchido.", 422);
      title = "Plano de Auditoria";
      const schedule = (program.plan.schedule as { dateTime?: string; activity?: string; responsible?: string }[]) ?? [];
      bodyHtml = `
        <table class="data">
          <tr><th>Área</th><td>${AUDIT_AREA_LABELS[program.area]}</td><th>Tipo</th><td>${AUDIT_TYPE_LABELS[program.type]}</td></tr>
          <tr><th>Auditor líder</th><td colspan="3">${escapeHtml(program.leadAuditor?.name)}</td></tr>
          <tr><th>Objetivo</th><td colspan="3">${nl2br(program.plan.objective)}</td></tr>
          <tr><th>Critérios</th><td colspan="3">${nl2br(program.plan.criteria)}</td></tr>
          <tr><th>Equipe auditora</th><td colspan="3">${nl2br(program.plan.auditTeam)}</td></tr>
        </table>
        <div class="section-title">Cronograma</div>
        <table class="data">
          <thead><tr><th>Data/Hora</th><th>Atividade</th><th>Responsável</th></tr></thead>
          <tbody>
            ${schedule.map((s) => `<tr><td>${escapeHtml(s.dateTime)}</td><td>${escapeHtml(s.activity)}</td><td>${escapeHtml(s.responsible)}</td></tr>`).join("") || `<tr><td colspan="3">Nenhum item.</td></tr>`}
          </tbody>
        </table>`;
    } else {
      if (!reportSnapshot) throw new ApiError("Esta auditoria ainda não possui um Relatório de Auditoria preenchido.", 422);
      title = revisionId ? "Relatório de Auditoria (revisão obsoleta)" : "Relatório de Auditoria";
      const findings = (reportSnapshot.findings as { requirement?: string; verified?: string; evidence?: string; result?: string; action?: string }[]) ?? [];
      bodyHtml = `
        <table class="data">
          <tr><th>Área</th><td>${AUDIT_AREA_LABELS[program.area]}</td><th>Tipo</th><td>${AUDIT_TYPE_LABELS[program.type]}</td></tr>
        </table>
        <div class="section-title">Registros da Auditoria</div>
        <table class="data">
          <thead><tr><th>Requisito</th><th>O que foi verificado</th><th>Evidências</th><th>Resultado</th><th>Ação</th></tr></thead>
          <tbody>
            ${
              findings
                .map(
                  (f) =>
                    `<tr><td>${escapeHtml(f.requirement)}</td><td>${escapeHtml(f.verified)}</td><td>${escapeHtml(f.evidence)}</td><td>${f.result ? AUDIT_FINDING_RESULT_LABELS[f.result] : "-"}</td><td>${escapeHtml(f.action)}</td></tr>`,
                )
                .join("") || `<tr><td colspan="5">Nenhum registro.</td></tr>`
            }
          </tbody>
        </table>
        <div class="section-title">Parecer do Auditor</div>
        <p>${nl2br(reportSnapshot.summary)}</p>
        <table class="data">
          <tr><th>Aprovado por</th><td>${escapeHtml(reportSnapshot.approvedBy?.name) || "Pendente"}</td><th>Data de aprovação</th><td>${reportSnapshot.approvedAt ? formatDateTime(reportSnapshot.approvedAt) : "Pendente"}</td></tr>
        </table>`;
    }

    const code = doc === "report" ? `${program.code}_R${String(revisionLabel).padStart(2, "0")}` : program.code;
    const html = buildWorkflowDocumentHtml({ title, code, company, logoDataUri, bodyHtml });
    const pdf = await renderHtmlToPdf(html);
    return buildFileDownloadResponse(pdf, `${code}-${doc}.pdf`, "application/pdf");
  } catch (error) {
    return handleApiError(error);
  }
}
