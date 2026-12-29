// Tipos e definições compartilhadas do wizard "Criar planejamento".

export type WizardStepKey =
  | "formato"
  | "disciplinas"
  | "rotina"
  | "conhecimento"
  | "peso"
  | "periodo";

export interface WizardStep {
  key: WizardStepKey;
  label: string;
  hint: string;
}

export const DETAILED_STEPS: WizardStep[] = [
  { key: "formato", label: "Formato", hint: "Ciclo ou quadro semanal" },
  { key: "disciplinas", label: "Disciplinas", hint: "O que entra no plano" },
  { key: "rotina", label: "Rotina", hint: "Horas e dias" },
  { key: "conhecimento", label: "Conhecimento", hint: "O que você já domina" },
  { key: "peso", label: "Peso na prova", hint: "O que mais cai" },
  { key: "periodo", label: "Período", hint: "Início e término" },
];

export const SIMPLE_STEPS: WizardStep[] = DETAILED_STEPS.filter(
  (step) => step.key !== "conhecimento" && step.key !== "peso"
);

export interface DisciplineConfig {
  /** Peso da disciplina na prova (1–5). */
  importance: number;
  /** Conhecimento (1 = não conheço … 5 = domino). */
  knowledge: number;
  enabled: boolean;
}

export interface WizardSummaryData {
  formato: string;
  assuntos: string;
  disciplinas: number;
  porSemana: string;
  periodo: string;
}

export const KNOWLEDGE_LABELS = [
  "Não conheço",
  "Conheço pouco",
  "Mediano",
  "Conheço bem",
  "Domino",
];

export const IMPORTANCE_LABELS = ["Muito baixo", "Baixo", "Médio", "Alto", "Muito alto"];

export const WIZARD_DAYS = [
  { key: "seg", label: "Segunda" },
  { key: "ter", label: "Terça" },
  { key: "qua", label: "Quarta" },
  { key: "qui", label: "Quinta" },
  { key: "sex", label: "Sexta" },
  { key: "sab", label: "Sábado" },
  { key: "dom", label: "Domingo" },
] as const;
