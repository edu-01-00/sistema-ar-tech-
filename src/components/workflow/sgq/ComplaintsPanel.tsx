"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { formatDate, COMPLAINT_STATUS_LABELS, COMPLAINT_STATUS_COLORS, COMPLAINT_EVALUATION_LABELS } from "@/lib/format";
import { SectionUpdatedBadge } from "@/components/workflow/SectionUpdatedBadge";

export interface ComplaintRow {
  id: string;
  code: string;
  year: number;
  status: string;
  receivedAt: string | Date;
  reportNumber: string | null;
  channel: string | null;
  description: string;
  acknowledgedAt: string | Date | null;
  evaluation: string | null;
  evaluationJustification: string | null;
  investigatorId: string | null;
  investigator?: { name: string } | null;
  finalOpinion: string | null;
  clientResponseFile: string | null;
  client?: { corporateName: string; tradeName: string | null } | null;
}

const emptyForm = { receivedAt: "", clientId: "", reportNumber: "", channel: "", description: "" };

export function ComplaintsPanel({
  complaints,
  clients,
  users,
  canManage,
  lastUpdatedAt,
  lastUpdatedByName,
}: {
  complaints: ComplaintRow[];
  clients: { id: string; corporateName: string }[];
  users: { id: string; name: string }[];
  canManage: boolean;
  lastUpdatedAt: string | Date | null;
  lastUpdatedByName: string | null;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [detail, setDetail] = useState<ComplaintRow | null>(null);
  const [evalForm, setEvalForm] = useState({ evaluation: "PROCEDENTE", evaluationJustification: "", investigatorId: "" });
  const [closeForm, setCloseForm] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/workflow/complaints", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, clientId: form.clientId || null }) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível registrar a reclamação.");
      return;
    }
    setCreating(false);
    router.refresh();
  }

  async function handleAcknowledge() {
    if (!detail) return;
    const res = await fetch(`/api/workflow/complaints/${detail.id}/acknowledge`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acknowledgedAt: new Date().toISOString() }) });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error ?? "Não foi possível confirmar o recebimento.");
      return;
    }
    router.refresh();
    setDetail(null);
  }

  async function handleEvaluate() {
    if (!detail) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/workflow/complaints/${detail.id}/evaluate`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...evalForm, investigatorId: evalForm.investigatorId || null }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível avaliar.");
      return;
    }
    router.refresh();
    setDetail(null);
  }

  async function handleGenerateActions(createTnc: boolean, createAc: boolean) {
    if (!detail) return;
    const res = await fetch(`/api/workflow/complaints/${detail.id}/generate-actions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ createTnc, createAc }) });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error ?? "Não foi possível gerar.");
      return;
    }
    window.alert("Registro(s) gerado(s) com sucesso.");
    router.refresh();
  }

  async function handleClose() {
    if (!detail) return;
    setSaving(true);
    setError(null);
    const fd = new FormData();
    fd.append("data", JSON.stringify({ finalOpinion: closeForm }));
    if (fileRef.current?.files?.[0]) fd.append("file", fileRef.current.files[0]);
    const res = await fetch(`/api/workflow/complaints/${detail.id}/close`, { method: "POST", body: fd });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível encerrar.");
      return;
    }
    router.refresh();
    setDetail(null);
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Reclamação</h2>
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
            Nova reclamação
          </button>
        )}
      </div>

      <div className="mb-3">
        <SearchInput placeholder="Buscar por código ou cliente..." />
      </div>

      {complaints.length === 0 ? (
        <EmptyState title="Nenhuma reclamação registrada" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Recebida em</th>
                <th>Cliente</th>
                <th>Canal</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium text-gray-800">{c.code}</td>
                  <td>{formatDate(c.receivedAt)}</td>
                  <td>{c.client?.tradeName || c.client?.corporateName || "-"}</td>
                  <td>{c.channel ?? "-"}</td>
                  <td>
                    <Badge className={COMPLAINT_STATUS_COLORS[c.status]}>{COMPLAINT_STATUS_LABELS[c.status]}</Badge>
                  </td>
                  <td>
                    <button
                      className="text-brand-600 hover:underline text-xs"
                      onClick={() => {
                        setDetail(c);
                        setEvalForm({ evaluation: c.evaluation ?? "PROCEDENTE", evaluationJustification: c.evaluationJustification ?? "", investigatorId: c.investigatorId ?? "" });
                        setCloseForm(c.finalOpinion ?? "");
                        setError(null);
                      }}
                    >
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
        <Modal title="Nova Reclamação" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Data de recebimento" required>
                <input type="date" className="input" value={form.receivedAt} onChange={(e) => setForm((f) => ({ ...f, receivedAt: e.target.value }))} />
              </Field>
              <Field label="Cliente">
                <select className="input" value={form.clientId} onChange={(e) => setForm((f) => ({ ...f, clientId: e.target.value }))}>
                  <option value="">-</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.corporateName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Nº do relatório">
                <input className="input" value={form.reportNumber} onChange={(e) => setForm((f) => ({ ...f, reportNumber: e.target.value }))} />
              </Field>
              <Field label="Canal">
                <input className="input" value={form.channel} onChange={(e) => setForm((f) => ({ ...f, channel: e.target.value }))} />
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
        <Modal title={`Reclamação ${detail.code}`} onClose={() => setDetail(null)}>
          <div className="space-y-5">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div>
              <p className="text-sm text-gray-700">{detail.description}</p>
              <p className="text-xs text-gray-400 mt-1">Recebida em {formatDate(detail.receivedAt)} · Canal: {detail.channel ?? "-"}</p>
            </div>

            {canManage && !detail.acknowledgedAt && (
              <button className="btn-secondary text-xs" onClick={handleAcknowledge}>
                Confirmar recebimento
              </button>
            )}
            {detail.acknowledgedAt && <p className="text-xs text-green-700">Recebimento confirmado em {formatDate(detail.acknowledgedAt)}.</p>}

            <div className="border-t border-gray-200 pt-4">
              <h3 className="text-sm font-semibold text-gray-800 mb-2">Avaliação Inicial</h3>
              <div className="space-y-2">
                <Field label="Avaliação">
                  <select className="input" value={evalForm.evaluation} onChange={(e) => setEvalForm((f) => ({ ...f, evaluation: e.target.value }))}>
                    {Object.entries(COMPLAINT_EVALUATION_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Justificativa">
                  <textarea className="input" rows={2} value={evalForm.evaluationJustification} onChange={(e) => setEvalForm((f) => ({ ...f, evaluationJustification: e.target.value }))} />
                </Field>
                <Field label="Responsável pela investigação">
                  <select className="input" value={evalForm.investigatorId} onChange={(e) => setEvalForm((f) => ({ ...f, investigatorId: e.target.value }))}>
                    <option value="">-</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <p className="text-xs text-amber-600">Atenção: o responsável pela investigação não deve ter envolvimento direto no serviço questionado (imparcialidade — ISO 7.9.6).</p>
                {canManage && (
                  <button className="btn-secondary text-xs" disabled={saving} onClick={handleEvaluate}>
                    Salvar avaliação
                  </button>
                )}
              </div>
            </div>

            {detail.evaluation === "PROCEDENTE" && canManage && (
              <div className="border-t border-gray-200 pt-4">
                <h3 className="text-sm font-semibold text-gray-800 mb-2">Gerar Ações</h3>
                <div className="flex gap-2">
                  <button className="btn-secondary text-xs" onClick={() => handleGenerateActions(true, false)}>
                    + Gerar TNC
                  </button>
                  <button className="btn-secondary text-xs" onClick={() => handleGenerateActions(false, true)}>
                    + Gerar Ação Corretiva
                  </button>
                </div>
              </div>
            )}

            <div className="border-t border-gray-200 pt-4">
              <h3 className="text-sm font-semibold text-gray-800 mb-2">Parecer Final / Resposta ao Cliente</h3>
              <div className="space-y-2">
                <Field label="Parecer final">
                  <textarea className="input" rows={3} value={closeForm} onChange={(e) => setCloseForm(e.target.value)} disabled={detail.status === "ENCERRADA"} />
                </Field>
                {detail.clientResponseFile ? (
                  <a href={`/api/workflow/complaints/${detail.id}/download`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline text-xs">
                    {detail.clientResponseFile}
                  </a>
                ) : (
                  canManage &&
                  detail.status !== "ENCERRADA" && (
                    <Field label="Evidência/comprovante (PDF)">
                      <input ref={fileRef} type="file" accept="application/pdf" className="input" />
                    </Field>
                  )
                )}
                {canManage && detail.status !== "ENCERRADA" && (
                  <button className="btn-primary text-xs" disabled={saving} onClick={handleClose}>
                    {saving ? "Salvando..." : "Encerrar Reclamação"}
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
