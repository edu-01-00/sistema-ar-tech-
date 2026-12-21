"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDateTime, BACKUP_SHIFT_LABELS, BACKUP_STATUS_LABELS, BACKUP_STATUS_COLORS, RESTORATION_TEST_RESULT_LABELS } from "@/lib/format";

export interface BackupLogRow {
  id: string;
  code: string;
  ranAt: string | Date;
  shift: string;
  scope: string | null;
  status: string;
  fileName: string | null;
  triggeredBy?: { name: string } | null;
  restorationTests: { id: string; testedAt: string | Date; result: string }[];
}

export interface BackupPolicyRow {
  id: string;
  enabled: boolean;
  time1: string;
  time2: string;
}

export function BackupsPanel({ logs, policy, canManage }: { logs: BackupLogRow[]; policy: BackupPolicyRow; canManage: boolean }) {
  const router = useRouter();
  const [editingPolicy, setEditingPolicy] = useState(false);
  const [policyForm, setPolicyForm] = useState({ enabled: policy.enabled, time1: policy.time1, time2: policy.time2 });
  const [registeringTest, setRegisteringTest] = useState(false);
  const [testForm, setTestForm] = useState({ backupLogId: logs[0]?.id ?? "", testedAt: "", result: "INTEGRO", notes: "" });
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lastBackup = logs[0];
  const today = new Date().toDateString();
  const ranToday = logs.some((l) => new Date(l.ranAt).toDateString() === today && l.status === "CONCLUIDO");

  async function handleRunNow() {
    setRunning(true);
    const res = await fetch("/api/workflow/backups/run", { method: "POST" });
    setRunning(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error ?? "Não foi possível executar o backup.");
      return;
    }
    router.refresh();
  }

  async function handleSavePolicy() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/workflow/backup-policy", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(policyForm) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    setEditingPolicy(false);
    router.refresh();
  }

  async function handleRegisterTest() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/workflow/restoration-tests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(testForm) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível registrar.");
      return;
    }
    setRegisteringTest(false);
    router.refresh();
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-sm font-semibold text-gray-800">Controle de Backups</h2>
        <div className="flex gap-2">
          {canManage && (
            <button className="btn-secondary text-sm" onClick={() => setRegisteringTest(true)}>
              + Registrar Teste de Restauração
            </button>
          )}
          {canManage && (
            <button className="btn-primary text-sm" disabled={running} onClick={handleRunNow}>
              {running ? "Executando..." : "Realizar Backup Agora"}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div className="border border-gray-200 rounded-md p-3">
          <p className="text-xs text-gray-500">Política ativa</p>
          <p className="text-sm font-semibold text-gray-800">{policy.enabled ? `Sim — ${policy.time1} e ${policy.time2}` : "Desativada"}</p>
          {canManage && (
            <button className="text-xs text-brand-600 hover:underline mt-1" onClick={() => setEditingPolicy(true)}>
              Editar
            </button>
          )}
        </div>
        <div className="border border-gray-200 rounded-md p-3">
          <p className="text-xs text-gray-500">Último backup</p>
          <p className="text-sm font-semibold text-gray-800">{lastBackup ? formatDateTime(lastBackup.ranAt) : "Nenhum"}</p>
        </div>
        <div className="border border-gray-200 rounded-md p-3">
          <p className="text-xs text-gray-500">Próximo agendado</p>
          <p className="text-sm font-semibold text-gray-800">{policy.enabled ? `${policy.time1} / ${policy.time2}` : "-"}</p>
        </div>
        <div className="border border-gray-200 rounded-md p-3">
          <p className="text-xs text-gray-500">Situação do dia</p>
          <Badge className={ranToday ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}>{ranToday ? "Em dia" : "Pendente"}</Badge>
        </div>
      </div>

      {error && <p className="text-xs text-red-600 mb-2">{error}</p>}

      {logs.length === 0 ? (
        <EmptyState title="Nenhum backup realizado ainda" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Data/Hora</th>
                <th>Turno</th>
                <th>Status</th>
                <th>Responsável</th>
                <th>Testes de restauração</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="font-medium text-gray-800">{l.code}</td>
                  <td>{formatDateTime(l.ranAt)}</td>
                  <td>{BACKUP_SHIFT_LABELS[l.shift]}</td>
                  <td>
                    <Badge className={BACKUP_STATUS_COLORS[l.status]}>{BACKUP_STATUS_LABELS[l.status]}</Badge>
                  </td>
                  <td>{l.triggeredBy?.name ?? "Sistema"}</td>
                  <td>{l.restorationTests.length > 0 ? l.restorationTests.map((t) => RESTORATION_TEST_RESULT_LABELS[t.result]).join(", ") : "-"}</td>
                  <td>
                    {l.fileName && (
                      <a href={`/api/workflow/backups/${l.id}/download`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline text-xs">
                        Baixar Arquivo
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingPolicy && (
        <Modal title="Política de Backup" onClose={() => setEditingPolicy(false)}>
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={policyForm.enabled} onChange={(e) => setPolicyForm((f) => ({ ...f, enabled: e.target.checked }))} />
              Backup automático ativo
            </label>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Horário 1">
                <input type="time" className="input" value={policyForm.time1} onChange={(e) => setPolicyForm((f) => ({ ...f, time1: e.target.value }))} />
              </Field>
              <Field label="Horário 2">
                <input type="time" className="input" value={policyForm.time2} onChange={(e) => setPolicyForm((f) => ({ ...f, time2: e.target.value }))} />
              </Field>
            </div>
            <button className="btn-primary w-full" disabled={saving} onClick={handleSavePolicy}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}

      {registeringTest && (
        <Modal title="Registrar Teste de Restauração" onClose={() => setRegisteringTest(false)}>
          <div className="space-y-3">
            <Field label="Backup testado" required>
              <select className="input" value={testForm.backupLogId} onChange={(e) => setTestForm((f) => ({ ...f, backupLogId: e.target.value }))}>
                {logs.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.code} — {formatDateTime(l.ranAt)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Data do teste" required>
              <input type="date" className="input" value={testForm.testedAt} onChange={(e) => setTestForm((f) => ({ ...f, testedAt: e.target.value }))} />
            </Field>
            <Field label="Resultado" required>
              <select className="input" value={testForm.result} onChange={(e) => setTestForm((f) => ({ ...f, result: e.target.value }))}>
                <option value="INTEGRO">Íntegro</option>
                <option value="FALHA">Falha</option>
              </select>
            </Field>
            <Field label="Observações">
              <textarea className="input" rows={2} value={testForm.notes} onChange={(e) => setTestForm((f) => ({ ...f, notes: e.target.value }))} />
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleRegisterTest}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
