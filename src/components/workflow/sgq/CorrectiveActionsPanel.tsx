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
import { formatDateTime, CORRECTIVE_ACTION_STATUS_LABELS, CORRECTIVE_ACTION_STATUS_COLORS, CORRECTIVE_ACTION_ORIGIN_LABELS, CORRECTIVE_ACTION_PLAN_STATUS_LABELS, formatDate } from "@/lib/format";

export interface CorrectiveActionRow {
  id: string;
  code: string;
  year: number;
  status: string;
  origin: string;
  externalReference: string | null;
  openedAt: string | Date;
  description: string;
  rootCauseAnalysis: string | null;
  scopeReview: boolean | null;
  scopeReviewNote: string | null;
  actions: unknown;
  effectivenessAt: string | Date | null;
  effectiveness: string | null;
  revision: number;
  closedAt: string | Date | null;
  closedBy?: { name: string } | null;
  nonConformingWork?: { code: string } | null;
  complaint?: { code: string } | null;
  proficiencyReport?: { code: string } | null;
}

const emptyForm = { origin: "GERENCIA", externalReference: "", openedAt: "", description: "" };

export function CorrectiveActionsPanel({
  actions,
  employees,
  canManage,
  lastUpdatedAt,
  lastUpdatedByName,
}: {
  actions: CorrectiveActionRow[];
  employees: { id: string; name: string }[];
  canManage: boolean;
  lastUpdatedAt: string | Date | null;
  lastUpdatedByName: string | null;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [detail, setDetail] = useState<CorrectiveActionRow | null>(null);
  const [analysisForm, setAnalysisForm] = useState<{ rootCauseAnalysis: string; scopeReview: boolean; scopeReviewNote: string; actions: Record<string, string>[] }>({
    rootCauseAnalysis: "",
    scopeReview: false,
    scopeReviewNote: "",
    actions: [],
  });
  const [effForm, setEffForm] = useState({ effectivenessAt: "", effectivenessEvidence: "", effectiveness: "EFICAZ" });
  const [revisionGenerated, setRevisionGenerated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/workflow/corrective-actions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível abrir a Ação Corretiva.");
      return;
    }
    setCreating(false);
    router.refresh();
  }

  function openDetail(a: CorrectiveActionRow) {
    setDetail(a);
    setAnalysisForm({
      rootCauseAnalysis: a.rootCauseAnalysis ?? "",
      scopeReview: a.scopeReview ?? false,
      scopeReviewNote: a.scopeReviewNote ?? "",
      actions: (a.actions as Record<string, string>[]) ?? [],
    });
    setEffForm({ effectivenessAt: "", effectivenessEvidence: "", effectiveness: "EFICAZ" });
    setRevisionGenerated(false);
    setError(null);
  }

  async function handleSaveAnalysis() {
    if (!detail) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/corrective-actions/${detail.id}/analysis`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(analysisForm) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    router.refresh();
    setDetail(null);
  }

  async function handleRevise() {
    if (!detail) return;
    if (!window.confirm("Gerar uma nova revisão? A versão atual será preservada como obsoleta.")) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/corrective-actions/${detail.id}/revise`, { method: "POST" });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível gerar a revisão.");
      return;
    }
    const data = await res.json();
    setDetail((d) => (d ? { ...d, revision: data.action.revision } : d));
    setRevisionGenerated(true);
    router.refresh();
  }

  async function handleEffectiveness() {
    if (!detail) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/corrective-actions/${detail.id}/effectiveness`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(effForm) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    router.refresh();
    setDetail(null);
  }

  function originRef(a: CorrectiveActionRow): string {
    return a.nonConformingWork?.code ?? a.complaint?.code ?? a.proficiencyReport?.code ?? a.externalReference ?? "-";
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Ação Corretiva</h2>
          <SectionUpdatedBadge updatedAt={lastUpdatedAt} updatedByName={lastUpdatedByName} />
        </div>
        {canManage && (
          <button
            className="btn-primary text-sm"
            onClick={() => {
              setForm(emptyForm);
              setCreating(true);
            }}
          >
            Nova Ação Corretiva
          </button>
        )}
      </div>

      <div className="mb-3">
        <SearchInput placeholder="Buscar por código..." />
      </div>

      {actions.length === 0 ? (
        <EmptyState title="Nenhuma ação corretiva registrada" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Abertura</th>
                <th>Origem</th>
                <th>Vínculo</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {actions.map((a) => (
                <tr key={a.id}>
                  <td className="font-medium text-gray-800">{a.code}</td>
                  <td>{formatDate(a.openedAt)}</td>
                  <td>{CORRECTIVE_ACTION_ORIGIN_LABELS[a.origin]}</td>
                  <td>{originRef(a)}</td>
                  <td>
                    <Badge className={CORRECTIVE_ACTION_STATUS_COLORS[a.status]}>{CORRECTIVE_ACTION_STATUS_LABELS[a.status]}</Badge>
                  </td>
                  <td className="whitespace-nowrap">
                    <a href={`/api/workflow/corrective-actions/${a.id}/pdf`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline text-xs mr-2">
                      PDF
                    </a>
                    <button className="text-brand-600 hover:underline text-xs" onClick={() => openDetail(a)}>
                      Abrir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <Modal title="Nova Ação Corretiva" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Origem" required>
                <select className="input" value={form.origin} onChange={(e) => setForm((f) => ({ ...f, origin: e.target.value }))}>
                  {Object.entries(CORRECTIVE_ACTION_ORIGIN_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Data de abertura" required>
                <input type="date" className="input" value={form.openedAt} onChange={(e) => setForm((f) => ({ ...f, openedAt: e.target.value }))} />
              </Field>
            </div>
            <Field label="Referência externa (se não vinculado no sistema)">
              <input className="input" value={form.externalReference} onChange={(e) => setForm((f) => ({ ...f, externalReference: e.target.value }))} />
            </Field>
            <Field label="Descrição" required>
              <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleCreate}>
              {saving ? "Salvando..." : "Abrir"}
            </button>
          </div>
        </Modal>
      )}

      {detail && (
        <Modal title={`Ação Corretiva ${detail.code}${detail.revision ? ` (R${String(detail.revision).padStart(2, "0")})` : ""}`} onClose={() => setDetail(null)}>
          <div className="space-y-5">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <p className="text-sm text-gray-700">{detail.description}</p>

            {detail.status === "ENCERRADA" && detail.closedAt && (
              <p className="text-xs text-gray-500">
                Encerrada em {formatDateTime(detail.closedAt)}
                {detail.closedBy?.name ? ` por ${detail.closedBy.name}` : ""}.
              </p>
            )}

            <div className="border-t border-gray-200 pt-4">
              <h3 className="text-sm font-semibold text-gray-800 mb-2">Análise de Causa Raiz e Plano de Ação</h3>
              {detail.status === "ENCERRADA" && !revisionGenerated ? (
                <p className="text-xs text-amber-600 mb-2">
                  Esta Ação Corretiva está encerrada. Para alterá-la, gere uma nova revisão (a versão atual será preservada como obsoleta).
                </p>
              ) : null}
              <fieldset disabled={detail.status === "ENCERRADA" && !revisionGenerated} className="space-y-2 disabled:opacity-60">
                <Field label="Análise de causa raiz">
                  <textarea className="input" rows={3} value={analysisForm.rootCauseAnalysis} onChange={(e) => setAnalysisForm((f) => ({ ...f, rootCauseAnalysis: e.target.value }))} />
                </Field>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={analysisForm.scopeReview} onChange={(e) => setAnalysisForm((f) => ({ ...f, scopeReview: e.target.checked }))} />
                  Existem não conformidades semelhantes em outros processos/áreas (análise de abrangência)
                </label>
                {analysisForm.scopeReview && (
                  <Field label="Observação da abrangência">
                    <textarea className="input" rows={2} value={analysisForm.scopeReviewNote} onChange={(e) => setAnalysisForm((f) => ({ ...f, scopeReviewNote: e.target.value }))} />
                  </Field>
                )}
                <Field label="Plano de ação">
                  <JsonRowsEditor
                    columns={[
                      { key: "action", label: "Ação", type: "textarea" },
                      { key: "responsibleId", label: "Responsável", type: "select", options: employees.map((e) => ({ value: e.id, label: e.name })) },
                      { key: "deadline", label: "Prazo", type: "date" },
                      { key: "status", label: "Status", type: "select", options: Object.entries(CORRECTIVE_ACTION_PLAN_STATUS_LABELS).map(([value, label]) => ({ value, label })) },
                    ]}
                    rows={analysisForm.actions}
                    onChange={(rows) => setAnalysisForm((f) => ({ ...f, actions: rows as typeof f.actions }))}
                  />
                </Field>
              </fieldset>
              {canManage && (
                <>
                  {detail.status === "ENCERRADA" && !revisionGenerated ? (
                    <button className="btn-secondary text-xs mt-2" disabled={saving} onClick={handleRevise}>
                      {saving ? "Gerando..." : "Gerar nova revisão"}
                    </button>
                  ) : (
                    <button className="btn-secondary text-xs mt-2" disabled={saving} onClick={handleSaveAnalysis}>
                      Salvar análise
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="border-t border-gray-200 pt-4">
              <h3 className="text-sm font-semibold text-gray-800 mb-2">Verificação de Eficácia</h3>
              {detail.effectiveness ? (
                <p className="text-xs text-gray-600">Resultado: {detail.effectiveness}</p>
              ) : (
                <div className="space-y-2">
                  <Field label="Data">
                    <input type="date" className="input" value={effForm.effectivenessAt} onChange={(e) => setEffForm((f) => ({ ...f, effectivenessAt: e.target.value }))} />
                  </Field>
                  <Field label="Evidências">
                    <textarea className="input" rows={2} value={effForm.effectivenessEvidence} onChange={(e) => setEffForm((f) => ({ ...f, effectivenessEvidence: e.target.value }))} />
                  </Field>
                  <Field label="Resultado">
                    <select className="input" value={effForm.effectiveness} onChange={(e) => setEffForm((f) => ({ ...f, effectiveness: e.target.value }))}>
                      <option value="EFICAZ">Eficaz</option>
                      <option value="NAO_EFICAZ">Não eficaz</option>
                    </select>
                  </Field>
                  {canManage && (
                    <button className="btn-primary text-xs" disabled={saving} onClick={handleEffectiveness}>
                      {saving ? "Salvando..." : "Encerrar Ação Corretiva"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
