"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import {
  MAINTENANCE_TYPE_LABELS,
  MAINTENANCE_EXECUTOR_LABELS,
  MAINTENANCE_POST_CHECK_LABELS,
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_STATUS_COLORS,
} from "@/lib/format";

export interface MaintenanceRow {
  id: string;
  code: string;
  type: string;
  scheduledAt: string | Date | null;
  performedAt: string | Date | null;
  description: string;
  executor: string;
  executorName: string | null;
  postCheck: string;
  status: string;
  serviceOrderFileName: string | null;
  equipment: { code: string; name: string };
}

const emptyForm = {
  equipmentId: "",
  type: "PREVENTIVA",
  scheduledAt: "",
  performedAt: "",
  description: "",
  executor: "INTERNO",
  executorName: "",
  postCheck: "NAO_EXIGE",
  status: "PROGRAMADA",
};

export function MaintenancePanel({ maintenances, equipments, canManage }: { maintenances: MaintenanceRow[]; equipments: { id: string; code: string; name: string }[]; canManage: boolean }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleSubmit() {
    setSaving(true);
    setError(null);
    const fd = new FormData();
    fd.append(
      "data",
      JSON.stringify({
        equipmentId: form.equipmentId,
        type: form.type,
        scheduledAt: form.scheduledAt || null,
        performedAt: form.performedAt || null,
        description: form.description,
        executor: form.executor,
        executorName: form.executorName || null,
        postCheck: form.postCheck,
        status: form.status,
      }),
    );
    if (fileRef.current?.files?.[0]) fd.append("file", fileRef.current.files[0]);

    const res = await fetch("/api/workflow/equipamentos/maintenances", { method: "POST", body: fd });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar a manutenção.");
      return;
    }
    setCreating(false);
    setForm(emptyForm);
    router.refresh();
  }

  async function handleConclude(m: MaintenanceRow) {
    if (!window.confirm(`Concluir a manutenção ${m.code}?`)) return;
    const res = await fetch(`/api/workflow/equipamentos/maintenances/${m.id}/conclude`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error ?? "Não foi possível concluir a manutenção.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-sm font-semibold text-gray-800">Manutenção</h2>
        {canManage && (
          <button
            className="btn-primary text-sm"
            onClick={() => {
              setForm(emptyForm);
              setCreating(true);
            }}
          >
            Nova Manutenção
          </button>
        )}
      </div>

      <div className="mb-3">
        <SearchInput placeholder="Buscar por código ou equipamento..." />
      </div>

      {maintenances.length === 0 ? (
        <EmptyState title="Nenhuma manutenção registrada" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Equipamento</th>
                <th>Tipo</th>
                <th>Descrição</th>
                <th>Pós-serviço</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {maintenances.map((m) => (
                <tr key={m.id}>
                  <td className="font-medium text-gray-800">{m.code}</td>
                  <td>{m.equipment.code}</td>
                  <td>{MAINTENANCE_TYPE_LABELS[m.type]}</td>
                  <td className="max-w-xs truncate">{m.description}</td>
                  <td className="text-xs">{MAINTENANCE_POST_CHECK_LABELS[m.postCheck]}</td>
                  <td>
                    <Badge className={MAINTENANCE_STATUS_COLORS[m.status]}>{MAINTENANCE_STATUS_LABELS[m.status]}</Badge>
                  </td>
                  <td className="whitespace-nowrap space-x-2">
                    {m.serviceOrderFileName && (
                      <a className="text-brand-600 hover:underline text-xs" href={`/api/workflow/equipamentos/maintenances/${m.id}/service-order`} target="_blank" rel="noreferrer">
                        Anexo
                      </a>
                    )}
                    {canManage && m.status !== "CONCLUIDA" && (
                      <button className="text-brand-600 hover:underline text-xs" onClick={() => handleConclude(m)}>
                        Concluir
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <Modal title="Nova Manutenção" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Equipamento" required>
              <select className="input" value={form.equipmentId} onChange={(e) => setForm((f) => ({ ...f, equipmentId: e.target.value }))}>
                <option value="">Selecione...</option>
                {equipments.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.code} — {e.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tipo" required>
                <select className="input" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
                  {Object.entries(MAINTENANCE_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Status">
                <select className="input" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                  {Object.entries(MAINTENANCE_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Data Prevista">
                <input type="date" className="input" value={form.scheduledAt} onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))} />
              </Field>
              <Field label="Data Realizada">
                <input type="date" className="input" value={form.performedAt} onChange={(e) => setForm((f) => ({ ...f, performedAt: e.target.value }))} />
              </Field>
            </div>
            <Field label="Descrição do Serviço/Problema" required>
              <textarea className="input" rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Executante" required>
                <select className="input" value={form.executor} onChange={(e) => setForm((f) => ({ ...f, executor: e.target.value }))}>
                  {Object.entries(MAINTENANCE_EXECUTOR_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Nome (equipe/empresa)">
                <input className="input" value={form.executorName} onChange={(e) => setForm((f) => ({ ...f, executorName: e.target.value }))} />
              </Field>
            </div>
            {form.executor === "EMPRESA_TERCEIRIZADA" && (
              <Field label="Ordem de Serviço / Nota Fiscal (PDF)">
                <input ref={fileRef} type="file" accept="application/pdf" className="input" />
              </Field>
            )}
            <Field label="Após essa manutenção, exige verificação ou calibração antes do uso?" required>
              <select className="input" value={form.postCheck} onChange={(e) => setForm((f) => ({ ...f, postCheck: e.target.value }))}>
                {Object.entries(MAINTENANCE_POST_CHECK_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleSubmit}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
