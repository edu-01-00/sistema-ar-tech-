"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import {
  EQUIPMENT_CATEGORY_LABELS,
  EQUIPMENT_LOCATION_LABELS,
  EQUIPMENT_STATUS_LABELS,
  EQUIPMENT_STATUS_COLORS,
  CALIBRATION_OPINION_LABELS,
  VERIFICATION_RESULT_LABELS,
  MAINTENANCE_TYPE_LABELS,
  MAINTENANCE_STATUS_LABELS,
  formatDate,
} from "@/lib/format";

export interface EquipmentRow {
  id: string;
  code: string;
  name: string;
  category: string;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  location: string;
  measuringRange: string | null;
  resolution: string | null;
  receivedAt: string | Date | null;
  procedureReference: string | null;
  status: string;
  nextCalibrationAt: string | Date | null;
  manualFileName: string | null;
  photoFileName: string | null;
}

interface EquipmentDetail extends EquipmentRow {
  calibrations: { id: string; certificateNumber: string; calibratingLab: string; calibrationDate: string; nextCalibrationAt: string; opinion: string }[];
  verifications: { id: string; code: string; performedAt: string; nominalValue: number; readValue: number; result: string; responsible: { name: string } | null }[];
  maintenances: { id: string; code: string; type: string; description: string; status: string }[];
}

const emptyForm = {
  code: "",
  name: "",
  category: "EQUIPAMENTO",
  manufacturer: "",
  model: "",
  serialNumber: "",
  location: "LABORATORIO",
  measuringRange: "",
  resolution: "",
  receivedAt: "",
  procedureReference: "",
  status: "EM_USO",
};

export function EquipmentsPanel({ equipments, canManage }: { equipments: EquipmentRow[]; canManage: boolean }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<EquipmentRow | null>(null);
  const [viewing, setViewing] = useState<EquipmentDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const manualRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  function openCreate() {
    setForm(emptyForm);
    setCreating(true);
  }

  function openEdit(e: EquipmentRow) {
    setForm({
      code: e.code,
      name: e.name,
      category: e.category,
      manufacturer: e.manufacturer ?? "",
      model: e.model ?? "",
      serialNumber: e.serialNumber ?? "",
      location: e.location,
      measuringRange: e.measuringRange ?? "",
      resolution: e.resolution ?? "",
      receivedAt: e.receivedAt ? String(e.receivedAt).slice(0, 10) : "",
      procedureReference: e.procedureReference ?? "",
      status: e.status,
    });
    setEditing(e);
  }

  async function openDetail(e: EquipmentRow) {
    setLoadingDetail(true);
    const res = await fetch(`/api/workflow/equipamentos/equipments/${e.id}`);
    setLoadingDetail(false);
    if (!res.ok) return;
    const data = await res.json();
    setViewing(data.equipment);
  }

  async function handleSubmit() {
    setSaving(true);
    setError(null);
    const fd = new FormData();
    fd.append(
      "data",
      JSON.stringify({
        code: form.code,
        name: form.name,
        category: form.category,
        manufacturer: form.manufacturer || null,
        model: form.model || null,
        serialNumber: form.serialNumber || null,
        location: form.location,
        measuringRange: form.measuringRange || null,
        resolution: form.resolution || null,
        receivedAt: form.receivedAt || null,
        procedureReference: form.procedureReference || null,
        status: form.status,
      }),
    );
    if (manualRef.current?.files?.[0]) fd.append("manual", manualRef.current.files[0]);
    if (photoRef.current?.files?.[0]) fd.append("photo", photoRef.current.files[0]);

    const url = editing ? `/api/workflow/equipamentos/equipments/${editing.id}` : "/api/workflow/equipamentos/equipments";
    const res = await fetch(url, { method: editing ? "PUT" : "POST", body: fd });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar o equipamento.");
      return;
    }
    setCreating(false);
    setEditing(null);
    router.refresh();
  }

  const open = creating || Boolean(editing);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-sm font-semibold text-gray-800">Registro de Equipamentos</h2>
        {canManage && (
          <button className="btn-primary text-sm" onClick={openCreate}>
            Novo Equipamento
          </button>
        )}
      </div>

      <div className="mb-3">
        <SearchInput placeholder="Buscar por código ou nome..." />
      </div>

      {equipments.length === 0 ? (
        <EmptyState title="Nenhum equipamento cadastrado" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Equipamento</th>
                <th>Fabricante/Modelo</th>
                <th>Local</th>
                <th>Status</th>
                <th>Próx. Calibração</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {equipments.map((e) => (
                <tr key={e.id}>
                  <td className="font-medium text-gray-800">
                    <button className="hover:underline" onClick={() => openDetail(e)}>
                      {e.code}
                    </button>
                  </td>
                  <td>{e.name}</td>
                  <td>{[e.manufacturer, e.model].filter(Boolean).join(" / ") || "-"}</td>
                  <td>{EQUIPMENT_LOCATION_LABELS[e.location]}</td>
                  <td>
                    <Badge className={EQUIPMENT_STATUS_COLORS[e.status]}>{EQUIPMENT_STATUS_LABELS[e.status]}</Badge>
                  </td>
                  <td>{e.nextCalibrationAt ? formatDate(e.nextCalibrationAt) : "-"}</td>
                  <td className="whitespace-nowrap">
                    <button className="text-brand-600 hover:underline text-xs mr-2" onClick={() => openDetail(e)}>
                      Ver Detalhes / Ficha Vida
                    </button>
                    {canManage && (
                      <button className="text-brand-600 hover:underline text-xs" onClick={() => openEdit(e)}>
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

      {open && (
        <Modal title={editing ? "Editar equipamento" : "Novo Equipamento"} onClose={() => (setCreating(false), setEditing(null))}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Código" required>
                <input className="input" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} placeholder="Ex: BAL-01" />
              </Field>
              <Field label="Categoria" required>
                <select className="input" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                  {Object.entries(EQUIPMENT_CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Nome" required>
              <input className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Fabricante">
                <input className="input" value={form.manufacturer} onChange={(e) => setForm((f) => ({ ...f, manufacturer: e.target.value }))} />
              </Field>
              <Field label="Modelo">
                <input className="input" value={form.model} onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nº de Série">
                <input className="input" value={form.serialNumber} onChange={(e) => setForm((f) => ({ ...f, serialNumber: e.target.value }))} />
              </Field>
              <Field label="Local de Utilização" required>
                <select className="input" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}>
                  {Object.entries(EQUIPMENT_LOCATION_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Faixa de Medição/Capacidade">
                <input className="input" value={form.measuringRange} onChange={(e) => setForm((f) => ({ ...f, measuringRange: e.target.value }))} />
              </Field>
              <Field label="Resolução/Exatidão">
                <input className="input" value={form.resolution} onChange={(e) => setForm((f) => ({ ...f, resolution: e.target.value }))} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Data de Recebimento/Colocação em Serviço">
                <input type="date" className="input" value={form.receivedAt} onChange={(e) => setForm((f) => ({ ...f, receivedAt: e.target.value }))} />
              </Field>
              <Field label="Status">
                <select className="input" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                  {Object.entries(EQUIPMENT_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Instrução de Operação (POP vinculado)">
              <input className="input" value={form.procedureReference} onChange={(e) => setForm((f) => ({ ...f, procedureReference: e.target.value }))} placeholder="Ex: PT-01 (código do POP na Lista Mestra)" />
            </Field>
            <Field label="Manual do Fabricante (PDF)">
              <input ref={manualRef} type="file" accept="application/pdf" className="input" />
            </Field>
            <Field label="Foto do Equipamento (JPG/PNG)">
              <input ref={photoRef} type="file" accept="image/jpeg,image/png" className="input" />
            </Field>
            <button className="btn-primary w-full" disabled={saving} onClick={handleSubmit}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </Modal>
      )}

      {(viewing || loadingDetail) && (
        <Modal title={viewing ? `Ficha Vida — ${viewing.code}` : "Carregando..."} onClose={() => setViewing(null)}>
          {!viewing ? (
            <p className="text-sm text-gray-500">Carregando...</p>
          ) : (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <p><span className="text-gray-500">Nome:</span> {viewing.name}</p>
                <p><span className="text-gray-500">Categoria:</span> {EQUIPMENT_CATEGORY_LABELS[viewing.category]}</p>
                <p><span className="text-gray-500">Fabricante/Modelo:</span> {[viewing.manufacturer, viewing.model].filter(Boolean).join(" / ") || "-"}</p>
                <p><span className="text-gray-500">Nº Série:</span> {viewing.serialNumber ?? "-"}</p>
                <p><span className="text-gray-500">Local:</span> {EQUIPMENT_LOCATION_LABELS[viewing.location]}</p>
                <p>
                  <span className="text-gray-500">Status:</span> <Badge className={EQUIPMENT_STATUS_COLORS[viewing.status]}>{EQUIPMENT_STATUS_LABELS[viewing.status]}</Badge>
                </p>
              </div>
              <div className="flex gap-3 text-xs">
                <a className="text-brand-600 hover:underline" href={`/api/workflow/equipamentos/equipments/${viewing.id}/ficha-vida`} target="_blank" rel="noreferrer">
                  Exportar Ficha Vida (PDF)
                </a>
                {viewing.manualFileName && (
                  <a className="text-brand-600 hover:underline" href={`/api/workflow/equipamentos/equipments/${viewing.id}/manual`} target="_blank" rel="noreferrer">
                    Manual do Fabricante
                  </a>
                )}
                {viewing.photoFileName && (
                  <a className="text-brand-600 hover:underline" href={`/api/workflow/equipamentos/equipments/${viewing.id}/photo`} target="_blank" rel="noreferrer">
                    Foto
                  </a>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-600 mb-1">Calibrações</p>
                <table className="table-base text-xs">
                  <thead>
                    <tr>
                      <th>Certificado</th>
                      <th>Laboratório</th>
                      <th>Data</th>
                      <th>Parecer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewing.calibrations.length === 0 ? (
                      <tr><td colSpan={4} className="text-gray-400">Nenhuma calibração.</td></tr>
                    ) : (
                      viewing.calibrations.map((c) => (
                        <tr key={c.id}>
                          <td>{c.certificateNumber}</td>
                          <td>{c.calibratingLab}</td>
                          <td>{formatDate(c.calibrationDate)}</td>
                          <td>{CALIBRATION_OPINION_LABELS[c.opinion]}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-600 mb-1">Verificações Intermediárias</p>
                <table className="table-base text-xs">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Data</th>
                      <th>Resultado</th>
                      <th>Responsável</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewing.verifications.length === 0 ? (
                      <tr><td colSpan={4} className="text-gray-400">Nenhuma verificação.</td></tr>
                    ) : (
                      viewing.verifications.map((v) => (
                        <tr key={v.id}>
                          <td>{v.code}</td>
                          <td>{formatDate(v.performedAt)}</td>
                          <td>{VERIFICATION_RESULT_LABELS[v.result]}</td>
                          <td>{v.responsible?.name ?? "-"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-600 mb-1">Manutenções</p>
                <table className="table-base text-xs">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Tipo</th>
                      <th>Descrição</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewing.maintenances.length === 0 ? (
                      <tr><td colSpan={4} className="text-gray-400">Nenhuma manutenção.</td></tr>
                    ) : (
                      viewing.maintenances.map((m) => (
                        <tr key={m.id}>
                          <td>{m.code}</td>
                          <td>{MAINTENANCE_TYPE_LABELS[m.type]}</td>
                          <td className="max-w-[12rem] truncate">{m.description}</td>
                          <td>{MAINTENANCE_STATUS_LABELS[m.status]}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
