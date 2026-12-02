export const moves = ["left", "right", "forward", "back", "stay"] as const;
export const turns = ["left", "right", "front"] as const;
export const hands = ["low", "waist", "chest"] as const;

export type PortraitPlan = {
  title: string;
  observation: string;
  camera: string;
  pose: string;
  light: string;
  stop: string;
  move: (typeof moves)[number];
  shoulders: (typeof turns)[number];
  gaze: (typeof turns)[number];
  hands: (typeof hands)[number];
  settings: { label: string; value: string }[];
  dark: string;
  blur: string;
};

export const planTextKeys = [
  "title",
  "observation",
  "camera",
  "pose",
  "light",
  "stop",
  "dark",
  "blur",
] as const;

function shortText(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0 && v.length <= 420;
}

export function isPortraitPlan(v: unknown): v is PortraitPlan {
  if (typeof v !== "object" || v === null) return false;
  const p = v as Partial<PortraitPlan>;
  return (
    planTextKeys.every((key) => shortText(p[key])) &&
    moves.some((x) => x === p.move) &&
    turns.some((x) => x === p.shoulders) &&
    turns.some((x) => x === p.gaze) &&
    hands.some((x) => x === p.hands) &&
    Array.isArray(p.settings) &&
    p.settings.length >= 2 &&
    p.settings.length <= 8 &&
    p.settings.every(
      (pair) => pair && shortText(pair.label) && shortText(pair.value),
    )
  );
}
