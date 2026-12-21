"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { FIELD_COLLECTION_STATUS_LABELS, FIELD_COLLECTION_STATUS_COLORS, RINGELMANN_GRADE_LABELS, formatDateTime } from "@/lib/format";

export interface FieldCollectionRow {
  id: string;
  code: string;
  pointLabel: string;
  dayIndex: number;
  totalDays: number;
  scheduledAt: string | Date;
  status: string;
  technician: { name: string } | null;
  samples: { id: string }[];
  serviceOrder: { code: string; matrix: string; proposal: { client: { corporateName: string } } };
}

interface RingelmannRow {
  time: string;
  grade: string;
  notes: string;
  photoStorageKey?: string | null;
  photoFileName?: string | null;
}

const FIELD_DATA_FIELDS_BY_MATRIX: Record<string, { key: string; label: string }[]> = {
  EMISSOES_ATMOSFERICAS: [
    { key: "temperaturaGases", label: "Temperatura dos Gases (°C)" },
    { key: "vazaoVolumetrica", label: "Vazão Volumétrica (Nm³/h)" },
    { key: "umidade", label: "Umidade (%)" },
    { key: "isocinetismo", label: "Isocinetismo (%)" },
    { key: "o2", label: "O2 (%)" },
    { key: "co2", label: "CO2 (%)" },
    { key: "co", label: "CO (ppm)" },
    { key: "nox", label: "NOx (ppm)" },
  ],
  QUALIDADE_AR: [
    { key: "temperatura", label: "Temperatura (°C)" },
    { key: "pressaoBarometrica", label: "Pressão Barométrica" },
    { key: "umidade", label: "Umidade (%)" },
    { key: "vento", label: "Vento" },
  ],
  RUIDO_AMBIENTAL: [
    { key: "zoneamento", label: "Zoneamento" },
    { key: "periodo", label: "Período (Diurno/Noturno)" },
    { key: "condicoesClimaticas", label: "Condições Climáticas" },
    { key: "laeq", label: "LAeq" },
    { key: "l10", label: "L10" },
    { key: "l90", label: "L90" },
  ],
};

function SignaturePad({ value, onChange }: { value: string; onChange: (dataUrl: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  function getPos(e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) {
    const rect = canvas.getBoundingClientRect();
    const point = "touches" in e ? e.touches[0] : e;
    return { x: point.clientX - rect.left, y: point.clientY - rect.top };
  }

  function start(e: React.MouseEvent | React.TouchEvent) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawing.current = true;
    const ctx = canvas.getContext("2d");
    const { x, y } = getPos(e, canvas);
    ctx?.beginPath();
    ctx?.moveTo(x, y);
  }

  function move(e: React.MouseEvent | React.TouchEvent) {
    if (!drawing.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { x, y } = getPos(e, canvas);
    if (ctx) {
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#111827";
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  function end() {
    if (!drawing.current) return;
    drawing.current = false;
    const canvas = canvasRef.current;
    if (canvas) onChange(canvas.toDataURL("image/png"));
  }

  function clear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    onChange("");
  }

  useEffect(() => {
    if (!value && canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  }, [value]);

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={320}
        height={120}
        className="border border-gray-300 rounded bg-white touch-none"
        onMouseDown={start}
        onMouseMove={move}
        onMouseUp={end}
        onMouseLeave={end}
        onTouchStart={start}
        onTouchMove={move}
        onTouchEnd={end}
      />
      <button type="button" className="text-xs text-gray-500 hover:underline mt-1" onClick={clear}>
        Limpar assinatura
      </button>
    </div>
  );
}

export function FieldCollectionsPanel({
  fieldCollections,
  technicians,
  equipments,
  canEdit,
}: {
  fieldCollections: FieldCollectionRow[];
  technicians: { id: string; name: string }[];
  equipments: { id: string; code: string; name: string }[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [matrix, setMatrix] = useState<string>("");
  const [status, setStatus] = useState<string>("AGENDADA");
  const [form, setForm] = useState({
    pointLabel: "",
    scheduledAt: "",
    technicianId: "",
    equipmentIds: [] as string[],
    deviations: "",
    gpsLatitude: "",
    gpsLongitude: "",
    fuelType: "",
    fuelConsumptionRate: "",
    operationalLoadPercent: "",
    declarantName: "",
    declarantRole: "",
  });
  const [fieldData, setFieldData] = useState<Record<string, string>>({});
  const [ringelmann, setRingelmann] = useState<RingelmannRow[]>([]);
  const [ringelmannFiles, setRingelmannFiles] = useState<Record<number, File>>({});
  const [signatureDataUrl, setSignatureDataUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [concluding, setConcluding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openEdit(id: string) {
    setEditingId(id);
    setLoadingDetail(true);
    setError(null);
    setRingelmannFiles({});
    const res = await fetch(`/api/workflow/processo-produtivo/field-collections/${id}`);
    const data = await res.json().catch(() => ({}));
    setLoadingDetail(false);
    if (!res.ok) {
      setError(data.error ?? "Não foi possível carregar a Ficha de Campo.");
      return;
    }
    const fc = data.fieldCollection;
    setMatrix(fc.serviceOrder.matrix);
    setStatus(fc.status);
    setForm({
      pointLabel: fc.pointLabel,
      scheduledAt: fc.scheduledAt ? new Date(fc.scheduledAt).toISOString().slice(0, 16) : "",
      technicianId: fc.technicianId ?? "",
      equipmentIds: (fc.equipmentIds as string[]) ?? [],
      deviations: fc.deviations ?? "",
      gpsLatitude: fc.gpsLatitude ?? "",
      gpsLongitude: fc.gpsLongitude ?? "",
      fuelType: fc.fuelType ?? "",
      fuelConsumptionRate: fc.fuelConsumptionRate ?? "",
      operationalLoadPercent: fc.operationalLoadPercent ?? "",
      declarantName: fc.declarantName ?? "",
      declarantRole: fc.declarantRole ?? "",
    });
    setFieldData((fc.fieldData as Record<string, string>) ?? {});
    setRingelmann((fc.ringelmannObservations as RingelmannRow[]) ?? []);
    setSignatureDataUrl(fc.signatureDataUrl ?? "");
  }

  function captureGps() {
    if (!navigator.geolocation) {
      window.alert("Geolocalização não suportada neste navegador.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setForm((f) => ({ ...f, gpsLatitude: String(pos.coords.latitude), gpsLongitude: String(pos.coords.longitude) })),
      () => window.alert("Não foi possível obter a localização GPS."),
    );
  }

  function addRingelmannRow() {
    setRingelmann((rows) => [...rows, { time: "", grade: "PADRAO_0", notes: "" }]);
  }

  function removeRingelmannRow(index: number) {
    setRingelmann((rows) => rows.filter((_, i) => i !== index));
    setRingelmannFiles((files) => {
      const next = { ...files };
      delete next[index];
      return next;
    });
  }

  async function handleSave() {
    if (!editingId) return;
    setSaving(true);
    setError(null);
    const fd = new FormData();
    fd.append(
      "data",
      JSON.stringify({
        pointLabel: form.pointLabel,
        scheduledAt: form.scheduledAt,
        technicianId: form.technicianId || null,
        equipmentIds: form.equipmentIds,
        fieldData,
        ringelmannObservations: ringelmann,
        deviations: form.deviations || null,
        gpsLatitude: form.gpsLatitude || null,
        gpsLongitude: form.gpsLongitude || null,
        fuelType: form.fuelType || null,
        fuelConsumptionRate: form.fuelConsumptionRate || null,
        operationalLoadPercent: form.operationalLoadPercent || null,
        declarantName: form.declarantName || null,
        declarantRole: form.declarantRole || null,
        signatureDataUrl: signatureDataUrl || null,
      }),
    );
    Object.entries(ringelmannFiles).forEach(([index, file]) => fd.append(`ringelmannPhoto_${index}`, file));

    const res = await fetch(`/api/workflow/processo-produtivo/field-collections/${editingId}`, { method: "PATCH", body: fd });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Não foi possível salvar a Ficha de Campo.");
      return false;
    }
    return true;
  }

  async function handleSaveOnly() {
    const ok = await handleSave();
    if (ok) {
      setEditingId(null);
      router.refresh();
    }
  }

  async function handleConcluir() {
    const ok = await handleSave();
    if (!ok || !editingId) return;
    setConcluding(true);
    const res = await fetch(`/api/workflow/processo-produtivo/field-collections/${editingId}/concluir`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setConcluding(false);
    if (!res.ok) {
      setError(data.error ?? "Não foi possível concluir a coleta.");
      return;
    }
    setEditingId(null);
    router.refresh();
  }

  return (
    <div className="card p-5">
      <h2 className="text-sm font-semibold text-gray-800 mb-4">Coleta e Medição em Campo</h2>
      <div className="mb-3">
        <SearchInput placeholder="Buscar por código, OS ou ponto..." />
      </div>

      {fieldCollections.length === 0 ? (
        <EmptyState title="Nenhuma ficha de coleta" description="As fichas são geradas automaticamente ao aprovar a Análise Crítica de Pedidos." />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nº OS</th>
                <th>Cliente</th>
                <th>Ponto</th>
                <th>Dia</th>
                <th>Data Agendada</th>
                <th>Técnico</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {fieldCollections.map((fc) => (
                <tr key={fc.id}>
                  <td className="font-medium text-gray-800">{fc.code}</td>
                  <td>{fc.serviceOrder.code}</td>
                  <td>{fc.serviceOrder.proposal.client.corporateName}</td>
                  <td>{fc.pointLabel}</td>
                  <td>
                    {fc.dayIndex}/{fc.totalDays}
                  </td>
                  <td>{formatDateTime(fc.scheduledAt)}</td>
                  <td>{fc.technician?.name ?? "-"}</td>
                  <td>
                    <Badge className={FIELD_COLLECTION_STATUS_COLORS[fc.status]}>{FIELD_COLLECTION_STATUS_LABELS[fc.status]}</Badge>
                  </td>
                  <td className="whitespace-nowrap space-x-2">
                    {canEdit && <button className="text-brand-600 hover:underline text-xs" onClick={() => openEdit(fc.id)}>{fc.status === "CONCLUIDA" ? "Ver/Editar" : "Preencher Ficha"}</button>}
                    <a className="text-brand-600 hover:underline text-xs" href={`/api/workflow/processo-produtivo/field-collections/${fc.id}/pdf`} target="_blank" rel="noreferrer">
                      Ficha PDF
                    </a>
                    {fc.samples.length > 0 && (
                      <a className="text-brand-600 hover:underline text-xs" href={`/api/workflow/processo-produtivo/samples/labels?fieldCollectionId=${fc.id}`} target="_blank" rel="noreferrer">
                        Etiquetas
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingId && (
        <Modal title="Ficha de Campo" onClose={() => setEditingId(null)}>
          {loadingDetail ? (
            <p className="text-sm text-gray-500">Carregando...</p>
          ) : (
            <div className="space-y-3">
              {error && <p className="text-xs text-red-600">{error}</p>}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Ponto / Estação">
                  <input className="input" value={form.pointLabel} onChange={(e) => setForm((f) => ({ ...f, pointLabel: e.target.value }))} />
                </Field>
                <Field label="Data/Hora da Coleta" required>
                  <input type="datetime-local" className="input" value={form.scheduledAt} onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))} />
                </Field>
              </div>
              <Field label="Técnico Coletor">
                <select className="input" value={form.technicianId} onChange={(e) => setForm((f) => ({ ...f, technicianId: e.target.value }))}>
                  <option value="">Selecione...</option>
                  {technicians.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Equipamentos Utilizados">
                <div className="grid grid-cols-2 gap-1 max-h-24 overflow-y-auto border rounded p-2">
                  {equipments.map((eq) => (
                    <label key={eq.id} className="flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        checked={form.equipmentIds.includes(eq.id)}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            equipmentIds: e.target.checked ? [...f.equipmentIds, eq.id] : f.equipmentIds.filter((id) => id !== eq.id),
                          }))
                        }
                      />
                      {eq.code}
                    </label>
                  ))}
                </div>
              </Field>

              <div className="border-t pt-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-gray-700">Localização (GPS)</p>
                  <button type="button" className="text-xs text-brand-600 hover:underline" onClick={captureGps}>
                    Capturar GPS
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Latitude">
                    <input className="input" value={form.gpsLatitude} onChange={(e) => setForm((f) => ({ ...f, gpsLatitude: e.target.value }))} />
                  </Field>
                  <Field label="Longitude">
                    <input className="input" value={form.gpsLongitude} onChange={(e) => setForm((f) => ({ ...f, gpsLongitude: e.target.value }))} />
                  </Field>
                </div>
              </div>

              {matrix && FIELD_DATA_FIELDS_BY_MATRIX[matrix] && (
                <div className="border-t pt-3">
                  <p className="text-xs font-medium text-gray-700 mb-2">Leituras Específicas da Matriz</p>
                  <div className="grid grid-cols-2 gap-3">
                    {FIELD_DATA_FIELDS_BY_MATRIX[matrix].map((f) => (
                      <Field key={f.key} label={f.label}>
                        <input className="input" value={fieldData[f.key] ?? ""} onChange={(e) => setFieldData((d) => ({ ...d, [f.key]: e.target.value }))} />
                      </Field>
                    ))}
                  </div>
                </div>
              )}

              {matrix === "EMISSOES_ATMOSFERICAS" && (
                <div className="border-t pt-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-gray-700">Escala de Ringelmann</p>
                    <button type="button" className="text-xs text-brand-600 hover:underline" onClick={addRingelmannRow}>
                      + Adicionar Observação
                    </button>
                  </div>
                  <div className="space-y-2">
                    {ringelmann.map((row, index) => (
                      <div key={index} className="grid grid-cols-12 gap-1 items-center text-xs">
                        <input
                          className="input col-span-2"
                          placeholder="Horário"
                          value={row.time}
                          onChange={(e) => setRingelmann((r) => r.map((item, i) => (i === index ? { ...item, time: e.target.value } : item)))}
                        />
                        <select
                          className="input col-span-3"
                          value={row.grade}
                          onChange={(e) => setRingelmann((r) => r.map((item, i) => (i === index ? { ...item, grade: e.target.value } : item)))}
                        >
                          {Object.entries(RINGELMANN_GRADE_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                        <input
                          className="input col-span-4"
                          placeholder="Observações"
                          value={row.notes}
                          onChange={(e) => setRingelmann((r) => r.map((item, i) => (i === index ? { ...item, notes: e.target.value } : item)))}
                        />
                        <input
                          type="file"
                          accept="image/*"
                          className="col-span-2 text-xs"
                          onChange={(e) => e.target.files?.[0] && setRingelmannFiles((f) => ({ ...f, [index]: e.target.files![0] }))}
                        />
                        <button type="button" className="col-span-1 text-red-600" onClick={() => removeRingelmannRow(index)}>
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Field label="Desvios de Campo">
                <textarea className="input" rows={2} value={form.deviations} onChange={(e) => setForm((f) => ({ ...f, deviations: e.target.value }))} />
              </Field>

              <div className="border-t pt-3">
                <p className="text-xs font-medium text-gray-700 mb-2">Declaração de Consumo de Combustível e Regime Operacional</p>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Tipo de Combustível">
                    <input className="input" value={form.fuelType} onChange={(e) => setForm((f) => ({ ...f, fuelType: e.target.value }))} />
                  </Field>
                  <Field label="Taxa de Consumo">
                    <input className="input" value={form.fuelConsumptionRate} onChange={(e) => setForm((f) => ({ ...f, fuelConsumptionRate: e.target.value }))} />
                  </Field>
                  <Field label="Carga Operacional (%)">
                    <input className="input" value={form.operationalLoadPercent} onChange={(e) => setForm((f) => ({ ...f, operationalLoadPercent: e.target.value }))} />
                  </Field>
                  <Field label="Responsável (Nome)">
                    <input className="input" value={form.declarantName} onChange={(e) => setForm((f) => ({ ...f, declarantName: e.target.value }))} />
                  </Field>
                  <Field label="Cargo">
                    <input className="input" value={form.declarantRole} onChange={(e) => setForm((f) => ({ ...f, declarantRole: e.target.value }))} />
                  </Field>
                </div>
                <div className="mt-2">
                  <p className="text-xs text-gray-500 mb-1">Assinatura do Responsável</p>
                  <SignaturePad value={signatureDataUrl} onChange={setSignatureDataUrl} />
                </div>
              </div>

              <div className="flex gap-2">
                <button className="btn-secondary flex-1" disabled={saving} onClick={handleSaveOnly}>
                  {saving ? "Salvando..." : "Salvar Rascunho"}
                </button>
                {status !== "CONCLUIDA" && (
                  <button className="btn-primary flex-1" disabled={saving || concluding} onClick={handleConcluir}>
                    {concluding ? "Concluindo..." : "Concluir Coleta"}
                  </button>
                )}
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
