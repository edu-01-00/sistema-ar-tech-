import { formatDateTime } from "@/lib/format";

// Exibido ao lado do título de cada seção do SGQ: "Atualizado em {data/hora} por {quem}".
export function SectionUpdatedBadge({ updatedAt, updatedByName }: { updatedAt: Date | string | null | undefined; updatedByName: string | null | undefined }) {
  if (!updatedAt) return null;
  return (
    <p className="text-xs text-gray-400 mt-0.5">
      Atualizado em {formatDateTime(updatedAt)}
      {updatedByName ? ` - ${updatedByName}` : ""}
    </p>
  );
}
