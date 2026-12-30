import { DisciplineWeightLevel, KnowledgeLevel } from "./types";

/** Mesma escala 1–5 usada nas etapas de Conhecimento e Peso na prova do Planejamento. */
export const KNOWLEDGE_SCALE: KnowledgeLevel[] = [
  "nunca_estudei",
  "pouco",
  "intermediario",
  "bom",
  "muito_bom",
];

export const WEIGHT_SCALE: DisciplineWeightLevel[] = [
  "muito_baixa",
  "baixa",
  "media",
  "alta",
  "muito_alta",
];

export const knowledgeToNumber = (level?: KnowledgeLevel) =>
  Math.max(1, KNOWLEDGE_SCALE.indexOf(level || "nunca_estudei") + 1);

export const numberToKnowledge = (value: number): KnowledgeLevel =>
  KNOWLEDGE_SCALE[Math.min(5, Math.max(1, Math.round(value))) - 1];

export const weightToNumber = (level?: DisciplineWeightLevel) =>
  Math.max(1, WEIGHT_SCALE.indexOf(level || "media") + 1);

export const numberToWeight = (value: number): DisciplineWeightLevel =>
  WEIGHT_SCALE[Math.min(5, Math.max(1, Math.round(value))) - 1];
