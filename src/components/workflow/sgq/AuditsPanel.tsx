"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { JsonRowsEditor } from "@/components/workflow/JsonRowsEditor";
import { SectionUpdatedBadge } from "@/components/workflow/SectionUpdatedBadge";
import {
  AUDIT_AREA_LABELS,
  AUDIT_TYPE_LABELS,
  AUDIT_PROGRAM_STATUS_LABELS,
  AUDIT_PROGRAM_STATUS_COLORS,
  formatDateTime,
} from "@/lib/format";

function auditReportCode(programCode: string, revision: number) {
  return `${programCode}_R${String(revision).padStart(2, "0")}`;
}

export interface AuditReportRevisionRow {
  id: string;
  revision: number;
  createdAt: string | Date;
  approvedAt: string | Date | null;
  approvedBy?: { name: string } | null;
}

export interface AuditProgramRow {
  id: string;
  code: string;
  year: number;
  area: string;
  type: string;
  month: number;
  status: string;
  leadAuditorId: string | null;
  leadAuditor?: { name: string } | null;
  plan?: { id: string; objective: string | null; criteria: string | null; auditTeam: string | null; schedule: unknown } | null;
  report?: {
    id: string;
    revision: number;
    findings: unknown;
    summary: string | null;
    approvedAt: string | Date | null;
    approvedBy?: { name: string } | null;
    revisions?: AuditReportRevisionRow[];
  } | null;
}

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const emptyProgramForm = { year: String(new Date().getFullYear()), area: "COLETA", type: "INTERNA", month: "1", leadAuditorId: "", status: "PLANEJADA" };

export function AuditsPanel({
  programs,
  employees,
  canManage,
  lastUpdatedAt,
  lastUpdatedByName,
}: {
  programs: AuditProgramRow[];
  employees: { id: string; name: string }[];
  canManage: boolean;
  lastUpdatedAt: string | Date | null;
  lastUpdatedByName: string | null;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [programForm, setProgramForm] = useState(emptyProgramForm);
  const [detail, setDetail] = useState<AuditProgramRow | null>(null);
  const [planForm, setPlanForm] = useState<{ objective: string; criteria: string; auditTeam: string; schedule: Record<string, string>[] }>({
    objective: "",
    criteria: "",
    auditTeam: "",
    schedule: [],
  });
  const [reportForm, setReportForm] = useState<{ summary: string; findings: Record<string, string>[] }>({ summary: "", findings: [] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openDetail(p: AuditProgramRow) {
    setDetail(p);
    setPlanForm({
      objective: p.plan?.objective ?? "",
      criteria: p.plan?.criteria ?? "",
      auditTeam: p.plan?.auditTeam ?? "",
      schedule: ((p.plan?.schedule as Record<string, string>[]) ?? []).map((s) => ({ dateTime: s.dateTime ?? "", activity: s.activity ?? "", responsible: s.responsible ?? "" })),
    });
    setReportForm({
      summary: p.report?.summary ?? "",
      findings: ((p.report?.findings as Record<string, string>[]) ?? []).map((f) => ({ requirement: f.requirement ?? "", verified: f.verified ?? "", evidence: f.evidence ?? "", result: f.result ?? "", action: f.action ?? "" })),
    });
    setError(null);
  }

  async function handleCreateProgram() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/workflow/audits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...programForm, year: Number(programForm.year), month: Number(programForm.month), leadAuditorId: programForm.leadAuditorId || null }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível criar o item do Programa Anual.");
      return;
    }
    setCreating(false);
    router.refresh();
  }

  async function handleSavePlan() {
    if (!detail) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/audits/${detail.id}/plan`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(planForm),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar o Plano de Auditoria.");
      return;
    }
    router.refresh();
  }

  async function handleSaveReport() {
    if (!detail) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/audits/${detail.id}/report`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reportForm),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar o Relatório de Auditoria.");
      return;
    }
    router.refresh();
  }

  async function handleApprove() {
    if (!detail) return;
    if (!window.confirm("Aprovar o Relatório de Auditoria? Qualquer edição posterior exigirá nova aprovação.")) return;
    const res = await fetch(`/api/workflow/audits/${detail.id}/report/approve`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error ?? "Não foi possível aprovar.");
      return;
    }
    router.refresh();
    setDetail(null);
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Programa Anual de Auditoria</h2>
          <p className="text-xs text-gray-500 mt-0.5">Clique em um item para preencher o Plano e o Relatório de Auditoria.</p>
          <SectionUpdatedBadge updatedAt={lastUpdatedAt} updatedByName={lastUpdatedByName} />
        </div>
        {canManage && (
          <button
            className="btn-primary text-sm"
            onClick={() => {
              setProgramForm(emptyProgramForm);
              setCreating(true);
            }}
          >
            Nova auditoria
          </button>
        )}
      </div>

      <div className="mb-4">
        <SearchInput placeholder="Buscar por código..." />
      </div>

      {programs.length === 0 ? (
        <EmptyState title="Nenhuma auditoria programada" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Ano</th>
                <th>Área</th>
                <th>Tipo</th>
                <th>Mês</th>
                <th>Auditor líder</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {programs.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium text-gray-800">{p.code}</td>
                  <td>{p.year}</td>
                  <td>{AUDIT_AREA_LABELS[p.area]}</td>
                  <td>{AUDIT_TYPE_LABELS[p.type]}</td>
                  <td>{MONTHS[p.month - 1]}</td>
                  <td>{p.leadAuditor?.name ?? "-"}</td>
                  <td>
                    <Badge className={AUDIT_PROGRAM_STATUS_COLORS[p.status]}>{AUDIT_PROGRAM_STATUS_LABELS[p.status]}</Badge>
                  </td>
                  <td className="whitespace-nowrap">
                    <button className="text-brand-600 hover:underline text-xs mr-2" onClick={() => openDetail(p)}>
                      Abrir
                    </button>
                    {p.report && (
                      <a href={`/api/workflow/audits/${p.id}/pdf?doc=report`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline text-xs">
                        Ver Relatório
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <Modal title="Nova auditoria (Programa Anual)" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ano" required>
                <input className="input" value={programForm.year} onChange={(e) => setProgramForm((f) => ({ ...f, year: e.target.value }))} />
              </Field>
              <Field label="Mês" required>
                <select className="input" value={programForm.month} onChange={(e) => setProgramForm((f) => ({ ...f, month: e.target.value }))}>
                  {MONTHS.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Área" required>
                <select className="input" value={programForm.area} onChange={(e) => setProgramForm((f) => ({ ...f, area: e.target.value }))}>
                  {Object.entries(AUDIT_AREA_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tipo" required>
                <select className="input" value={programForm.type} onChange={(e) => setProgramForm((f) => ({ ...f, type: e.target.value }))}>
                  {Object.entries(AUDIT_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Auditor líder">
              <select className="input" value={programForm.leadAuditorId} onChange={(e) => setProgramForm((f) => ({ ...f, leadAuditorId: e.target.value }))}>
                <option value="">-</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleCreateProgram}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}

      {detail && (
        <Modal title={`Auditoria ${detail.code}`} onClose={() => setDetail(null)}>
          <div className="space-y-6">
            {error && <p className="text-xs text-red-600">{error}</p>}

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-gray-800">Plano de Auditoria</h3>
                <a href={`/api/workflow/audits/${detail.id}/pdf?doc=plan`} target="_blank" rel="noreferrer" className="btn-secondary text-xs">
                  Exportar PDF
                </a>
              </div>
              <div className="space-y-2">
                <Field label="Objetivo">
                  <textarea className="input" rows={2} value={planForm.objective} onChange={(e) => setPlanForm((f) => ({ ...f, objective: e.target.value }))} />
                </Field>
                <Field label="Critérios">
                  <textarea className="input" rows={2} value={planForm.criteria} onChange={(e) => setPlanForm((f) => ({ ...f, criteria: e.target.value }))} />
                </Field>
                <Field label="Equipe auditora">
                  <input className="input" value={planForm.auditTeam} onChange={(e) => setPlanForm((f) => ({ ...f, auditTeam: e.target.value }))} />
                </Field>
                <Field label="Cronograma">
                  <JsonRowsEditor
                    columns={[
                      { key: "dateTime", label: "Data/Hora" },
                      { key: "activity", label: "Atividade", type: "textarea" },
                      { key: "responsible", label: "Responsável" },
                    ]}
                    rows={planForm.schedule}
                    onChange={(rows) => setPlanForm((f) => ({ ...f, schedule: rows as typeof f.schedule }))}
                  />
                </Field>
                {canManage && (
                  <button className="btn-secondary text-xs" disabled={saving} onClick={handleSavePlan}>
                    {saving ? "Salvando..." : "Salvar Plano"}
                  </button>
                )}
              </div>
            </div>

            <div className="border-t border-gray-200 pt-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-gray-800">
                  Relatório de Auditoria {detail.report && <span className="text-gray-400 font-normal">({auditReportCode(detail.code, detail.report.revision)})</span>}
                </h3>
                <a href={`/api/workflow/audits/${detail.id}/pdf?doc=report`} target="_blank" rel="noreferrer" className="btn-secondary text-xs">
                  Exportar PDF
                </a>
              </div>
              <Field label="Registros da auditoria">
                <JsonRowsEditor
                  columns={[
                    { key: "requirement", label: "Requisito" },
                    { key: "verified", label: "Verificado" },
                    { key: "evidence", label: "Evidências", type: "textarea" },
                    { key: "result", label: "Resultado", type: "select", options: [{ value: "CONFORME", label: "Conforme" }, { value: "NAO_CONFORME", label: "Não conforme" }] },
                    { key: "action", label: "Ação", type: "textarea" },
                  ]}
                  rows={reportForm.findings}
                  onChange={(rows) => setReportForm((f) => ({ ...f, findings: rows as typeof f.findings }))}
                />
              </Field>
              <Field label="Parecer/resumo do auditor">
                <textarea className="input" rows={3} value={reportForm.summary} onChange={(e) => setReportForm((f) => ({ ...f, summary: e.target.value }))} />
              </Field>
              {detail.report?.approvedAt && (
                <p className="text-xs text-green-700 mb-2">
                  Aprovado por {detail.report.approvedBy?.name} em {formatDateTime(detail.report.approvedAt)}.
                </p>
              )}
              {canManage && (
                <div className="flex gap-2">
                  <button className="btn-secondary text-xs" disabled={saving} onClick={handleSaveReport}>
                    {saving ? "Salvando..." : detail.report?.approvedAt ? "Salvar como nova revisão" : "Salvar Relatório"}
                  </button>
                  {!detail.report?.approvedAt && (
                    <button className="btn-primary text-xs" onClick={handleApprove}>
                      Aprovar Relatório
                    </button>
                  )}
                </div>
              )}
              {detail.report?.revisions && detail.report.revisions.length > 0 && (
                <div className="border-t border-gray-200 pt-3 mt-3">
                  <p className="font-medium text-gray-700 text-xs mb-1">Revisões obsoletas</p>
                  <ul className="text-xs space-y-1">
                    {detail.report.revisions.map((r) => (
                      <li key={r.id} className="flex items-center justify-between">
                        <span>
                          {auditReportCode(detail.code, r.revision)} — aprovado {r.approvedBy?.name ? `por ${r.approvedBy.name} ` : ""}
                          {r.approvedAt ? `em ${formatDateTime(r.approvedAt)}` : ""}
                        </span>
                        <a href={`/api/workflow/audits/${detail.id}/pdf?doc=report&revisionId=${r.id}`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
                          Ver PDF
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
