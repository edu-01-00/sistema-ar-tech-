import { z } from "zod";

const optionalString = z.string().trim().optional().nullable();
const optionalDate = z.coerce.date().optional().nullable();

// ---------------------------------------------------------------------
// Registro de Equipamentos
// ---------------------------------------------------------------------
export const equipmentSchema = z.object({
  code: z.string().trim().min(1, "Informe o código do equipamento."),
  name: z.string().trim().min(2, "Informe o nome do equipamento."),
  category: z.enum(["EQUIPAMENTO", "PADRAO_REFERENCIA", "MATERIAL_REFERENCIA_CERTIFICADO", "SOFTWARE"]),
  manufacturer: optionalString,
  model: optionalString,
  serialNumber: optionalString,
  location: z.enum(["CAMPO", "LABORATORIO", "CAMPO_LABORATORIO"]),
  measuringRange: optionalString,
  resolution: optionalString,
  receivedAt: optionalDate,
  procedureReference: optionalString,
  status: z.enum(["EM_USO", "APTO", "EM_MANUTENCAO", "EM_CALIBRACAO", "FORA_DE_USO"]).optional(),
});
export type EquipmentInput = z.infer<typeof equipmentSchema>;

// ---------------------------------------------------------------------
// Calibração e Análise Crítica
// ---------------------------------------------------------------------
export const equipmentCalibrationSchema = z.object({
  equipmentId: z.string().trim().min(1, "Selecione o equipamento."),
  certificateNumber: z.string().trim().min(1, "Informe o número do certificado."),
  calibratingLab: z.string().trim().min(1, "Informe o laboratório calibrador."),
  accreditedRbc: z.coerce.boolean().default(false),
  calibrationDate: z.coerce.date({ required_error: "Informe a data da calibração." }),
  frequencyMonths: z.coerce.number().int().min(1, "Informe a frequência em meses."),
  ema: optionalString,
  maxErrorFound: optionalString,
  correctionFactorApplicable: z.coerce.boolean().default(false),
  correctionFactorValue: optionalString,
  opinion: z.enum(["APROVADO", "APROVADO_COM_RESTRICAO", "REPROVADO_INTERDITAR"]),
});
export type EquipmentCalibrationInput = z.infer<typeof equipmentCalibrationSchema>;

// ---------------------------------------------------------------------
// Verificação Intermediária
// ---------------------------------------------------------------------
export const intermediateVerificationSchema = z.object({
  equipmentId: z.string().trim().min(1, "Selecione o equipamento."),
  performedAt: z.coerce.date({ required_error: "Informe a data/hora da verificação." }),
  standardUsed: optionalString,
  nominalValue: z.coerce.number({ required_error: "Informe o valor nominal." }),
  readValue: z.coerce.number({ required_error: "Informe o valor lido." }),
  acceptanceCriteria: z.coerce.number({ required_error: "Informe o critério de aceitação." }).positive(),
  unit: optionalString,
  responsibleId: optionalString,
  maintenanceId: optionalString,
});
export type IntermediateVerificationInput = z.infer<typeof intermediateVerificationSchema>;

// ---------------------------------------------------------------------
// Manutenção
// ---------------------------------------------------------------------
export const equipmentMaintenanceSchema = z.object({
  equipmentId: z.string().trim().min(1, "Selecione o equipamento."),
  type: z.enum(["PREVENTIVA", "CORRETIVA"]),
  scheduledAt: optionalDate,
  performedAt: optionalDate,
  description: z.string().trim().min(2, "Descreva o serviço/problema."),
  executor: z.enum(["INTERNO", "EMPRESA_TERCEIRIZADA"]).default("INTERNO"),
  executorName: optionalString,
  postCheck: z.enum(["NAO_EXIGE", "EXIGE_VERIFICACAO_INTERNA", "EXIGE_NOVA_CALIBRACAO"]).default("NAO_EXIGE"),
  status: z.enum(["PROGRAMADA", "EM_ANDAMENTO", "CONCLUIDA", "ATRASADA"]).optional(),
});
export type EquipmentMaintenanceInput = z.infer<typeof equipmentMaintenanceSchema>;

// ---------------------------------------------------------------------
// Programa de Calibração — Análise Crítica
// ---------------------------------------------------------------------
export const calibrationProgramReviewSchema = z.object({
  year: z.coerce.number().int().min(2000),
  opinion: z.string().trim().min(2, "Informe o parecer da análise crítica."),
  reviewerId: optionalString,
  reviewedAt: z.coerce.date({ required_error: "Informe a data da análise." }),
});
export type CalibrationProgramReviewInput = z.infer<typeof calibrationProgramReviewSchema>;
