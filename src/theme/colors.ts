export type CategoryColor = "mint" | "lavender" | "peach" | "sky" | "butter";

export const CATEGORY_ORDER: CategoryColor[] = [
  "mint",
  "lavender",
  "peach",
  "sky",
  "butter",
];

// Pastel fills with a slightly deeper companion tone for borders/accents so
// blocks stay readable without ever needing harsh colors.
export const CATEGORY_COLORS: Record<
  CategoryColor,
  { fill: string; edge: string; text: string }
> = {
  mint: { fill: "#BFE8D4", edge: "#8FCDB0", text: "#1F4636" },
  lavender: { fill: "#DCD3F2", edge: "#B7A6E3", text: "#3A2E5C" },
  peach: { fill: "#FFD9C7", edge: "#F2B393", text: "#5C3520" },
  sky: { fill: "#C7E3F5", edge: "#93C4E5", text: "#1E3D52" },
  butter: { fill: "#FBEFC3", edge: "#E7D48D", text: "#54491D" },
};

export const PALETTE = {
  paper: "#FAF9F7",
  card: "#FFFFFF",
  ink: "#2D2A32",
  muted: "#8A8794",
  line: "#EDEAE4",
  accent: "#7C6FDE",
  accentSoft: "#EAE6FB",
  done: "#4CAF8E",
};
