"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { formatDate, NON_CONFORMING_WORK_STATUS_LABELS, NON_CONFORMING_WORK_STATUS_COLORS } from "@/lib/format";

export interface NonConformingWorkRow {
  id: string;
  code: string;
  year: number;
  status: string;
  identifiedAt: string | Date;
  sector: string | null;
  origin: string | null;
  affectedReference: string | null;
  description: string;
  containmentActions: string | null;
  hadImpact: boolean | null;
  affectedReports: string | null;
  clientNotifiedAt: string | Date | null;
  recurrence: string | null;
}

const emptyForm = { identifiedAt: "", sector: "", origin: "", affectedReference: "", description: "" };

export function NonConformingWorksPanel({
  works,
  users,
  canManage,
}: {
  works: NonConformingWorkRow[];
  users: { id: string; name: string }[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [detail, setDetail] = useState<NonConformingWorkRow | null>(null);
  const [containmentForm, setContainmentForm] = useState({ containmentActions: "", hadImpact: false, affectedReports: "" });
  const [notifForm, setNotifForm] = useState({ clientNotifiedAt: "", revisedReport: "" });
  const notifFileRef = useRef<HTMLInputElement>(null);
  const [decisionForm, setDecisionForm] = useState({ authorizedById: "", authorizedAt: "", recurrence: "CORRECAO_PONTUAL" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/workflow/non-conforming-works", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível registrar.");
      return;
    }
    setCreating(false);
    router.refresh();
  }

  function openDetail(w: NonConformingWorkRow) {
    setDetail(w);
    setContainmentForm({ containmentActions: w.containmentActions ?? "", hadImpact: w.hadImpact ?? false, affectedReports: w.affectedReports ?? "" });
    setNotifForm({ clientNotifiedAt: "", revisedReport: "" });
    setDecisionForm({ authorizedById: "", authorizedAt: "", recurrence: "CORRECAO_PONTUAL" });
    setError(null);
  }

  async function handleContainment() {
    if (!detail) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/non-conforming-works/${detail.id}/containment`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(containmentForm) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    router.refresh();
    setDetail(null);
  }

  async function handleNotification() {
    if (!detail) return;
    setSaving(true);
    setError(null);
    const fd = new FormData();
    fd.append("data", JSON.stringify(notifForm));
    if (notifFileRef.current?.files?.[0]) fd.append("file", notifFileRef.current.files[0]);
    const res = await fetch(`/api/workflow/non-conforming-works/${detail.id}/notification`, { method: "POST", body: fd });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    router.refresh();
    setDetail(null);
  }

  async function handleDecision() {
    if (!detail) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/non-conforming-works/${detail.id}/decision`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(decisionForm) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    const result = await res.json();
    if (result.correctiveAction) window.alert(`Ação Corretiva ${result.correctiveAction.code} gerada automaticamente.`);
    router.refresh();
    setDetail(null);
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-sm font-semibold text-gray-800">Trabalho Não Conforme</h2>
        {canManage && (
          <button
            className="btn-primary text-sm"
            onClick={() => {
              setForm(emptyForm);
              setCreating(true);
            }}
          >
            Novo TNC
          </button>
        )}
      </div>

      <div className="mb-3">
        <SearchInput placeholder="Buscar por código..." />
      </div>

      {works.length === 0 ? (
        <EmptyState title="Nenhum TNC registrado" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Identificado em</th>
                <th>Setor</th>
                <th>Referência afetada</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {works.map((w) => (
                <tr key={w.id}>
                  <td className="font-medium text-gray-800">{w.code}</td>
                  <td>{formatDate(w.identifiedAt)}</td>
                  <td>{w.sector ?? "-"}</td>
                  <td>{w.affectedReference ?? "-"}</td>
                  <td>
                    <Badge className={NON_CONFORMING_WORK_STATUS_COLORS[w.status]}>{NON_CONFORMING_WORK_STATUS_LABELS[w.status]}</Badge>
                  </td>
                  <td>
                    <button className="text-brand-600 hover:underline text-xs" onClick={() => openDetail(w)}>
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
        <Modal title="Novo Trabalho Não Conforme" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Data de identificação" required>
                <input type="date" className="input" value={form.identifiedAt} onChange={(e) => setForm((f) => ({ ...f, identifiedAt: e.target.value }))} />
              </Field>
              <Field label="Setor/Atividade">
                <input className="input" value={form.sector} onChange={(e) => setForm((f) => ({ ...f, sector: e.target.value }))} />
              </Field>
              <Field label="Origem">
                <input className="input" value={form.origin} onChange={(e) => setForm((f) => ({ ...f, origin: e.target.value }))} />
              </Field>
              <Field label="Nº amostra/relatório/equipamento">
                <input className="input" value={form.affectedReference} onChange={(e) => setForm((f) => ({ ...f, affectedReference: e.target.value }))} />
              </Field>
            </div>
            <Field label="Descrição" required>
              <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleCreate}>
              {saving ? "Salvando..." : "Registrar"}
            </button>
          </div>
        </Modal>
      )}

      {detail && (
        <Modal title={`TNC ${detail.code}`} onClose={() => setDetail(null)}>
          <div className="space-y-5">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <p className="text-sm text-gray-700">{detail.description}</p>

            <div className="border-t border-gray-200 pt-4">
              <h3 className="text-sm font-semibold text-gray-800 mb-2">Contenção Imediata</h3>
              <div className="space-y-2">
                <Field label="Ações tomadas">
                  <textarea className="input" rows={2} value={containmentForm.containmentActions} onChange={(e) => setContainmentForm((f) => ({ ...f, containmentActions: e.target.value }))} />
                </Field>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={containmentForm.hadImpact} onChange={(e) => setContainmentForm((f) => ({ ...f, hadImpact: e.target.checked }))} />
                  Houve impacto em resultados anteriores
                </label>
                {containmentForm.hadImpact && (
                  <Field label="Relatórios afetados">
                    <input className="input" value={containmentForm.affectedReports} onChange={(e) => setContainmentForm((f) => ({ ...f, affectedReports: e.target.value }))} />
                  </Field>
                )}
                {canManage && (
                  <button className="btn-secondary text-xs" disabled={saving} onClick={handleContainment}>
                    Salvar contenção
                  </button>
                )}
              </div>
            </div>

            {detail.hadImpact && (
              <div className="border-t border-gray-200 pt-4">
                <h3 className="text-sm font-semibold text-gray-800 mb-2">Notificação ao Cliente</h3>
                <div className="space-y-2">
                  <Field label="Data de notificação">
                    <input type="date" className="input" value={notifForm.clientNotifiedAt} onChange={(e) => setNotifForm((f) => ({ ...f, clientNotifiedAt: e.target.value }))} />
                  </Field>
                  <Field label="Relatório cancelado/revisado">
                    <input className="input" value={notifForm.revisedReport} onChange={(e) => setNotifForm((f) => ({ ...f, revisedReport: e.target.value }))} />
                  </Field>
                  <Field label="Comprovante (PDF)">
                    <input ref={notifFileRef} type="file" accept="application/pdf" className="input" />
                  </Field>
                  {canManage && (
                    <button className="btn-secondary text-xs" disabled={saving} onClick={handleNotification}>
                      Salvar notificação
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="border-t border-gray-200 pt-4">
              <h3 className="text-sm font-semibold text-gray-800 mb-2">Decisão de Aceitabilidade / Recorrência</h3>
              <div className="space-y-2">
                <Field label="Responsável técnico que autorizou retomada">
                  <select className="input" value={decisionForm.authorizedById} onChange={(e) => setDecisionForm((f) => ({ ...f, authorizedById: e.target.value }))}>
                    <option value="">-</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Data">
                  <input type="date" className="input" value={decisionForm.authorizedAt} onChange={(e) => setDecisionForm((f) => ({ ...f, authorizedAt: e.target.value }))} />
                </Field>
                <Field label="Avaliação de recorrência">
                  <select className="input" value={decisionForm.recurrence} onChange={(e) => setDecisionForm((f) => ({ ...f, recurrence: e.target.value }))}>
                    <option value="CORRECAO_PONTUAL">Apenas correção pontual (encerra)</option>
                    <option value="REQUER_ACAO_CORRETIVA">Requer ação corretiva</option>
                  </select>
                </Field>
                {canManage && detail.status !== "ENCERRADO" && (
                  <button className="btn-primary text-xs" disabled={saving} onClick={handleDecision}>
                    {saving ? "Salvando..." : "Confirmar decisão"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
