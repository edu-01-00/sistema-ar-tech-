"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { JsonRowsEditor } from "@/components/workflow/JsonRowsEditor";
import { PERSONNEL_AUTHORIZATION_STATUS_LABELS, PERSONNEL_AUTHORIZATION_STATUS_COLORS } from "@/lib/format";

export interface TrainingRecordRow {
  id: string;
  code: string;
  employeeId: string;
  employee: { name: string; position: string | null; sector: string | null };
  trainings: unknown;
  supervisions: unknown;
  competencyChecklist: unknown;
  conclusion: string | null;
}

export interface PersonnelAuthorizationRow {
  id: string;
  employeeId: string;
  employee: { name: string };
  role: string | null;
  education: string | null;
  authorizedActivity: string;
  status: string;
  trainingRecord?: { code: string } | null;
}

const emptyTrainingForm = { employeeId: "", trainings: [] as Record<string, string | boolean>[], supervisions: [] as Record<string, string | boolean>[], competencyChecklist: [] as Record<string, string | boolean>[], conclusion: "" };
const emptyAuthForm = { employeeId: "", role: "", education: "", authorizedActivity: "", authorizedAt: "", status: "EM_SUPERVISAO", trainingRecordId: "" };

export function TrainingsPanel({
  records,
  authorizations,
  employees,
  canManage,
}: {
  records: TrainingRecordRow[];
  authorizations: PersonnelAuthorizationRow[];
  employees: { id: string; name: string }[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"records" | "auth">("records");
  const [creatingRecord, setCreatingRecord] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TrainingRecordRow | null>(null);
  const [recordForm, setRecordForm] = useState(emptyTrainingForm);
  const [creatingAuth, setCreatingAuth] = useState(false);
  const [editingAuth, setEditingAuth] = useState<PersonnelAuthorizationRow | null>(null);
  const [authForm, setAuthForm] = useState(emptyAuthForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openEditRecord(r: TrainingRecordRow) {
    setRecordForm({
      employeeId: r.employeeId,
      trainings: (r.trainings as Record<string, string | boolean>[]) ?? [],
      supervisions: (r.supervisions as Record<string, string | boolean>[]) ?? [],
      competencyChecklist: (r.competencyChecklist as Record<string, string | boolean>[]) ?? [],
      conclusion: r.conclusion ?? "",
    });
    setEditingRecord(r);
  }

  async function handleSubmitRecord() {
    setSaving(true);
    setError(null);
    const url = editingRecord ? `/api/workflow/trainings/${editingRecord.id}` : "/api/workflow/trainings";
    const res = await fetch(url, { method: editingRecord ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...recordForm, conclusion: recordForm.conclusion || null }) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    setCreatingRecord(false);
    setEditingRecord(null);
    router.refresh();
  }

  function openEditAuth(a: PersonnelAuthorizationRow) {
    setAuthForm({
      employeeId: a.employeeId,
      role: a.role ?? "",
      education: a.education ?? "",
      authorizedActivity: a.authorizedActivity,
      authorizedAt: "",
      status: a.status,
      trainingRecordId: "",
    });
    setEditingAuth(a);
  }

  async function handleSubmitAuth() {
    setSaving(true);
    setError(null);
    const url = editingAuth ? `/api/workflow/personnel-authorizations/${editingAuth.id}` : "/api/workflow/personnel-authorizations";
    const res = await fetch(url, { method: editingAuth ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...authForm, authorizedAt: authForm.authorizedAt || null, trainingRecordId: authForm.trainingRecordId || null }) });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar.");
      return;
    }
    setCreatingAuth(false);
    setEditingAuth(null);
    router.refresh();
  }

  return (
    <div className="card p-5">
      <h2 className="text-sm font-semibold text-gray-800 mb-3">Treinamentos</h2>
      <div className="flex gap-1.5 mb-4">
        <button onClick={() => setTab("records")} className={clsx("px-3 py-1.5 rounded-md text-xs font-medium", tab === "records" ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600")}>
          Registros e Treinamentos
        </button>
        <button onClick={() => setTab("auth")} className={clsx("px-3 py-1.5 rounded-md text-xs font-medium", tab === "auth" ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600")}>
          Autorização de Pessoal
        </button>
      </div>

      {tab === "records" ? (
        <>
          {canManage && (
            <button
              className="btn-primary text-sm mb-3"
              onClick={() => {
                setRecordForm(emptyTrainingForm);
                setCreatingRecord(true);
              }}
            >
              Novo registro de treinamento
            </button>
          )}
          <div className="mb-3">
            <SearchInput placeholder="Buscar por código ou colaborador..." />
          </div>
          {records.length === 0 ? (
            <EmptyState title="Nenhum registro cadastrado" />
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Colaborador</th>
                    <th>Cargo/Setor</th>
                    <th>Conclusão</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.id}>
                      <td className="font-medium text-gray-800">{r.code}</td>
                      <td>{r.employee.name}</td>
                      <td>
                        {r.employee.position} / {r.employee.sector}
                      </td>
                      <td>{r.conclusion ?? "-"}</td>
                      <td className="whitespace-nowrap">
                        <a href={`/api/workflow/trainings/${r.id}/pdf`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline text-xs mr-2">
                          PDF
                        </a>
                        {canManage && (
                          <button className="text-brand-600 hover:underline text-xs" onClick={() => openEditRecord(r)}>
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
      ) : (
        <>
          {canManage && (
            <button
              className="btn-primary text-sm mb-3"
              onClick={() => {
                setAuthForm(emptyAuthForm);
                setCreatingAuth(true);
              }}
            >
              Nova autorização
            </button>
          )}
          {authorizations.length === 0 ? (
            <EmptyState title="Nenhuma autorização cadastrada" />
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Colaborador</th>
                    <th>Função</th>
                    <th>Atividade autorizada</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {authorizations.map((a) => (
                    <tr key={a.id}>
                      <td className="font-medium text-gray-800">{a.employee.name}</td>
                      <td>{a.role ?? "-"}</td>
                      <td>{a.authorizedActivity}</td>
                      <td>
                        <Badge className={PERSONNEL_AUTHORIZATION_STATUS_COLORS[a.status]}>{PERSONNEL_AUTHORIZATION_STATUS_LABELS[a.status]}</Badge>
                      </td>
                      <td>
                        {canManage && (
                          <button className="text-brand-600 hover:underline text-xs" onClick={() => openEditAuth(a)}>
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

      {(creatingRecord || editingRecord) && (
        <Modal title={editingRecord ? "Editar registro de treinamento" : "Novo registro de treinamento"} onClose={() => (setCreatingRecord(false), setEditingRecord(null))}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Colaborador" required>
              <select className="input" value={recordForm.employeeId} onChange={(e) => setRecordForm((f) => ({ ...f, employeeId: e.target.value }))} disabled={Boolean(editingRecord)}>
                <option value="">-</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Treinamentos">
              <JsonRowsEditor
                columns={[
                  { key: "topic", label: "Tema" },
                  { key: "type", label: "Tipo" },
                  { key: "place", label: "Local" },
                  { key: "date", label: "Data", type: "date" },
                  { key: "effective", label: "Eficaz", type: "checkbox" },
                ]}
                rows={recordForm.trainings}
                onChange={(rows) => setRecordForm((f) => ({ ...f, trainings: rows }))}
              />
            </Field>
            <Field label="Supervisão">
              <JsonRowsEditor
                columns={[
                  { key: "activity", label: "Atividade" },
                  { key: "opinion", label: "Parecer", type: "select", options: [{ value: "Apto", label: "Apto" }, { value: "Necessita supervisão", label: "Necessita supervisão" }, { value: "Novo treinamento", label: "Novo treinamento" }] },
                  { key: "notes", label: "Observações" },
                ]}
                rows={recordForm.supervisions}
                onChange={(rows) => setRecordForm((f) => ({ ...f, supervisions: rows }))}
              />
            </Field>
            <Field label="Monitoramento de Competência">
              <JsonRowsEditor
                columns={[
                  { key: "item", label: "Item" },
                  { key: "conformity", label: "Conformidade", type: "select", options: [{ value: "Conforme", label: "Conforme" }, { value: "Não conforme", label: "Não conforme" }, { value: "Não aplicável", label: "Não aplicável" }] },
                  { key: "opinion", label: "Parecer" },
                ]}
                rows={recordForm.competencyChecklist}
                onChange={(rows) => setRecordForm((f) => ({ ...f, competencyChecklist: rows }))}
              />
            </Field>
            <Field label="Conclusão">
              <select className="input" value={recordForm.conclusion} onChange={(e) => setRecordForm((f) => ({ ...f, conclusion: e.target.value }))}>
                <option value="">Pendente</option>
                <option value="APROVADO">Aprovado</option>
                <option value="REPROVADO">Reprovado</option>
              </select>
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleSubmitRecord}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}

      {(creatingAuth || editingAuth) && (
        <Modal title={editingAuth ? "Editar autorização" : "Nova Autorização de Pessoal"} onClose={() => (setCreatingAuth(false), setEditingAuth(null))}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Colaborador" required>
              <select className="input" value={authForm.employeeId} onChange={(e) => setAuthForm((f) => ({ ...f, employeeId: e.target.value }))}>
                <option value="">-</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Função">
                <input className="input" value={authForm.role} onChange={(e) => setAuthForm((f) => ({ ...f, role: e.target.value }))} />
              </Field>
              <Field label="Escolaridade">
                <input className="input" value={authForm.education} onChange={(e) => setAuthForm((f) => ({ ...f, education: e.target.value }))} />
              </Field>
            </div>
            <Field label="Atividade autorizada" required>
              <input className="input" value={authForm.authorizedActivity} onChange={(e) => setAuthForm((f) => ({ ...f, authorizedActivity: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Data de autorização">
                <input type="date" className="input" value={authForm.authorizedAt} onChange={(e) => setAuthForm((f) => ({ ...f, authorizedAt: e.target.value }))} />
              </Field>
              <Field label="Status" required>
                <select className="input" value={authForm.status} onChange={(e) => setAuthForm((f) => ({ ...f, status: e.target.value }))}>
                  {Object.entries(PERSONNEL_AUTHORIZATION_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <button className="btn-primary w-full" disabled={saving} onClick={handleSubmitAuth}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
