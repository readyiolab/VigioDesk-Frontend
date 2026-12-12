import type { DiagramPage, ThemeId } from "./model";

export type DiagramTheme = {
  id: ThemeId;
  label: string;
  fontFamily: string;
  background: string;
  gridColor: string;
  defaultFill: string;
  defaultStroke: string;
  defaultFontColor: string;
  edgeStroke: string;
  edgeStyle: "orthogonal" | "straight" | "entityRelation" | "elbow";
  rounded: boolean;
  shadow: boolean;
  sketch?: boolean;
  strokeWidth: number;
  preview: { fills: string[] };
};

export type ColorPaletteDef = {
  id: string;
  label: string;
  fills: string[];
  strokes: string[];
  fontColor: string;
};

export const CLASSIC_COLOR_PALETTES: ColorPaletteDef[] = [
  {
    id: "sand",
    label: "Sand",
    fills: ["#f5f0e6", "#e8dcc8", "#d6c3a5", "#c2a882"],
    strokes: ["#8c7355", "#7a6248", "#69523b", "#574330"],
    fontColor: "#2d241c",
  },
  {
    id: "teal",
    label: "Teal",
    fills: ["#e0f2f1", "#b2dfdb", "#80cbc4", "#4db6ac"],
    strokes: ["#00796b", "#00695c", "#004d40", "#004d40"],
    fontColor: "#0f2926",
  },
  {
    id: "navy",
    label: "Navy",
    fills: ["#e8edf7", "#c5d1eb", "#9bb0dc", "#6f8ec9"],
    strokes: ["#1e3a8a", "#1e40af", "#1d4ed8", "#172554"],
    fontColor: "#0f172a",
  },
  {
    id: "sage",
    label: "Sage",
    fills: ["#edf3ed", "#d4e3d4", "#b5cfb5", "#93b893"],
    strokes: ["#4a6b4a", "#3d5a3d", "#2f482f", "#243824"],
    fontColor: "#1b2e1b",
  },
  {
    id: "cream",
    label: "Cream",
    fills: ["#fffdf2", "#fff8d6", "#ffefaa", "#ffe47a"],
    strokes: ["#b38f00", "#997a00", "#806600", "#665200"],
    fontColor: "#332900",
  },
  {
    id: "blush",
    label: "Blush",
    fills: ["#fdf2f4", "#fbe0e5", "#f6c2cc", "#ee9dad"],
    strokes: ["#be123c", "#9f1239", "#881337", "#701a32"],
    fontColor: "#3b0a17",
  },
  {
    id: "aqua",
    label: "Aqua",
    fills: ["#ecfeff", "#cffafe", "#a5f3fc", "#67e8f9"],
    strokes: ["#0891b2", "#0e7490", "#155e75", "#164e63"],
    fontColor: "#083344",
  },
  {
    id: "coral",
    label: "Coral",
    fills: ["#fff5f2", "#ffe0d6", "#ffc2ad", "#ffa080"],
    strokes: ["#c2410c", "#9a3412", "#7c2d12", "#6c2710"],
    fontColor: "#431407",
  },
  {
    id: "apricot",
    label: "Apricot",
    fills: ["#fff7ed", "#ffedd5", "#fed7aa", "#fdba74"],
    strokes: ["#ea580c", "#c2410c", "#9a3412", "#7c2d12"],
    fontColor: "#431407",
  },
  {
    id: "sky",
    label: "Sky",
    fills: ["#f0f9ff", "#e0f2fe", "#bae6fd", "#7dd3fc"],
    strokes: ["#0284c7", "#0369a1", "#075985", "#0c4a6e"],
    fontColor: "#082f49",
  },
];

export type QuickStyleSwatch = {
  id: string;
  fill: string;
  stroke: string;
  fontColor: string;
  gradient?: string;
  dashed?: boolean;
};

/** 6 pages × 8 quick style swatches (draw.io Style tab Quick styles). */
export const QUICK_STYLE_PAGES: QuickStyleSwatch[][] = [
  [
    { id: "qs-1", fill: "#ffffff", stroke: "#000000", fontColor: "#000000" },
    { id: "qs-2", fill: "#f5f5f5", stroke: "#666666", fontColor: "#333333" },
    { id: "qs-3", fill: "#dae8fc", stroke: "#6c8ebf", fontColor: "#1e293b" },
    { id: "qs-4", fill: "#d5e8d4", stroke: "#82b366", fontColor: "#1e293b" },
    { id: "qs-5", fill: "#ffe6cc", stroke: "#d79b00", fontColor: "#1e293b" },
    { id: "qs-6", fill: "#fff2cc", stroke: "#d6b656", fontColor: "#1e293b" },
    { id: "qs-7", fill: "#f8cecc", stroke: "#b85450", fontColor: "#1e293b" },
    { id: "qs-8", fill: "#e1d5e7", stroke: "#9673a6", fontColor: "#1e293b" },
  ],
  [
    { id: "qs-9", fill: "#1b365d", stroke: "#0f2342", fontColor: "#ffffff" },
    { id: "qs-10", fill: "#2563eb", stroke: "#1d4ed8", fontColor: "#ffffff" },
    { id: "qs-11", fill: "#059669", stroke: "#047857", fontColor: "#ffffff" },
    { id: "qs-12", fill: "#d97706", stroke: "#b45309", fontColor: "#ffffff" },
    { id: "qs-13", fill: "#dc2626", stroke: "#b91c1c", fontColor: "#ffffff" },
    { id: "qs-14", fill: "#7c3aed", stroke: "#6d28d9", fontColor: "#ffffff" },
    { id: "qs-15", fill: "#0891b2", stroke: "#0e7490", fontColor: "#ffffff" },
    { id: "qs-16", fill: "#111827", stroke: "#030712", fontColor: "#ffffff" },
  ],
  [
    { id: "qs-17", fill: "#eef4ff", stroke: "#3b82f6", fontColor: "#1e3a8a" },
    { id: "qs-18", fill: "#ecfdf5", stroke: "#10b981", fontColor: "#065f46" },
    { id: "qs-19", fill: "#fffbeb", stroke: "#f59e0b", fontColor: "#92400e" },
    { id: "qs-20", fill: "#fef2f2", stroke: "#ef4444", fontColor: "#991b1b" },
    { id: "qs-21", fill: "#f5f3ff", stroke: "#8b5cf6", fontColor: "#5b21b6" },
    { id: "qs-22", fill: "#ecfeff", stroke: "#06b6d4", fontColor: "#155e75" },
    { id: "qs-23", fill: "#fdf2f8", stroke: "#ec4899", fontColor: "#9d174d" },
    { id: "qs-24", fill: "#f8fafc", stroke: "#64748b", fontColor: "#334155" },
  ],
  [
    { id: "qs-25", fill: "#dae8fc", stroke: "#6c8ebf", fontColor: "#1e293b", gradient: "#7ea6e0" },
    { id: "qs-26", fill: "#d5e8d4", stroke: "#82b366", fontColor: "#1e293b", gradient: "#97d077" },
    { id: "qs-27", fill: "#fff2cc", stroke: "#d6b656", fontColor: "#1e293b", gradient: "#ffd966" },
    { id: "qs-28", fill: "#f8cecc", stroke: "#b85450", fontColor: "#1e293b", gradient: "#ea6b66" },
    { id: "qs-29", fill: "#e1d5e7", stroke: "#9673a6", fontColor: "#1e293b", gradient: "#b57edc" },
    { id: "qs-30", fill: "#ffe6cc", stroke: "#d79b00", fontColor: "#1e293b", gradient: "#ffb570" },
    { id: "qs-31", fill: "#f5f5f5", stroke: "#666666", fontColor: "#1e293b", gradient: "#b3b3b3" },
    { id: "qs-32", fill: "#b0e3e6", stroke: "#0e8088", fontColor: "#0f172a", gradient: "#64c7cd" },
  ],
  [
    { id: "qs-33", fill: "none", stroke: "#3b82f6", fontColor: "#1d4ed8" },
    { id: "qs-34", fill: "none", stroke: "#10b981", fontColor: "#047857" },
    { id: "qs-35", fill: "none", stroke: "#f59e0b", fontColor: "#b45309" },
    { id: "qs-36", fill: "none", stroke: "#ef4444", fontColor: "#b91c1c" },
    { id: "qs-37", fill: "none", stroke: "#8b5cf6", fontColor: "#6d28d9" },
    { id: "qs-38", fill: "none", stroke: "#64748b", fontColor: "#334155", dashed: true },
    { id: "qs-39", fill: "none", stroke: "#111827", fontColor: "#111827", dashed: true },
    { id: "qs-40", fill: "none", stroke: "none", fontColor: "#0f172a" },
  ],
  [
    { id: "qs-41", fill: "#fff9c4", stroke: "#fbc02d", fontColor: "#3e2723" },
    { id: "qs-42", fill: "#c8e6c9", stroke: "#43a047", fontColor: "#1b5e20" },
    { id: "qs-43", fill: "#bbdefb", stroke: "#1e88e5", fontColor: "#0d47a1" },
    { id: "qs-44", fill: "#ffcdd2", stroke: "#e53935", fontColor: "#b71c1c" },
    { id: "qs-45", fill: "#e1bee7", stroke: "#8e24aa", fontColor: "#4a148c" },
    { id: "qs-46", fill: "#ffe0b2", stroke: "#fb8c00", fontColor: "#e65100" },
    { id: "qs-47", fill: "#cfd8dc", stroke: "#546e7a", fontColor: "#263238" },
    { id: "qs-48", fill: "#d7ccc8", stroke: "#6d4c41", fontColor: "#3e2723" },
  ],
];

export const THEMES: Record<ThemeId, DiagramTheme> = {
  automatic: {
    id: "automatic",
    label: "Automatic",
    fontFamily: "Helvetica",
    background: "#ffffff",
    gridColor: "#e5e7eb",
    defaultFill: "#dae8fc",
    defaultStroke: "#6c8ebf",
    defaultFontColor: "#333333",
    edgeStroke: "#64748b",
    edgeStyle: "orthogonal",
    rounded: false,
    shadow: false,
    strokeWidth: 1.5,
    preview: { fills: ["#dae8fc", "#d5e8d4", "#ffe6cc", "#f8cecc"] },
  },
  fusion: {
    id: "fusion",
    label: "Fusion",
    fontFamily: "Inter, Helvetica, sans-serif",
    background: "#ffffff",
    gridColor: "#e5e7eb",
    defaultFill: "#eef4ff",
    defaultStroke: "#3b82f6",
    defaultFontColor: "#1b1f24",
    edgeStroke: "#5a626e",
    edgeStyle: "orthogonal",
    rounded: true,
    shadow: false,
    strokeWidth: 1.25,
    preview: { fills: ["#eef4ff", "#ecfdf5", "#fffbeb", "#fef2f2"] },
  },
  classic: {
    id: "classic",
    label: "Classic",
    fontFamily: "Helvetica",
    background: "#ffffff",
    gridColor: "#d0d7de",
    defaultFill: "#fff2cc",
    defaultStroke: "#d6b656",
    defaultFontColor: "#000000",
    edgeStroke: "#000000",
    edgeStyle: "orthogonal",
    rounded: false,
    shadow: false,
    strokeWidth: 1,
    preview: { fills: ["#fff2cc", "#dae8fc", "#d5e8d4", "#f8cecc"] },
  },
  simple: {
    id: "simple",
    label: "Simple",
    fontFamily: "Arial",
    background: "#fafafa",
    gridColor: "#e8e8e8",
    defaultFill: "#ffffff",
    defaultStroke: "#666666",
    defaultFontColor: "#333333",
    edgeStroke: "#666666",
    edgeStyle: "straight",
    rounded: true,
    shadow: false,
    strokeWidth: 1.25,
    preview: { fills: ["#ffffff", "#f0f0f0", "#e8e8e8", "#d9d9d9"] },
  },
  minimal: {
    id: "minimal",
    label: "Minimal",
    fontFamily: "Inter, Helvetica, sans-serif",
    background: "#ffffff",
    gridColor: "#f1f5f9",
    defaultFill: "#f8fafc",
    defaultStroke: "#94a3b8",
    defaultFontColor: "#0f172a",
    edgeStroke: "#94a3b8",
    edgeStyle: "orthogonal",
    rounded: true,
    shadow: false,
    strokeWidth: 1,
    preview: { fills: ["#f8fafc", "#f1f5f9", "#e2e8f0", "#cbd5e1"] },
  },
  sketch: {
    id: "sketch",
    label: "Sketch",
    fontFamily: "Comic Sans MS, Marker Felt, cursive",
    background: "#fffef7",
    gridColor: "#e8e0d0",
    defaultFill: "#fff8e7",
    defaultStroke: "#5c4a32",
    defaultFontColor: "#3d2b1f",
    edgeStroke: "#5c4a32",
    edgeStyle: "straight",
    rounded: true,
    shadow: true,
    sketch: true,
    strokeWidth: 2,
    preview: { fills: ["#fff8e7", "#ffe4c4", "#e8f5e9", "#e3f2fd"] },
  },
  atlas: {
    id: "atlas",
    label: "Atlas",
    fontFamily: "Segoe UI, Helvetica, sans-serif",
    background: "#f5f7fa",
    gridColor: "#dce3ec",
    defaultFill: "#0052cc",
    defaultStroke: "#0747a6",
    defaultFontColor: "#ffffff",
    edgeStroke: "#42526e",
    edgeStyle: "orthogonal",
    rounded: true,
    shadow: false,
    strokeWidth: 1.5,
    preview: { fills: ["#0052cc", "#00b8d9", "#36b37e", "#ff5630"] },
  },
  calm: {
    id: "calm",
    label: "Calm",
    fontFamily: "Inter, Helvetica, sans-serif",
    background: "#ffffff",
    gridColor: "#eef2f7",
    defaultFill: "#e8f0fe",
    defaultStroke: "#7b9acc",
    defaultFontColor: "#1f2937",
    edgeStroke: "#6b7280",
    edgeStyle: "orthogonal",
    rounded: true,
    shadow: false,
    strokeWidth: 1.25,
    preview: { fills: ["#e8f0fe", "#e6f4ea", "#fef7e0", "#fce8e6"] },
  },
  default: {
    id: "default",
    label: "Default",
    fontFamily: "Helvetica",
    background: "#ffffff",
    gridColor: "#e2e8f0",
    defaultFill: "#ffffff",
    defaultStroke: "#000000",
    defaultFontColor: "#000000",
    edgeStroke: "#000000",
    edgeStyle: "orthogonal",
    rounded: false,
    shadow: false,
    strokeWidth: 1,
    preview: { fills: ["#ffffff", "#f5f5f5", "#dae8fc", "#d5e8d4"] },
  },
  tonal: {
    id: "tonal",
    label: "Tonal",
    fontFamily: "Inter, Helvetica, sans-serif",
    background: "#f8fafc",
    gridColor: "#e2e8f0",
    defaultFill: "#dbeafe",
    defaultStroke: "#dbeafe",
    defaultFontColor: "#1e3a8a",
    edgeStroke: "#64748b",
    edgeStyle: "orthogonal",
    rounded: true,
    shadow: false,
    strokeWidth: 1,
    preview: { fills: ["#dbeafe", "#dcfce7", "#fef3c7", "#ede9fe"] },
  },
  warm: {
    id: "warm",
    label: "Warm",
    fontFamily: "Georgia, serif",
    background: "#fffcf7",
    gridColor: "#f3e8d8",
    defaultFill: "#ffedd5",
    defaultStroke: "#c2410c",
    defaultFontColor: "#431407",
    edgeStroke: "#9a3412",
    edgeStyle: "orthogonal",
    rounded: true,
    shadow: false,
    strokeWidth: 1.5,
    preview: { fills: ["#ffedd5", "#fef3c7", "#fee2e2", "#fce7f3"] },
  },
  outline: {
    id: "outline",
    label: "Outline",
    fontFamily: "Inter, Helvetica, sans-serif",
    background: "#ffffff",
    gridColor: "#e2e8f0",
    defaultFill: "#ffffff",
    defaultStroke: "#1e293b",
    defaultFontColor: "#0f172a",
    edgeStroke: "#1e293b",
    edgeStyle: "orthogonal",
    rounded: true,
    shadow: false,
    strokeWidth: 1.75,
    preview: { fills: ["#ffffff", "#ffffff", "#ffffff", "#ffffff"] },
  },
  contrast: {
    id: "contrast",
    label: "Contrast",
    fontFamily: "Helvetica, Arial, sans-serif",
    background: "#ffffff",
    gridColor: "#cbd5e1",
    defaultFill: "#0f172a",
    defaultStroke: "#020617",
    defaultFontColor: "#ffffff",
    edgeStroke: "#0f172a",
    edgeStyle: "orthogonal",
    rounded: false,
    shadow: false,
    strokeWidth: 2,
    preview: { fills: ["#0f172a", "#1d4ed8", "#b91c1c", "#047857"] },
  },
  night: {
    id: "night",
    label: "Night",
    fontFamily: "Inter, Helvetica, sans-serif",
    background: "#0f172a",
    gridColor: "#1e293b",
    defaultFill: "#1e293b",
    defaultStroke: "#60a5fa",
    defaultFontColor: "#f8fafc",
    edgeStroke: "#94a3b8",
    edgeStyle: "orthogonal",
    rounded: true,
    shadow: false,
    strokeWidth: 1.5,
    preview: { fills: ["#1e293b", "#172554", "#064e3b", "#4c1d95"] },
  },
  bold: {
    id: "bold",
    label: "Bold",
    fontFamily: "Inter, Helvetica, sans-serif",
    background: "#ffffff",
    gridColor: "#e2e8f0",
    defaultFill: "#2563eb",
    defaultStroke: "#1e40af",
    defaultFontColor: "#ffffff",
    edgeStroke: "#1e293b",
    edgeStyle: "orthogonal",
    rounded: true,
    shadow: true,
    strokeWidth: 2,
    preview: { fills: ["#2563eb", "#16a34a", "#ea580c", "#9333ea"] },
  },
  mono: {
    id: "mono",
    label: "Mono",
    fontFamily: "Courier New, monospace",
    background: "#fafafa",
    gridColor: "#e4e4e7",
    defaultFill: "#f4f4f5",
    defaultStroke: "#27272a",
    defaultFontColor: "#18181b",
    edgeStroke: "#3f3f46",
    edgeStyle: "orthogonal",
    rounded: false,
    shadow: false,
    strokeWidth: 1.25,
    preview: { fills: ["#f4f4f5", "#e4e4e7", "#d4d4d8", "#ffffff"] },
  },
};

export const DIAGRAM_STYLE_THEMES: ThemeId[] = [
  "calm",
  "default",
  "tonal",
  "warm",
  "outline",
  "contrast",
  "night",
  "bold",
  "mono",
];

export function getTheme(id: string | undefined | null): DiagramTheme {
  if (id && id in THEMES) return THEMES[id as ThemeId];
  return THEMES.automatic;
}

/** Remap node/edge styles to theme defaults while preserving labels and positions. */
export function applyThemeToPage(
  page: DiagramPage,
  themeId: string,
  opts?: { keepColors?: boolean }
): DiagramPage {
  const theme = getTheme(themeId);
  const fills = theme.preview.fills;
  const darkFillTheme = theme.id === "atlas" || theme.id === "contrast" || theme.id === "night" || theme.id === "bold";

  return {
    ...page,
    nodes: page.nodes.map((node, i) => {
      if (node.kind === "freehand") {
        return {
          ...node,
          freehand: node.freehand
            ? { ...node.freehand, color: theme.defaultStroke }
            : node.freehand,
          style: {
            ...node.style,
            stroke: theme.defaultStroke,
            fontColor: theme.defaultFontColor,
            fontFamily: theme.fontFamily,
          },
        };
      }
      const nextFill = opts?.keepColors
        ? node.style?.fill
        : fills[i % fills.length] ?? theme.defaultFill;
      const nextStroke = opts?.keepColors ? node.style?.stroke : theme.defaultStroke;
      const nextFontColor = opts?.keepColors
        ? node.style?.fontColor
        : darkFillTheme
          ? "#ffffff"
          : theme.defaultFontColor;
      return {
        ...node,
        style: {
          ...node.style,
          fill: nextFill,
          stroke: nextStroke,
          strokeWidth: theme.strokeWidth,
          fontColor: nextFontColor,
          fontFamily: theme.fontFamily,
          rounded: theme.rounded,
          shadow: theme.shadow,
          sketch: theme.sketch ?? node.style?.sketch,
        },
      };
    }),
    edges: page.edges.map((edge) => ({
      ...edge,
      style: {
        ...edge.style,
        stroke: opts?.keepColors ? edge.style?.stroke : theme.edgeStroke,
        strokeWidth: theme.strokeWidth,
        edgeStyle: theme.edgeStyle,
        fontColor: opts?.keepColors ? edge.style?.fontColor : theme.defaultFontColor,
        fontSize: edge.style?.fontSize,
        sketch: theme.sketch ?? edge.style?.sketch,
      },
    })),
  };
}

/** Apply a Classic color palette (Sand, Teal, Navy, ...) to existing shapes on a page. */
export function applyPaletteToPage(page: DiagramPage, paletteId: string): DiagramPage {
  const palette = CLASSIC_COLOR_PALETTES.find((p) => p.id === paletteId);
  if (!palette) return page;
  return {
    ...page,
    nodes: page.nodes.map((node, i) => {
      if (node.kind === "freehand" || node.shape === "text") return node;
      return {
        ...node,
        style: {
          ...node.style,
          fill: palette.fills[i % palette.fills.length],
          stroke: palette.strokes[i % palette.strokes.length],
          fontColor: palette.fontColor,
        },
      };
    }),
    edges: page.edges.map((edge) => ({
      ...edge,
      style: {
        ...edge.style,
        stroke: palette.strokes[0],
        fontColor: palette.fontColor,
      },
    })),
  };
}
