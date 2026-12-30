export type AiTrainerSide = "left" | "right";

const AI_TRAINER_SIDE_STORAGE_KEY = "ai-trainer-fab-side";

export function loadAiTrainerSide(): AiTrainerSide {
  if (typeof window === "undefined") return "right";
  const saved = window.localStorage.getItem(AI_TRAINER_SIDE_STORAGE_KEY);
  return saved === "left" || saved === "right" ? saved : "right";
}

export function saveAiTrainerSide(side: AiTrainerSide): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(AI_TRAINER_SIDE_STORAGE_KEY, side);
}
