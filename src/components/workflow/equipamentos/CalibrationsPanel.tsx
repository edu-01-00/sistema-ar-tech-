"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { CALIBRATION_OPINION_LABELS, CALIBRATION_OPINION_COLORS, formatDate } from "@/lib/format";

export interface CalibrationRow {
  id: string;
  certificateNumber: string;
  calibratingLab: string;
  accreditedRbc: boolean;
  calibrationDate: string | Date;
  nextCalibrationAt: string | Date;
  opinion: string;
  certificateFileName: string | null;
  equipment: { code: string; name: string };
}

const emptyForm = {
  equipmentId: "",
  certificateNumber: "",
  calibratingLab: "",
  accreditedRbc: true,
  calibrationDate: "",
  frequencyMonths: "12",
  ema: "",
  maxErrorFound: "",
  correctionFactorApplicable: false,
  correctionFactorValue: "",
  opinion: "APROVADO",
};

export function CalibrationsPanel({
  calibrations,
  equipments,
  canManage,
  canOpenTnc,
}: {
  calibrations: CalibrationRow[];
  equipments: { id: string; code: string; name: string }[];
  canManage: boolean;
  canOpenTnc: boolean;
}) {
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
        certificateNumber: form.certificateNumber,
        calibratingLab: form.calibratingLab,
        accreditedRbc: form.accreditedRbc,
        calibrationDate: form.calibrationDate,
        frequencyMonths: Number(form.frequencyMonths),
        ema: form.ema || null,
        maxErrorFound: form.maxErrorFound || null,
        correctionFactorApplicable: form.correctionFactorApplicable,
        correctionFactorValue: form.correctionFactorValue || null,
        opinion: form.opinion,
      }),
    );
    if (fileRef.current?.files?.[0]) fd.append("file", fileRef.current.files[0]);

    const res = await fetch("/api/workflow/equipamentos/calibrations", { method: "POST", body: fd });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar a calibração.");
      return;
    }
    setCreating(false);
    setForm(emptyForm);
    router.refresh();
  }

  async function handleOpenTnc(c: CalibrationRow) {
    const res = await fetch("/api/workflow/non-conforming-works", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        identifiedAt: new Date().toISOString(),
        sector: "Equipamento Fora de Calibração",
        origin: "Equipamento Fora de Calibração",
        affectedReference: c.equipment.code,
        description: `Equipamento ${c.equipment.code} (${c.equipment.name}) reprovado na análise crítica da calibração — certificado ${c.certificateNumber}, laboratório ${c.calibratingLab}.`,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      window.alert(data.error ?? "Não foi possível abrir o Trabalho Não Conforme.");
      return;
    }
    window.alert(`Trabalho Não Conforme ${data.work?.code ?? ""} aberto com sucesso.`);
    router.refresh();
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-sm font-semibold text-gray-800">Calibração e Análise Crítica</h2>
        {canManage && (
          <button
            className="btn-primary text-sm"
            onClick={() => {
              setForm(emptyForm);
              setCreating(true);
            }}
          >
            Nova Calibração
          </button>
        )}
      </div>

      <div className="mb-3">
        <SearchInput placeholder="Buscar por certificado ou código do equipamento..." />
      </div>

      {calibrations.length === 0 ? (
        <EmptyState title="Nenhuma calibração registrada" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Equipamento</th>
                <th>Nº Certificado</th>
                <th>Laboratório</th>
                <th>Data</th>
                <th>Próx. Calibração</th>
                <th>Parecer</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {calibrations.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium text-gray-800">{c.equipment.code}</td>
                  <td>{c.certificateNumber}</td>
                  <td>{c.calibratingLab}</td>
                  <td>{formatDate(c.calibrationDate)}</td>
                  <td>{formatDate(c.nextCalibrationAt)}</td>
                  <td>
                    <Badge className={CALIBRATION_OPINION_COLORS[c.opinion]}>{CALIBRATION_OPINION_LABELS[c.opinion]}</Badge>
                  </td>
                  <td className="whitespace-nowrap space-x-2">
                    <a className="text-brand-600 hover:underline text-xs" href={`/api/workflow/equipamentos/calibrations/${c.id}/pdf`} target="_blank" rel="noreferrer">
                      Ficha PDF
                    </a>
                    {c.certificateFileName && (
                      <a className="text-brand-600 hover:underline text-xs" href={`/api/workflow/equipamentos/calibrations/${c.id}/certificate`} target="_blank" rel="noreferrer">
                        Certificado
                      </a>
                    )}
                    {canOpenTnc && c.opinion === "REPROVADO_INTERDITAR" && (
                      <button className="text-red-600 hover:underline text-xs" onClick={() => handleOpenTnc(c)}>
                        + Abrir TNC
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
        <Modal title="Nova Calibração" onClose={() => setCreating(false)}>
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
              <Field label="Nº do Certificado" required>
                <input className="input" value={form.certificateNumber} onChange={(e) => setForm((f) => ({ ...f, certificateNumber: e.target.value }))} />
              </Field>
              <Field label="Laboratório Calibrador" required>
                <input className="input" value={form.calibratingLab} onChange={(e) => setForm((f) => ({ ...f, calibratingLab: e.target.value }))} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-xs text-gray-700">
              <input type="checkbox" checked={form.accreditedRbc} onChange={(e) => setForm((f) => ({ ...f, accreditedRbc: e.target.checked }))} />
              Acreditado RBC/ISO 17025
            </label>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Data da Calibração" required>
                <input type="date" className="input" value={form.calibrationDate} onChange={(e) => setForm((f) => ({ ...f, calibrationDate: e.target.value }))} />
              </Field>
              <Field label="Frequência (meses)" required>
                <input type="number" min={1} className="input" value={form.frequencyMonths} onChange={(e) => setForm((f) => ({ ...f, frequencyMonths: e.target.value }))} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Erro Máximo Admissível (EMA)">
                <input className="input" value={form.ema} onChange={(e) => setForm((f) => ({ ...f, ema: e.target.value }))} placeholder="Ex: ± 2,0%" />
              </Field>
              <Field label="Maior Erro + Incerteza encontrada">
                <input className="input" value={form.maxErrorFound} onChange={(e) => setForm((f) => ({ ...f, maxErrorFound: e.target.value }))} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-xs text-gray-700">
              <input type="checkbox" checked={form.correctionFactorApplicable} onChange={(e) => setForm((f) => ({ ...f, correctionFactorApplicable: e.target.checked }))} />
              Fator de correção aplicável
            </label>
            {form.correctionFactorApplicable && (
              <Field label="Valor do fator de correção">
                <input className="input" value={form.correctionFactorValue} onChange={(e) => setForm((f) => ({ ...f, correctionFactorValue: e.target.value }))} />
              </Field>
            )}
            <Field label="Anexo do Certificado (PDF)">
              <input ref={fileRef} type="file" accept="application/pdf" className="input" />
            </Field>
            <Field label="Parecer da Análise Crítica" required>
              <select className="input" value={form.opinion} onChange={(e) => setForm((f) => ({ ...f, opinion: e.target.value }))}>
                {Object.entries(CALIBRATION_OPINION_LABELS).map(([k, v]) => (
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
