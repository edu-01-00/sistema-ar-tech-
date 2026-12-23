"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { SectionUpdatedBadge } from "@/components/workflow/SectionUpdatedBadge";
import {
  MATRIX_LABELS,
  PROFICIENCY_EVALUATION_LABELS,
  PROFICIENCY_EVALUATION_COLORS,
  PROFICIENCY_SCHEDULE_STATUS_LABELS,
  PROFICIENCY_SCHEDULE_STATUS_COLORS,
  formatDecimalComma,
} from "@/lib/format";

export interface ProficiencyScheduleRow {
  id: string;
  matrix: string;
  testName: string;
  method: string | null;
  provider: string | null;
  accredited: boolean;
  frequency: string | null;
  year: number;
  status: string | null;
}

export interface ProficiencyReportRow {
  id: string;
  code: string;
  round: string | null;
  provider: string | null;
  matrix: string;
  parameter: string;
  method: string | null;
  labCode: string | null;
  assignedValue: number | null;
  labResult: number | null;
  zScore: number | null;
  enIndex: number | null;
  evaluation: string;
  action: string | null;
}

const emptyScheduleForm = { matrix: "EMISSOES_ATMOSFERICAS", testName: "", method: "", provider: "", accredited: false, frequency: "", year: String(new Date().getFullYear()), status: "PLANEJADA" };
const emptyReportForm = { round: "", provider: "", matrix: "EMISSOES_ATMOSFERICAS", parameter: "", method: "", labCode: "", assignedValue: "", labResult: "", zScore: "", enIndex: "", evaluation: "SATISFATORIO", action: "" };

export function ProficiencyPanel({
  schedules,
  reports,
  canManage,
  lastUpdatedAt,
  lastUpdatedByName,
}: {
  schedules: ProficiencyScheduleRow[];
  reports: ProficiencyReportRow[];
  canManage: boolean;
  lastUpdatedAt: string | Date | null;
  lastUpdatedByName: string | null;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"schedule" | "reports">("schedule");
  const [creatingSchedule, setCreatingSchedule] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ProficiencyScheduleRow | null>(null);
  const [creatingReport, setCreatingReport] = useState(false);
  const [editingReport, setEditingReport] = useState<ProficiencyReportRow | null>(null);
  const [scheduleForm, setScheduleForm] = useState(emptyScheduleForm);
  const [reportForm, setReportForm] = useState(emptyReportForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openEditSchedule(s: ProficiencyScheduleRow) {
    setScheduleForm({
      matrix: s.matrix,
      testName: s.testName,
      method: s.method ?? "",
      provider: s.provider ?? "",
      accredited: s.accredited,
      frequency: s.frequency ?? "",
      year: String(s.year),
      status: s.status ?? "PLANEJADA",
    });
    setEditingSchedule(s);
  }

  async function handleSubmitSchedule() {
    setSaving(true);
    setError(null);
    const url = editingSchedule ? `/api/workflow/proficiency-schedules/${editingSchedule.id}` : "/api/workflow/proficiency-schedules";
    const res = await fetch(url, {
      method: editingSchedule ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...scheduleForm, year: Number(scheduleForm.year) }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    setCreatingSchedule(false);
    setEditingSchedule(null);
    router.refresh();
  }

  async function handleDeleteSchedule(id: string) {
    if (!window.confirm("Remover este item do cronograma?")) return;
    const res = await fetch(`/api/workflow/proficiency-schedules/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error ?? "Não foi possível remover.");
      return;
    }
    router.refresh();
  }

  function openEditReport(r: ProficiencyReportRow) {
    setReportForm({
      round: r.round ?? "",
      provider: r.provider ?? "",
      matrix: r.matrix,
      parameter: r.parameter,
      method: r.method ?? "",
      labCode: r.labCode ?? "",
      assignedValue: r.assignedValue != null ? String(r.assignedValue) : "",
      labResult: r.labResult != null ? String(r.labResult) : "",
      zScore: r.zScore != null ? String(r.zScore) : "",
      enIndex: r.enIndex != null ? String(r.enIndex) : "",
      evaluation: r.evaluation,
      action: r.action ?? "",
    });
    setEditingReport(r);
  }

  async function handleSubmitReport() {
    setSaving(true);
    setError(null);
    const payload = {
      ...reportForm,
      assignedValue: reportForm.assignedValue || null,
      labResult: reportForm.labResult || null,
      zScore: reportForm.zScore || null,
      enIndex: reportForm.enIndex || null,
    };
    const url = editingReport ? `/api/workflow/proficiency-reports/${editingReport.id}` : "/api/workflow/proficiency-reports";
    const res = await fetch(url, { method: editingReport ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    const resultData = await res.json().catch(() => ({}));
    setCreatingReport(false);
    setEditingReport(null);
    if (resultData.nonConformingWork) {
      window.alert(`Resultado insatisfatório: o Trabalho Não Conforme ${resultData.nonConformingWork.code} foi aberto automaticamente.`);
    }
    router.refresh();
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Ensaio de Proficiência</h2>
          <SectionUpdatedBadge updatedAt={lastUpdatedAt} updatedByName={lastUpdatedByName} />
        </div>
      </div>
      <div className="flex gap-1.5 mb-4">
        <button onClick={() => setTab("schedule")} className={clsx("px-3 py-1.5 rounded-md text-xs font-medium", tab === "schedule" ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600")}>
          Cronograma Anual
        </button>
        <button onClick={() => setTab("reports")} className={clsx("px-3 py-1.5 rounded-md text-xs font-medium", tab === "reports" ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600")}>
          Relatórios
        </button>
      </div>

      {tab === "schedule" ? (
        <>
          {canManage && (
            <button
              className="btn-primary text-sm mb-3"
              onClick={() => {
                setScheduleForm(emptyScheduleForm);
                setCreatingSchedule(true);
              }}
            >
              Novo item do cronograma
            </button>
          )}
          {schedules.length === 0 ? (
            <EmptyState title="Nenhum item cadastrado" />
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Ano</th>
                    <th>Matriz</th>
                    <th>Ensaio</th>
                    <th>Método</th>
                    <th>Provedor</th>
                    <th>Acreditado</th>
                    <th>Frequência</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {schedules.map((s) => (
                    <tr key={s.id}>
                      <td>{s.year}</td>
                      <td>{MATRIX_LABELS[s.matrix]}</td>
                      <td>{s.testName}</td>
                      <td>{s.method ?? "-"}</td>
                      <td>{s.provider ?? "-"}</td>
                      <td>{s.accredited ? "Sim" : "Não"}</td>
                      <td>{s.frequency ?? "-"}</td>
                      <td>
                        {s.status ? <Badge className={PROFICIENCY_SCHEDULE_STATUS_COLORS[s.status]}>{PROFICIENCY_SCHEDULE_STATUS_LABELS[s.status]}</Badge> : "-"}
                      </td>
                      <td className="whitespace-nowrap">
                        {canManage && (
                          <>
                            <button className="text-brand-600 hover:underline text-xs mr-2" onClick={() => openEditSchedule(s)}>
                              Editar
                            </button>
                            <button className="text-red-600 hover:underline text-xs" onClick={() => handleDeleteSchedule(s.id)}>
                              Remover
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <>
          {canManage && (
            <button
              className="btn-primary text-sm mb-3"
              onClick={() => {
                setReportForm(emptyReportForm);
                setCreatingReport(true);
              }}
            >
              Novo relatório
            </button>
          )}
          <div className="mb-3">
            <SearchInput placeholder="Buscar por código ou parâmetro..." />
          </div>
          {reports.length === 0 ? (
            <EmptyState title="Nenhum relatório cadastrado" />
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Rodada</th>
                    <th>Matriz</th>
                    <th>Parâmetro</th>
                    <th>Valor designado</th>
                    <th>Resultado lab.</th>
                    <th>Z/En</th>
                    <th>Avaliação</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((r) => (
                    <tr key={r.id}>
                      <td className="font-medium text-gray-800">{r.code}</td>
                      <td>{r.round ?? "-"}</td>
                      <td>{MATRIX_LABELS[r.matrix]}</td>
                      <td>{r.parameter}</td>
                      <td>{formatDecimalComma(r.assignedValue)}</td>
                      <td>{formatDecimalComma(r.labResult)}</td>
                      <td>
                        {formatDecimalComma(r.zScore)} / {formatDecimalComma(r.enIndex)}
                      </td>
                      <td>
                        <Badge className={PROFICIENCY_EVALUATION_COLORS[r.evaluation]}>{PROFICIENCY_EVALUATION_LABELS[r.evaluation]}</Badge>
                      </td>
                      <td>
                        {canManage && (
                          <button className="text-brand-600 hover:underline text-xs" onClick={() => openEditReport(r)}>
                            Editar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {(creatingSchedule || editingSchedule) && (
        <Modal title={editingSchedule ? "Editar item do Cronograma Anual" : "Novo item do Cronograma Anual"} onClose={() => (setCreatingSchedule(false), setEditingSchedule(null))}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Ensaio" required>
              <input className="input" value={scheduleForm.testName} onChange={(e) => setScheduleForm((f) => ({ ...f, testName: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Matriz" required>
                <select className="input" value={scheduleForm.matrix} onChange={(e) => setScheduleForm((f) => ({ ...f, matrix: e.target.value }))}>
                  {Object.entries(MATRIX_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Ano" required>
                <input className="input" value={scheduleForm.year} onChange={(e) => setScheduleForm((f) => ({ ...f, year: e.target.value }))} />
              </Field>
              <Field label="Método">
                <input className="input" value={scheduleForm.method} onChange={(e) => setScheduleForm((f) => ({ ...f, method: e.target.value }))} />
              </Field>
              <Field label="Provedor">
                <input className="input" value={scheduleForm.provider} onChange={(e) => setScheduleForm((f) => ({ ...f, provider: e.target.value }))} />
              </Field>
              <Field label="Frequência">
                <input className="input" value={scheduleForm.frequency} onChange={(e) => setScheduleForm((f) => ({ ...f, frequency: e.target.value }))} />
              </Field>
              <Field label="Status">
                <select className="input" value={scheduleForm.status} onChange={(e) => setScheduleForm((f) => ({ ...f, status: e.target.value }))}>
                  {Object.entries(PROFICIENCY_SCHEDULE_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={scheduleForm.accredited} onChange={(e) => setScheduleForm((f) => ({ ...f, accredited: e.target.checked }))} />
              Acreditado
            </label>
            <button className="btn-primary w-full" disabled={saving} onClick={handleSubmitSchedule}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}

      {(creatingReport || editingReport) && (
        <Modal title={editingReport ? "Editar relatório" : "Novo relatório de proficiência"} onClose={() => (setCreatingReport(false), setEditingReport(null))}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Rodada">
                <input className="input" value={reportForm.round} onChange={(e) => setReportForm((f) => ({ ...f, round: e.target.value }))} />
              </Field>
              <Field label="Provedor">
                <input className="input" value={reportForm.provider} onChange={(e) => setReportForm((f) => ({ ...f, provider: e.target.value }))} />
              </Field>
              <Field label="Matriz" required>
                <select className="input" value={reportForm.matrix} onChange={(e) => setReportForm((f) => ({ ...f, matrix: e.target.value }))}>
                  {Object.entries(MATRIX_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Parâmetro" required>
                <input className="input" value={reportForm.parameter} onChange={(e) => setReportForm((f) => ({ ...f, parameter: e.target.value }))} />
              </Field>
              <Field label="Método">
                <input className="input" value={reportForm.method} onChange={(e) => setReportForm((f) => ({ ...f, method: e.target.value }))} />
              </Field>
              <Field label="Código do laboratório">
                <input className="input" value={reportForm.labCode} onChange={(e) => setReportForm((f) => ({ ...f, labCode: e.target.value }))} />
              </Field>
              <Field label="Valor designado">
                <input className="input" value={reportForm.assignedValue} onChange={(e) => setReportForm((f) => ({ ...f, assignedValue: e.target.value }))} />
              </Field>
              <Field label="Resultado do laboratório">
                <input className="input" value={reportForm.labResult} onChange={(e) => setReportForm((f) => ({ ...f, labResult: e.target.value }))} />
              </Field>
              <Field label="Índice Z">
                <input className="input" value={reportForm.zScore} onChange={(e) => setReportForm((f) => ({ ...f, zScore: e.target.value }))} />
              </Field>
              <Field label="Índice En">
                <input className="input" value={reportForm.enIndex} onChange={(e) => setReportForm((f) => ({ ...f, enIndex: e.target.value }))} />
              </Field>
              <Field label="Avaliação" required>
                <select className="input" value={reportForm.evaluation} onChange={(e) => setReportForm((f) => ({ ...f, evaluation: e.target.value }))}>
                  {Object.entries(PROFICIENCY_EVALUATION_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Ação">
              <textarea className="input" rows={2} value={reportForm.action} onChange={(e) => setReportForm((f) => ({ ...f, action: e.target.value }))} />
            </Field>
            {!editingReport && (
              <p className="text-xs text-amber-600">Se a avaliação for &quot;Insatisfatório&quot;, um Trabalho Não Conforme será aberto automaticamente.</p>
            )}
            <button className="btn-primary w-full" disabled={saving} onClick={handleSubmitReport}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
