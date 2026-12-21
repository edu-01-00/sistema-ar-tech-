import { z } from "zod";

const optionalString = z.string().trim().optional().nullable();
const optionalDate = z.coerce.date().optional().nullable();

// ---------------------------------------------------------------------
// Análise Crítica de Pedidos
// ---------------------------------------------------------------------
export const serviceOrderCriticalAnalysisSchema = z.object({
  frequency: z.enum(["PONTUAL", "MENSAL", "TRIMESTRAL", "SEMESTRAL", "ANUAL"]),
  totalCampaigns: z.coerce.number().int().min(1, "Informe a quantidade total de campanhas."),
  scheduledStartDate: z.coerce.date({ required_error: "Informe a data prevista de início da 1ª campanha." }),
  campaignDurationDays: z.coerce.number().int().min(1, "Informe a duração da campanha em dias."),
  parameterLocals: z.record(z.enum(["CAMPO", "LABORATORIO"])).default({}),
  legislationReference: optionalString,
  clientRequirementsOk: z.coerce.boolean(),
  teamAndEquipmentOk: z.coerce.boolean(),
  hasSubcontracting: z.coerce.boolean().default(false),
  subcontractedLabName: optionalString,
});
export type ServiceOrderCriticalAnalysisInput = z.infer<typeof serviceOrderCriticalAnalysisSchema>;

// ---------------------------------------------------------------------
// Coleta e Medição em Campo
// ---------------------------------------------------------------------
export const ringelmannObservationSchema = z.object({
  time: z.string().trim().min(1),
  grade: z.enum(["PADRAO_0", "PADRAO_1", "PADRAO_2", "PADRAO_3", "PADRAO_4", "PADRAO_5"]),
  notes: optionalString,
  photoStorageKey: optionalString,
  photoFileName: optionalString,
  photoMimeType: optionalString,
});

export const fieldCollectionSchema = z.object({
  collectionPointId: optionalString,
  pointLabel: z.string().trim().min(1, "Informe o ponto/estação."),
  dayIndex: z.coerce.number().int().min(1).default(1),
  totalDays: z.coerce.number().int().min(1).default(1),
  scheduledAt: z.coerce.date({ required_error: "Informe a data/hora da coleta." }),
  technicianId: optionalString,
  equipmentIds: z.array(z.string()).default([]),
  fieldData: z.record(z.any()).optional().nullable(),
  ringelmannObservations: z.array(ringelmannObservationSchema).default([]),
  deviations: optionalString,
  gpsLatitude: optionalString,
  gpsLongitude: optionalString,
  fuelType: optionalString,
  fuelConsumptionRate: optionalString,
  operationalLoadPercent: optionalString,
  declarantName: optionalString,
  declarantRole: optionalString,
  signatureDataUrl: optionalString,
});
export type FieldCollectionInput = z.infer<typeof fieldCollectionSchema>;

export const concludeFieldCollectionSchema = z.object({
  performedAt: optionalDate,
});

// ---------------------------------------------------------------------
// Recepção de Amostras
// ---------------------------------------------------------------------
export const sampleReceptionSchema = z.object({
  receivedAt: z.coerce.date({ required_error: "Informe a data/hora do recebimento." }),
  integrity: z.enum(["INTEGRA", "ANOMALIA", "ENVIADA_SUBCONTRATADO"]),
  integrityNotes: optionalString,
});
export type SampleReceptionInput = z.infer<typeof sampleReceptionSchema>;

export const sampleDisposalSchema = z.object({
  disposal: z.enum(["GUARDADA", "DESCARTADA", "DEVOLVIDA", "ENVIADA_SUBCONTRATADO"]),
});

// ---------------------------------------------------------------------
// Ensaios, Cálculos e Relatório Final
// ---------------------------------------------------------------------
export const productionProcessCalculationsSchema = z.object({
  resultsData: z.record(z.any()).optional().nullable(),
  calculationsNotes: optionalString,
  subcontractedResultsNotes: optionalString,
});
export type ProductionProcessCalculationsInput = z.infer<typeof productionProcessCalculationsSchema>;

export const productionProcessIssueSchema = z.object({
  cqBlankOk: z.coerce.boolean(),
  cqLeakTestOk: z.coerce.boolean(),
  cqSpanOk: z.coerce.boolean(),
  cqAcousticVerificationOk: z.coerce.boolean(),
  cqDuplicateOk: z.coerce.boolean(),
  cqNotes: optionalString,
  conformityDeclaration: optionalString,
});
export type ProductionProcessIssueInput = z.infer<typeof productionProcessIssueSchema>;
