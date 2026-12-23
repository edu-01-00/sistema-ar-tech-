"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { SectionUpdatedBadge } from "@/components/workflow/SectionUpdatedBadge";
import { formatDate } from "@/lib/format";

export interface ExternalDocumentRow {
  id: string;
  document: string;
  controlledBy: string | null;
  registeredAt: string | Date | null;
  updatedAt2: string | Date | null;
  returnedAt: string | Date | null;
  placeUsed: string | null;
  externalLink: string | null;
  fileName: string | null;
}

const emptyForm = { document: "", controlledBy: "", registeredAt: "", updatedAtReference: "", returnedAt: "", placeUsed: "", externalLink: "" };

export function ExternalDocumentsPanel({ documents, canManage, lastUpdatedAt, lastUpdatedByName }: { documents: ExternalDocumentRow[]; canManage: boolean; lastUpdatedAt: string | Date | null; lastUpdatedByName: string | null }) {
  const router = useRouter();
  const [editing, setEditing] = useState<ExternalDocumentRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function openEdit(doc: ExternalDocumentRow) {
    setForm({
      document: doc.document,
      controlledBy: doc.controlledBy ?? "",
      registeredAt: doc.registeredAt ? String(doc.registeredAt).slice(0, 10) : "",
      updatedAtReference: doc.updatedAt2 ? String(doc.updatedAt2).slice(0, 10) : "",
      returnedAt: doc.returnedAt ? String(doc.returnedAt).slice(0, 10) : "",
      placeUsed: doc.placeUsed ?? "",
      externalLink: doc.externalLink ?? "",
    });
    setEditing(doc);
  }

  async function handleSubmit() {
    setSaving(true);
    setError(null);
    const fd = new FormData();
    fd.append(
      "data",
      JSON.stringify({
        document: form.document,
        controlledBy: form.controlledBy || null,
        registeredAt: form.registeredAt || null,
        updatedAtReference: form.updatedAtReference || null,
        returnedAt: form.returnedAt || null,
        placeUsed: form.placeUsed || null,
        externalLink: form.externalLink || null,
      }),
    );
    if (fileRef.current?.files?.[0]) fd.append("file", fileRef.current.files[0]);

    const url = editing ? `/api/workflow/external-documents/${editing.id}` : "/api/workflow/external-documents";
    const res = await fetch(url, { method: editing ? "PUT" : "POST", body: fd });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Não foi possível salvar o documento.");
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
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Controle de Documento Externo</h2>
          <p className="text-xs text-gray-500 mt-0.5">Normas, exigências de clientes e demais documentos de origem externa.</p>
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
            Novo documento externo
          </button>
        )}
      </div>

      <div className="mb-4">
        <SearchInput placeholder="Buscar por nome do documento..." />
      </div>

      {documents.length === 0 ? (
        <EmptyState title="Nenhum documento externo cadastrado" />
      ) : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Documento</th>
                <th>Controlado por</th>
                <th>Registro</th>
                <th>Atualização</th>
                <th>Devolução</th>
                <th>Local utilizado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {documents.map((d) => (
                <tr key={d.id}>
                  <td className="font-medium text-gray-800">{d.document}</td>
                  <td>{d.controlledBy ?? "-"}</td>
                  <td>{d.registeredAt ? formatDate(d.registeredAt) : "-"}</td>
                  <td>{d.updatedAt2 ? formatDate(d.updatedAt2) : "-"}</td>
                  <td>{d.returnedAt ? formatDate(d.returnedAt) : "-"}</td>
                  <td>{d.placeUsed ?? "-"}</td>
                  <td className="whitespace-nowrap">
                    {d.fileName && (
                      <a href={`/api/workflow/external-documents/${d.id}/download`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline text-xs mr-2">
                        Arquivo
                      </a>
                    )}
                    {d.externalLink && (
                      <a href={d.externalLink} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline text-xs mr-2">
                        Link
                      </a>
                    )}
                    {canManage && (
                      <button className="text-brand-600 hover:underline text-xs" onClick={() => openEdit(d)}>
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
        <Modal title={editing ? "Editar documento externo" : "Novo documento externo"} onClose={() => (setCreating(false), setEditing(null))}>
          <div className="space-y-3">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Field label="Documento" required>
              <input className="input" value={form.document} onChange={(e) => setForm((f) => ({ ...f, document: e.target.value }))} />
            </Field>
            <Field label="Controlado por">
              <input className="input" value={form.controlledBy} onChange={(e) => setForm((f) => ({ ...f, controlledBy: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Data de registro">
                <input type="date" className="input" value={form.registeredAt} onChange={(e) => setForm((f) => ({ ...f, registeredAt: e.target.value }))} />
              </Field>
              <Field label="Data de atualização">
                <input type="date" className="input" value={form.updatedAtReference} onChange={(e) => setForm((f) => ({ ...f, updatedAtReference: e.target.value }))} />
              </Field>
              <Field label="Data de devolução">
                <input type="date" className="input" value={form.returnedAt} onChange={(e) => setForm((f) => ({ ...f, returnedAt: e.target.value }))} />
              </Field>
            </div>
            <Field label="Local utilizado">
              <input className="input" value={form.placeUsed} onChange={(e) => setForm((f) => ({ ...f, placeUsed: e.target.value }))} />
            </Field>
            <Field label="Link externo">
              <input className="input" value={form.externalLink} onChange={(e) => setForm((f) => ({ ...f, externalLink: e.target.value }))} />
            </Field>
            <Field label="Arquivo PDF (opcional)">
              <input ref={fileRef} type="file" accept="application/pdf" className="input" />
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
