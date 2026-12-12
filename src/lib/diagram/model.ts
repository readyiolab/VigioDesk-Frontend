import { z } from "zod";
import { Geometry, Point, type Cell, type CellStyle, type Graph } from "@maxgraph/core";
import { CUSTOM_SHAPE } from "./customShapes";

export const nodeStyleSchema = z.object({
  fill: z.string().optional(),
  fillGradient: z.string().optional(),
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  dashed: z.boolean().optional(),
  dashPattern: z.enum(["solid", "dashed", "dotted"]).optional(),
  fontSize: z.number().optional(),
  fontColor: z.string().optional(),
  fontFamily: z.string().optional(),
  fontStyle: z.number().optional(),
  labelBackgroundColor: z.string().optional(),
  labelBorderColor: z.string().optional(),
  spacing: z.number().optional(),
  rounded: z.boolean().optional(),
  arcSize: z.number().optional(),
  shadow: z.boolean().optional(),
  glass: z.boolean().optional(),
  sketch: z.boolean().optional(),
  multiple: z.boolean().optional(),
  opacity: z.number().optional(),
  align: z.string().optional(),
  verticalAlign: z.string().optional(),
  verticalText: z.boolean().optional(),
  rotation: z.number().optional(),
  flipH: z.boolean().optional(),
  flipV: z.boolean().optional(),
});

export const edgeStyleSchema = z.object({
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  dashed: z.boolean().optional(),
  dashPattern: z.enum(["solid", "dashed", "dotted"]).optional(),
  arrow: z.enum(["classic", "block", "open", "oval", "diamond", "none"]).optional(),
  startArrow: z.enum(["classic", "block", "open", "oval", "diamond", "none"]).optional(),
  edgeStyle: z.enum(["orthogonal", "straight", "entityRelation", "elbow"]).optional(),
  curved: z.boolean().optional(),
  rounded: z.boolean().optional(),
  shadow: z.boolean().optional(),
  sketch: z.boolean().optional(),
  flowAnimation: z.boolean().optional(),
  fontSize: z.number().optional(),
  fontColor: z.string().optional(),
  fontFamily: z.string().optional(),
  fontStyle: z.number().optional(),
  labelBackgroundColor: z.string().optional(),
  exitX: z.number().optional(),
  exitY: z.number().optional(),
  entryX: z.number().optional(),
  entryY: z.number().optional(),
  exitPerimeter: z.boolean().optional(),
  entryPerimeter: z.boolean().optional(),
  /** Floating = glide on perimeter; fixed = stick to exitX/Y / entryX/Y. */
  floating: z.boolean().optional(),
  /** Draw.io-style line jump when edges cross (visual cue via dashed gaps when unsupported natively). */
  jumpStyle: z.enum(["none", "arc", "gap", "sharp"]).optional(),
  jumpSize: z.number().optional(),
  points: z.array(z.tuple([z.number(), z.number()])).optional(),
});

export const freehandPointSchema = z.union([
  z.tuple([z.number(), z.number()]),
  z.tuple([z.number(), z.number(), z.number()]),
]);

export const freehandSchema = z.object({
  points: z.array(freehandPointSchema),
  size: z.number(),
  color: z.string(),
  opacity: z.number(),
  brush: z.enum(["pen", "brush"]),
});

export const tableCellSchema = z.object({
  r: z.number(),
  c: z.number(),
  rowSpan: z.number().optional(),
  colSpan: z.number().optional(),
  text: z.string().optional(),
  fill: z.string().optional(),
});

export const tableSchema = z.object({
  rows: z.number(),
  cols: z.number(),
  cells: z.array(tableCellSchema),
});

export const containerSchema = z.object({
  title: z.string().optional(),
  collapsed: z.boolean().optional(),
  childIds: z.array(z.string()).optional(),
});

export const nodeKindSchema = z.enum(["shape", "freehand", "table", "container", "text"]);

export const diagramLayerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  visible: z.boolean().default(true),
  locked: z.boolean().default(false),
});

export const diagramNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().default(""),
  shape: z.string().default("rectangle"),
  x: z.number(),
  y: z.number(),
  w: z.number().positive().default(120),
  h: z.number().positive().default(60),
  style: nodeStyleSchema.optional(),
  kind: nodeKindSchema.optional().default("shape"),
  locked: z.boolean().optional(),
  hidden: z.boolean().optional(),
  groupId: z.string().optional(),
  /** Named layer id (draw.io-style layers). Defaults to first page layer. */
  layerId: z.string().optional(),
  tooltip: z.string().optional(),
  link: z.string().optional(),
  data: z.record(z.string(), z.string()).optional(),
  tags: z.array(z.string()).optional(),
  freehand: freehandSchema.optional(),
  table: tableSchema.optional(),
  container: containerSchema.optional(),
});

export const diagramEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().default(""),
  target: z.string().default(""),
  sourcePoint: z.tuple([z.number(), z.number()]).optional(),
  targetPoint: z.tuple([z.number(), z.number()]).optional(),
  label: z.string().optional().default(""),
  style: edgeStyleSchema.optional(),
  tooltip: z.string().optional(),
  link: z.string().optional(),
  data: z.record(z.string(), z.string()).optional(),
  tags: z.array(z.string()).optional(),
});

export const diagramPageSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  nodes: z.array(diagramNodeSchema).default([]),
  edges: z.array(diagramEdgeSchema).default([]),
  layers: z.array(diagramLayerSchema).optional(),
  activeLayerId: z.string().optional(),
  data: z.record(z.string(), z.string()).optional(),
  tags: z.array(z.string()).optional(),
  pageScale: z.number().optional(),
});

export const paperEnum = z.enum([
  "a0",
  "a1",
  "a2",
  "a3",
  "a4-portrait",
  "a4-landscape",
  "a5",
  "a6",
  "a7",
  "b4",
  "b5",
  "letter",
  "legal",
  "tabloid",
  "executive",
  "widescreen-16-9",
  "widescreen-16-10",
  "standard-4-3",
  "custom",
]);

export const themeEnum = z.enum([
  "automatic",
  "classic",
  "simple",
  "fusion",
  "minimal",
  "sketch",
  "atlas",
  "calm",
  "default",
  "tonal",
  "warm",
  "outline",
  "contrast",
  "night",
  "bold",
  "mono",
]);

export const diagramDocumentSchema = z.object({
  version: z.union([z.literal(1), z.literal(2)]).default(2),
  pages: z.array(diagramPageSchema).min(1),
  settings: z
    .object({
      grid: z.boolean().optional(),
      gridSize: z.number().optional(),
      gridColor: z.string().optional(),
      pageView: z.boolean().optional(),
      background: z.string().optional(),
      backgroundImage: z.string().optional(),
      connectionArrows: z.boolean().optional(),
      connectionPoints: z.boolean().optional(),
      /** Prefer snapping connectors to fixed connection points (vs floating perimeter). */
      snapToPoint: z.boolean().optional(),
      guides: z.boolean().optional(),
      paper: paperEnum.optional(),
      orientation: z.enum(["portrait", "landscape"]).optional(),
      pageWidth: z.number().optional(),
      pageHeight: z.number().optional(),
      pageScale: z.number().optional(),
      theme: themeEnum.optional(),
      uiMode: z.enum(["fusion", "classic"]).optional(),
      appearance: z.enum(["automatic", "light", "dark"]).optional(),
      ruler: z.boolean().optional(),
      units: z.enum(["pt", "in", "mm", "cm", "m"]).optional(),
      sketch: z.boolean().optional(),
      rounded: z.boolean().optional(),
      shadow: z.boolean().optional(),
      automaticDefaultStyle: z.boolean().optional(),
      flowAnimations: z.boolean().optional(),
      tooltips: z.boolean().optional(),
      pageTabs: z.boolean().optional(),
      showToolRail: z.boolean().optional(),
      colorPalette: z.string().optional(),
    })
    .optional(),
});

export type NodeStyle = z.infer<typeof nodeStyleSchema>;
export type EdgeStyle = z.infer<typeof edgeStyleSchema>;
export type FreehandData = z.infer<typeof freehandSchema>;
export type TableData = z.infer<typeof tableSchema>;
export type ContainerData = z.infer<typeof containerSchema>;
export type NodeKind = z.infer<typeof nodeKindSchema>;
export type DiagramLayer = z.infer<typeof diagramLayerSchema>;
export type DiagramNode = z.infer<typeof diagramNodeSchema>;
export type DiagramEdge = z.infer<typeof diagramEdgeSchema>;
export type DiagramPage = z.infer<typeof diagramPageSchema>;
export type DiagramDocument = z.infer<typeof diagramDocumentSchema>;
export type DiagramSettings = NonNullable<DiagramDocument["settings"]>;
export type ThemeId = z.infer<typeof themeEnum>;

export function defaultLayers(): DiagramLayer[] {
  return [{ id: "layer-default", name: "Background", visible: true, locked: false }];
}

export const PAPER_SIZES = {
  a0: { w: 3179, h: 4494, label: "A0" },
  a1: { w: 2245, h: 3179, label: "A1" },
  a2: { w: 1587, h: 2245, label: "A2" },
  a3: { w: 1123, h: 1587, label: "A3" },
  "a4-portrait": { w: 794, h: 1123, label: 'A4 (210 mm × 297 mm)' },
  "a4-landscape": { w: 1123, h: 794, label: "A4 Landscape" },
  a5: { w: 559, h: 794, label: "A5" },
  a6: { w: 397, h: 559, label: "A6" },
  a7: { w: 280, h: 397, label: "A7" },
  b4: { w: 945, h: 1334, label: "B4 (250 mm × 353 mm)" },
  b5: { w: 665, h: 945, label: "B5 (176 mm × 250 mm)" },
  letter: { w: 816, h: 1056, label: 'US-Letter (8.5" × 11")' },
  legal: { w: 816, h: 1344, label: 'US-Legal (8.5" × 14")' },
  tabloid: { w: 1056, h: 1632, label: 'US-Tabloid (11" × 17")' },
  executive: { w: 696, h: 1008, label: 'US-Executive (7.25" × 10.5")' },
  "widescreen-16-9": { w: 1600, h: 900, label: "16:9 (1600 × 900)" },
  "widescreen-16-10": { w: 1920, h: 1200, label: "16:10 (1920 × 1200)" },
  "standard-4-3": { w: 1600, h: 1200, label: "4:3 (1600 × 1200)" },
} as const;

export type PaperKey = keyof typeof PAPER_SIZES;

/** Cell value payload for non-shape kinds (serialized as JSON string). */
type CellValuePayload = {
  kind: NodeKind;
  label?: string;
  freehand?: FreehandData;
  table?: TableData;
  container?: ContainerData;
  data?: Record<string, string>;
  tooltip?: string;
  link?: string;
  tags?: string[];
};

function isCellValuePayload(v: unknown): v is CellValuePayload {
  return (
    typeof v === "object" &&
    v !== null &&
    "kind" in v &&
    typeof (v as CellValuePayload).kind === "string"
  );
}

/** Parse diagram cell value (plain label or JSON payload). */
export function parseCellValue(raw: unknown): {
  label: string;
  kind: NodeKind;
  freehand?: FreehandData;
  table?: TableData;
  container?: ContainerData;
  data?: Record<string, string>;
  tooltip?: string;
  link?: string;
  tags?: string[];
} {
  if (raw == null) return { label: "", kind: "shape" };
  if (typeof raw === "object" && isCellValuePayload(raw)) {
    return {
      label: raw.label ?? "",
      kind: raw.kind,
      freehand: raw.freehand,
      table: raw.table,
      container: raw.container,
      data: raw.data,
      tooltip: raw.tooltip,
      link: raw.link,
      tags: raw.tags,
    };
  }
  const str = String(raw);
  if (str.startsWith("{")) {
    try {
      const parsed: unknown = JSON.parse(str);
      if (isCellValuePayload(parsed)) {
        return {
          label: parsed.label ?? "",
          kind: parsed.kind,
          freehand: parsed.freehand,
          table: parsed.table,
          container: parsed.container,
          data: parsed.data,
          tooltip: parsed.tooltip,
          link: parsed.link,
          tags: parsed.tags,
        };
      }
    } catch {
      /* plain label that happens to start with { */
    }
  }
  return { label: str, kind: "shape" };
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** HTML table markup for canvas labels (htmlLabels). */
export function tableToHtml(table: TableData, title?: string): string {
  const parts: string[] = [];
  if (title) {
    parts.push(
      `<div style="font-weight:600;margin:0 0 4px;font-size:12px;color:#0f172a">${escapeHtml(title)}</div>`
    );
  }
  parts.push(
    `<table style="width:100%;border-collapse:collapse;table-layout:fixed;font-size:11px;color:#334155">`
  );
  const covered = new Set<string>();
  for (let ri = 0; ri < table.rows; ri++) {
    parts.push("<tr>");
    for (let ci = 0; ci < table.cols; ci++) {
      if (covered.has(`${ri},${ci}`)) continue;
      const cell = table.cells.find((x) => x.r === ri && x.c === ci);
      const rowSpan = Math.max(1, cell?.rowSpan ?? 1);
      const colSpan = Math.max(1, cell?.colSpan ?? 1);
      for (let dr = 0; dr < rowSpan; dr++) {
        for (let dc = 0; dc < colSpan; dc++) {
          if (dr === 0 && dc === 0) continue;
          covered.add(`${ri + dr},${ci + dc}`);
        }
      }
      const text = cell?.text?.trim() ? cell.text : ri === 0 ? `Col ${ci + 1}` : "";
      const tag = ri === 0 ? "th" : "td";
      const fill = cell?.fill?.trim();
      const bg = fill
        ? `background:${escapeHtml(fill)};`
        : ri === 0
          ? "background:#f1f5f9;"
          : "";
      const spanAttrs =
        `${rowSpan > 1 ? ` rowspan="${rowSpan}"` : ""}${colSpan > 1 ? ` colspan="${colSpan}"` : ""}`;
      parts.push(
        `<${tag}${spanAttrs} data-r="${ri}" data-c="${ci}" style="border:1px solid #94a3b8;padding:4px 6px;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${bg}">${
          text ? escapeHtml(text) : "&nbsp;"
        }</${tag}>`
      );
    }
    parts.push("</tr>");
  }
  parts.push("</table>");
  return parts.join("");
}

/** Map a click inside a table vertex to a cell (row, col). */
export function hitTestTableCell(
  table: TableData,
  localX: number,
  localY: number,
  box: { w: number; h: number; title?: boolean }
): { r: number; c: number } | null {
  const titleH = box.title ? 28 : 0;
  const y = localY - titleH;
  if (y < 0 || localX < 0 || localX > box.w || localY > box.h) return null;
  const bodyH = Math.max(1, box.h - titleH);
  const r = Math.min(table.rows - 1, Math.max(0, Math.floor((y / bodyH) * table.rows)));
  const c = Math.min(table.cols - 1, Math.max(0, Math.floor((localX / box.w) * table.cols)));
  return { r, c };
}

export function patchTableCellText(table: TableData, r: number, c: number, text: string): TableData {
  const cells = table.cells.filter((x) => !(x.r === r && x.c === c));
  const prev = table.cells.find((x) => x.r === r && x.c === c);
  cells.push({ ...prev, r, c, text });
  return { ...table, cells };
}

/** Replace draw.io `%key%` placeholders using cell data map. */
export function applyDataPlaceholders(label: string, data?: Record<string, string>): string {
  if (!label || !data) return label;
  return label.replace(/%([a-zA-Z0-9_.-]+)%/g, (m, key: string) =>
    Object.prototype.hasOwnProperty.call(data, key) ? data[key]! : m
  );
}

/** Display string / HTML for a cell value (never raw JSON). */
export function cellValueToDisplay(raw: unknown): string {
  const parsed = parseCellValue(raw);
  if (parsed.kind === "freehand") return "";
  if (parsed.kind === "table" && parsed.table) {
    const title =
      parsed.label && !parsed.label.includes("|") && !parsed.label.startsWith("{")
        ? applyDataPlaceholders(parsed.label, parsed.data)
        : undefined;
    return tableToHtml(parsed.table, title);
  }
  if (parsed.kind === "container") {
    return applyDataPlaceholders(parsed.container?.title || parsed.label || "Container", parsed.data);
  }
  return applyDataPlaceholders(parsed.label ?? "", parsed.data);
}

function parseTableFromHtml(html: string, fallback: TableData): TableData {
  if (typeof DOMParser === "undefined" || !html.includes("<table")) return fallback;
  try {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const rows = Array.from(doc.querySelectorAll("table tr"));
    if (!rows.length) return fallback;
    const cells: TableData["cells"] = [];
    let cols = fallback.cols;
    rows.forEach((tr, r) => {
      const tds = Array.from(tr.querySelectorAll("th,td"));
      cols = Math.max(cols, tds.length);
      tds.forEach((td, c) => {
        const rs = Number(td.getAttribute("rowspan") || "1");
        const cs = Number(td.getAttribute("colspan") || "1");
        const fill = (td as HTMLElement).style?.backgroundColor || undefined;
        cells.push({
          r,
          c,
          text: (td.textContent ?? "").replace(/\u00a0/g, " ").trim(),
          ...(rs > 1 ? { rowSpan: rs } : {}),
          ...(cs > 1 ? { colSpan: cs } : {}),
          ...(fill ? { fill } : {}),
        });
      });
    });
    return { rows: rows.length, cols, cells };
  } catch {
    return fallback;
  }
}

/** Persist an edited label back into JSON payloads when needed. */
export function encodeEditedCellValue(raw: unknown, newLabel: string): unknown {
  const parsed = parseCellValue(raw);
  const hasMeta = Boolean(
    parsed.tooltip || parsed.link || (parsed.data && Object.keys(parsed.data).length) || parsed.tags?.length
  );
  if ((parsed.kind === "shape" || parsed.kind === "text") && !hasMeta) {
    return newLabel;
  }
  const payload: CellValuePayload = {
    kind: parsed.kind,
    label: parsed.kind === "table" && newLabel.includes("<") ? parsed.label : newLabel,
  };
  if (parsed.freehand) payload.freehand = parsed.freehand;
  if (parsed.table) {
    payload.table = newLabel.includes("<table")
      ? parseTableFromHtml(newLabel, parsed.table)
      : parsed.table;
    if (!newLabel.includes("<") && parsed.kind === "table") payload.label = newLabel;
  }
  if (parsed.container) {
    payload.container = { ...parsed.container, title: newLabel || parsed.container.title };
  }
  if (parsed.data && Object.keys(parsed.data).length) payload.data = parsed.data;
  if (parsed.tooltip) payload.tooltip = parsed.tooltip;
  if (parsed.link) payload.link = parsed.link;
  if (parsed.tags?.length) payload.tags = parsed.tags;
  return JSON.stringify(payload);
}

export function encodeCellValue(node: Pick<DiagramNode, "kind" | "label" | "freehand" | "table" | "container" | "data" | "tooltip" | "link" | "tags">): string {
  const kind = node.kind ?? "shape";
  const hasMeta = Boolean(
    node.tooltip || node.link || (node.data && Object.keys(node.data).length) || node.tags?.length
  );
  if ((kind === "shape" || kind === "text") && !hasMeta) {
    return node.label ?? "";
  }
  const payload: CellValuePayload = {
    kind,
    label: node.label ?? "",
  };
  if (node.freehand) payload.freehand = node.freehand;
  if (node.table) payload.table = node.table;
  if (node.container) payload.container = node.container;
  if (node.data && Object.keys(node.data).length) payload.data = node.data;
  if (node.tooltip) payload.tooltip = node.tooltip;
  if (node.link) payload.link = node.link;
  if (node.tags?.length) payload.tags = node.tags;
  return JSON.stringify(payload);
}

export function emptyDocument(_title = "Untitled Diagram"): DiagramDocument {
  const layers = defaultLayers();
  return {
    version: 2,
    pages: [
      {
        id: crypto.randomUUID(),
        name: "Page-1",
        nodes: [],
        edges: [],
        layers,
        activeLayerId: layers[0]!.id,
      },
    ],
    settings: {
      grid: true,
      gridSize: 10,
      gridColor: "#e2e8f0",
      pageView: true,
      background: "#ffffff",
      connectionArrows: true,
      connectionPoints: true,
      snapToPoint: false,
      guides: true,
      paper: "a4-portrait",
      orientation: "portrait",
      pageWidth: PAPER_SIZES["a4-portrait"].w,
      pageHeight: PAPER_SIZES["a4-portrait"].h,
      pageScale: 1,
      theme: "automatic",
      uiMode: "fusion",
      appearance: "light",
      ruler: false,
      units: "pt",
      sketch: false,
      rounded: false,
      shadow: false,
      automaticDefaultStyle: true,
      flowAnimations: true,
      tooltips: true,
      pageTabs: true,
      showToolRail: false,
    },
  };
}

export function emptyPage(name = "Page-1"): DiagramPage {
  const layers = defaultLayers();
  return {
    id: crypto.randomUUID(),
    name,
    nodes: [],
    edges: [],
    layers,
    activeLayerId: layers[0]!.id,
  };
}

/** Upgrade a v1 (or partially migrated) document to DiagramDocument v2. */
export function upgradeDocument(doc: DiagramDocument): DiagramDocument {
  const pages = doc.pages.map((page) => {
    const layers = page.layers?.length ? page.layers : defaultLayers();
    const defaultLayerId = layers[0]!.id;
    return {
      ...page,
      layers,
      activeLayerId: page.activeLayerId ?? defaultLayerId,
      nodes: page.nodes.map((node) => ({
        ...node,
        kind: node.kind ?? "shape",
        layerId: node.layerId ?? defaultLayerId,
      })),
    };
  });
  return {
    ...doc,
    version: 2,
    pages,
    settings: {
      ...doc.settings,
      theme: doc.settings?.theme ?? "automatic",
      snapToPoint: doc.settings?.snapToPoint ?? false,
    },
  };
}

/** Map app shape names → maxGraph CellStyle shape props (place + load). */
export function shapeToMaxStyle(shape: string): Partial<CellStyle> {
  const map: Record<string, Partial<CellStyle>> = {
    rectangle: { shape: "rectangle" },
    rounded: { shape: "rectangle", rounded: true, arcSize: 20 },
    ellipse: { shape: "ellipse", perimeter: "ellipsePerimeter" },
    circle: { shape: "ellipse", perimeter: "ellipsePerimeter" },
    diamond: { shape: "rhombus", perimeter: "rhombusPerimeter" },
    rhombus: { shape: "rhombus", perimeter: "rhombusPerimeter" },
    parallelogram: { shape: CUSTOM_SHAPE.parallelogram },
    hexagon: { shape: "hexagon", perimeter: "hexagonPerimeter" },
    cylinder: { shape: "cylinder" },
    cloud: { shape: "cloud" },
    actor: { shape: "actor" },
    triangle: { shape: "triangle" },
    doubleEllipse: { shape: "doubleEllipse" },
    document: { shape: CUSTOM_SHAPE.document },
    multiDocument: { shape: CUSTOM_SHAPE.multiDocument },
    note: { shape: CUSTOM_SHAPE.note },
    stickyNote: {
      shape: CUSTOM_SHAPE.stickyNote,
      fillColor: "#fff59d",
      strokeColor: "#eab308",
      fontColor: "#422006",
    },
    process: { shape: "rectangle", rounded: true, arcSize: 20 },
    predefinedProcess: { shape: CUSTOM_SHAPE.predefinedProcess },
    decision: { shape: "rhombus", perimeter: "rhombusPerimeter" },
    terminator: { shape: "ellipse", perimeter: "ellipsePerimeter" },
    data: { shape: CUSTOM_SHAPE.parallelogram },
    text: { shape: "rectangle", fillColor: "none", strokeColor: "none" },
    textbox: { shape: "rectangle", fillColor: "#ffffff", strokeColor: "#cbd5e1" },
    arrow: { shape: "arrow" },
    doubleArrow: { shape: CUSTOM_SHAPE.doubleArrow },
    line: { shape: "line" },
    swimlane: { shape: "swimlane", startSize: 28 },
    verticalSwimlane: { shape: "swimlane", startSize: 28, horizontal: false },
    plus: { shape: CUSTOM_SHAPE.plus },
    step: { shape: CUSTOM_SHAPE.step },
    tape: { shape: CUSTOM_SHAPE.tape },
    card: { shape: CUSTOM_SHAPE.card },
    callout: { shape: CUSTOM_SHAPE.callout },
    cube: { shape: CUSTOM_SHAPE.cube },
    component: { shape: CUSTOM_SHAPE.component },
    internalStorage: { shape: CUSTOM_SHAPE.internalStorage },
    dataStorage: { shape: CUSTOM_SHAPE.dataStorage },
    offPageConnector: { shape: CUSTOM_SHAPE.offPageConnector },
    manualInput: { shape: CUSTOM_SHAPE.manualInput },
    manualOperation: { shape: CUSTOM_SHAPE.manualOperation },
    sequentialData: { shape: CUSTOM_SHAPE.sequentialData },
    directData: { shape: CUSTOM_SHAPE.directData },
    orGate: { shape: CUSTOM_SHAPE.orGate },
    summingJunction: { shape: CUSTOM_SHAPE.summingJunction },
    collate: { shape: CUSTOM_SHAPE.collate },
    display: { shape: CUSTOM_SHAPE.display },
    delay: { shape: CUSTOM_SHAPE.delay },
    trapezoid: { shape: CUSTOM_SHAPE.trapezoid },
    pentagon: { shape: CUSTOM_SHAPE.pentagon },
    octagon: { shape: CUSTOM_SHAPE.octagon },
    star: { shape: CUSTOM_SHAPE.star },
    umlClass: { shape: CUSTOM_SHAPE.umlClass, fillColor: "#ffffff", strokeColor: "#334155" },
    umlPackage: { shape: CUSTOM_SHAPE.umlPackage },
    umlInitialState: { shape: CUSTOM_SHAPE.umlInitialState, fillColor: "#1e293b", strokeColor: "#1e293b" },
    umlFinalState: { shape: CUSTOM_SHAPE.umlFinalState, fillColor: "#ffffff", strokeColor: "#1e293b" },
    umlLifeline: { shape: CUSTOM_SHAPE.umlLifeline, fillColor: "#ffffff", strokeColor: "#475569" },
    c4Person: { shape: CUSTOM_SHAPE.c4Person, fillColor: "#08427b", strokeColor: "#052e56", fontColor: "#ffffff" },
    erWeakEntity: { shape: CUSTOM_SHAPE.erWeakEntity },
    erIdentifyingRel: { shape: CUSTOM_SHAPE.erIdentifyingRel },
    serverRack: { shape: CUSTOM_SHAPE.serverRack, fillColor: "#f1f5f9", strokeColor: "#475569" },
    router: { shape: CUSTOM_SHAPE.router, fillColor: "#e0f2fe", strokeColor: "#0284c7" },
    firewall: { shape: CUSTOM_SHAPE.firewall, fillColor: "#fee2e2", strokeColor: "#dc2626" },
    loadBalancer: { shape: CUSTOM_SHAPE.loadBalancer, fillColor: "#ede9fe", strokeColor: "#7c3aed" },
    browserWindow: { shape: CUSTOM_SHAPE.browserWindow, fillColor: "#ffffff", strokeColor: "#94a3b8" },
    mobileFrame: { shape: CUSTOM_SHAPE.mobileFrame, fillColor: "#ffffff", strokeColor: "#475569" },
    bpmnGateway: { shape: CUSTOM_SHAPE.bpmnGateway, fillColor: "#fef9c3", strokeColor: "#ca8a04" },
    bpmnEndEvent: { shape: CUSTOM_SHAPE.bpmnEndEvent, fillColor: "#fee2e2", strokeColor: "#dc2626" },
    k8sPod: { shape: CUSTOM_SHAPE.k8sPod, fillColor: "#326ce5", strokeColor: "#1d4ed8", fontColor: "#ffffff" },
    [CUSTOM_SHAPE.freehand]: { shape: CUSTOM_SHAPE.freehand, fillColor: "none" },
  };
  return map[shape] ?? { shape: shape as CellStyle["shape"] };
}

function nodeToCellStyle(node: DiagramNode): CellStyle {
  const s = node.style ?? {};
  const kind = node.kind ?? "shape";
  const shapeName =
    kind === "freehand" ? CUSTOM_SHAPE.freehand : node.shape || "rectangle";
  const base: CellStyle = {
    ...shapeToMaxStyle(shapeName),
    fillColor:
      kind === "freehand"
        ? "none"
        : (s.fill ?? (shapeName === "text" ? "none" : "#dae8fc")),
    ...(s.fillGradient ? { gradientColor: s.fillGradient } : {}),
    strokeColor:
      kind === "freehand"
        ? (s.stroke ?? node.freehand?.color ?? "#111827")
        : (s.stroke ?? (shapeName === "text" ? "none" : "#6c8ebf")),
    strokeWidth: s.strokeWidth ?? (kind === "freehand" ? Math.max(1, node.freehand?.size ?? 2) : 1.5),
    dashed: s.dashPattern === "dashed" || s.dashPattern === "dotted" ? true : (s.dashed ?? false),
    ...(s.dashPattern === "dotted" ? { dashPattern: "1 3" } : {}),
    fontSize: s.fontSize ?? (kind === "freehand" ? 1 : 12),
    fontColor: s.fontColor ?? (kind === "freehand" ? "none" : "#333333"),
    fontFamily: s.fontFamily ?? "Helvetica",
    fontStyle: s.fontStyle ?? 0,
    ...(s.labelBackgroundColor ? { labelBackgroundColor: s.labelBackgroundColor } : {}),
    ...(s.labelBorderColor ? { labelBorderColor: s.labelBorderColor } : {}),
    ...(typeof s.spacing === "number" ? { spacing: s.spacing } : {}),
    ...(typeof s.rounded === "boolean" ? { rounded: s.rounded } : {}),
    ...(typeof s.arcSize === "number" ? { arcSize: s.arcSize } : {}),
    shadow: s.shadow ?? false,
    ...(s.glass ? { glass: true } : {}),
    ...(s.verticalText ? { horizontal: false } : {}),
    ...(s.flipH ? { flipH: true } : {}),
    ...(s.flipV ? { flipV: true } : {}),
    opacity: s.opacity ?? (kind === "freehand" ? Math.round((node.freehand?.opacity ?? 1) * 100) : 100),
    align: (s.align as CellStyle["align"]) ?? "center",
    verticalAlign: (s.verticalAlign as CellStyle["verticalAlign"]) ?? "middle",
    whiteSpace: "wrap",
    ...(typeof s.rotation === "number" ? { rotation: s.rotation } : {}),
  };
  const baseRec = base as Record<string, unknown>;
  if (s.dashPattern) baseRec.diagramDashPattern = s.dashPattern;
  if (s.sketch) baseRec.diagramSketch = "1";
  if (s.multiple) baseRec.diagramMultiple = "1";
  // Persist kind / lock / group as style string props for round-trip hints
  baseRec.diagramKind = kind;
  if (node.locked != null) (base as Record<string, unknown>).diagramLocked = node.locked ? "1" : "0";
  if (node.locked) {
    (base as Record<string, unknown>).movable = false;
    (base as Record<string, unknown>).resizable = false;
    (base as Record<string, unknown>).bendable = false;
    (base as Record<string, unknown>).editable = false;
  }
  if (node.hidden) {
    (base as Record<string, unknown>).diagramHidden = "1";
    base.opacity = 0;
  }
  if (node.groupId) (base as Record<string, unknown>).diagramGroupId = node.groupId;
  if (node.layerId) (base as Record<string, unknown>).diagramLayerId = node.layerId;
  return base;
}

function edgeToCellStyle(edge: DiagramEdge): CellStyle {
  const s = edge.style ?? {};
  const endArrow = s.arrow === "none" ? undefined : (s.arrow ?? "classic");
  const startArrow = s.startArrow === "none" ? undefined : s.startArrow;
  const edgeStyleMap: Record<string, string> = {
    orthogonal: "orthogonalEdgeStyle",
    straight: "none",
    entityRelation: "entityRelationEdgeStyle",
    elbow: "elbowEdgeStyle",
  };
  const floating = s.floating !== false;
  const base: CellStyle = {
    strokeColor: s.stroke ?? "#64748b",
    strokeWidth: s.strokeWidth ?? 1.5,
    dashed: s.dashPattern === "dashed" || s.dashPattern === "dotted" ? true : (s.dashed ?? false),
    ...(s.dashPattern === "dotted" ? { dashPattern: "1 3" } : {}),
    endArrow,
    startArrow,
    edgeStyle: s.edgeStyle ? edgeStyleMap[s.edgeStyle] : "orthogonalEdgeStyle",
    curved: s.curved ?? false,
    fontSize: s.fontSize ?? 11,
    fontColor: s.fontColor ?? "#475569",
    ...(s.fontFamily ? { fontFamily: s.fontFamily } : {}),
    ...(typeof s.fontStyle === "number" ? { fontStyle: s.fontStyle } : {}),
    ...(s.labelBackgroundColor ? { labelBackgroundColor: s.labelBackgroundColor } : {}),
    rounded: s.rounded ?? true,
    shadow: s.shadow ?? false,
  };
  const rec = base as Record<string, unknown>;
  if (s.dashPattern) rec.diagramDashPattern = s.dashPattern;
  if (s.sketch) rec.diagramSketch = "1";
  if (s.flowAnimation) rec.diagramFlowAnimation = "1";
  if (s.jumpStyle && s.jumpStyle !== "none") {
    rec.jumpStyle = s.jumpStyle;
    rec.jumpSize = s.jumpSize ?? 6;
  }
  rec.diagramFloating = floating ? "1" : "0";
  if (!floating) {
    if (typeof s.exitX === "number") base.exitX = s.exitX;
    if (typeof s.exitY === "number") base.exitY = s.exitY;
    if (typeof s.entryX === "number") base.entryX = s.entryX;
    if (typeof s.entryY === "number") base.entryY = s.entryY;
  } else {
    // Floating connectors: prefer perimeter glide (draw.io default)
    if (typeof s.exitX === "number") {
      base.exitX = s.exitX;
      base.exitPerimeter = true;
    }
    if (typeof s.exitY === "number") base.exitY = s.exitY;
    if (typeof s.entryX === "number") {
      base.entryX = s.entryX;
      base.entryPerimeter = true;
    }
    if (typeof s.entryY === "number") base.entryY = s.entryY;
    if (s.exitPerimeter) base.exitPerimeter = true;
    if (s.entryPerimeter) base.entryPerimeter = true;
  }
  return base;
}

function sortNodesParentsFirst(nodes: DiagramNode[]): DiagramNode[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const visited = new Set<string>();
  const out: DiagramNode[] = [];
  const visit = (node: DiagramNode) => {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    if (node.groupId && byId.has(node.groupId)) visit(byId.get(node.groupId)!);
    out.push(node);
  };
  for (const node of nodes) visit(node);
  return out;
}

function clampSize(n: number | undefined, fallback: number): number {
  if (typeof n !== "number" || !Number.isFinite(n) || n <= 0) return fallback;
  return n;
}

/** Clear the graph and render a page into it. */
export function toMaxGraph(graph: Graph, page: DiagramPage): void {
  const model = graph.getDataModel();
  const parent = graph.getDefaultParent();
  model.beginUpdate();
  try {
    const cells = graph.getChildCells(parent, true, true);
    if (cells.length) graph.removeCells(cells, true);

    const byId = new Map<string, Cell>();
    for (const node of sortNodesParentsFirst(page.nodes)) {
      const insertParent =
        (node.groupId && byId.get(node.groupId)) || parent;
      const cell = graph.insertVertex({
        parent: insertParent,
        id: node.id,
        value: encodeCellValue(node),
        position: [node.x, node.y],
        size: [clampSize(node.w, 120), clampSize(node.h, 60)],
        style: nodeToCellStyle(node),
      });
      cell.setId(node.id);
      if (node.locked) {
        cell.setConnectable(false);
      }
      if (node.hidden) cell.setVisible(false);
      byId.set(node.id, cell);
    }

    for (const edge of page.edges) {
      const source = edge.source ? byId.get(edge.source) : undefined;
      const target = edge.target ? byId.get(edge.target) : undefined;
      if (!source && !edge.sourcePoint && !target && !edge.targetPoint) continue;
      if (edge.source && !source && !edge.sourcePoint) continue;
      if (edge.target && !target && !edge.targetPoint) continue;
      const cell = graph.insertEdge({
        parent,
        id: edge.id,
        value: edge.label ?? "",
        source: source ?? null,
        target: target ?? null,
        style: edgeToCellStyle(edge),
      });
      cell.setId(edge.id);
      const geo = (cell.getGeometry()?.clone() ?? new Geometry(0, 0, 0, 0));
      geo.relative = true;
      let geoDirty = false;
      if (!source && edge.sourcePoint) {
        geo.setTerminalPoint(new Point(edge.sourcePoint[0], edge.sourcePoint[1]), true);
        geoDirty = true;
      }
      if (!target && edge.targetPoint) {
        geo.setTerminalPoint(new Point(edge.targetPoint[0], edge.targetPoint[1]), false);
        geoDirty = true;
      }
      const pts = edge.style?.points;
      if (pts?.length) {
        geo.points = pts.map(([x, y]) => new Point(x, y));
        geoDirty = true;
      }
      if (geoDirty) cell.setGeometry(geo);
    }
  } finally {
    model.endUpdate();
  }
}

function cellShapeName(style: CellStyle): string {
  const shape = String(style.shape ?? "rectangle");
  if (shape === "rectangle" && style.rounded) return "rounded";
  if (shape === "rhombus") return "diamond";
  if (shape === CUSTOM_SHAPE.freehand || shape === "diagramFreehand") return CUSTOM_SHAPE.freehand;
  return shape;
}

function collectChildVertices(graph: Graph, parent: Cell, acc: Cell[]): void {
  for (const cell of graph.getChildVertices(parent)) {
    acc.push(cell);
    collectChildVertices(graph, cell, acc);
  }
}

function collectChildEdges(graph: Graph, parent: Cell, acc: Cell[]): void {
  for (const cell of graph.getChildEdges(parent)) acc.push(cell);
  for (const cell of graph.getChildVertices(parent)) collectChildEdges(graph, cell, acc);
}

function vertexToNode(graph: Graph, cell: Cell, defaultParent: Cell): DiagramNode {
  const geo = cell.getGeometry();
  const style = cell.getStyle() ?? {};
  const styleRec = style as Record<string, unknown>;
  const parsed = parseCellValue(cell.getValue());
  const kindFromStyle = typeof styleRec.diagramKind === "string" ? styleRec.diagramKind : undefined;
  let kind = (kindFromStyle as NodeKind | undefined) ?? parsed.kind;
  const childVerts = graph.getChildVertices(cell);
  const childIds = childVerts.map((c) => c.getId()).filter((id): id is string => Boolean(id));
  if (kind === "shape" && childIds.length && !parsed.table && !parsed.freehand) {
    kind = "container";
  }
  const locked =
    styleRec.diagramLocked === "1" || styleRec.diagramLocked === true
      ? true
      : styleRec.diagramLocked === "0" || styleRec.diagramLocked === false
        ? false
        : undefined;
  const hidden =
    styleRec.diagramHidden === "1" ||
    styleRec.diagramHidden === true ||
    cell.isVisible?.() === false
      ? true
      : undefined;
  const parentCell = cell.getParent();
  const groupId =
    parentCell && parentCell !== defaultParent && parentCell.getId()
      ? parentCell.getId()!
      : typeof styleRec.diagramGroupId === "string"
        ? styleRec.diagramGroupId
        : undefined;
  const container =
    kind === "container" || childIds.length
      ? {
          title: parsed.container?.title || parsed.label || "Group",
          collapsed: parsed.container?.collapsed,
          childIds: childIds.length ? childIds : parsed.container?.childIds,
        }
      : parsed.container;

  return {
    id: cell.getId() || crypto.randomUUID(),
    label: parsed.label,
    shape: cellShapeName(style),
    x: geo?.x ?? 0,
    y: geo?.y ?? 0,
    w: clampSize(geo?.width, 120),
    h: clampSize(geo?.height, 60),
    kind,
    locked,
    hidden,
    groupId,
    layerId: typeof styleRec.diagramLayerId === "string" ? styleRec.diagramLayerId : undefined,
    tooltip: parsed.tooltip,
    link: parsed.link,
    data: parsed.data,
    tags: parsed.tags,
    freehand: parsed.freehand,
    table: parsed.table,
    container,
    style: {
      fill: style.fillColor as string | undefined,
      fillGradient: typeof styleRec.gradientColor === "string" ? styleRec.gradientColor : undefined,
      stroke: style.strokeColor as string | undefined,
      strokeWidth: style.strokeWidth as number | undefined,
      dashed: Boolean(style.dashed),
      dashPattern:
        typeof styleRec.diagramDashPattern === "string"
          ? (styleRec.diagramDashPattern as NodeStyle["dashPattern"])
          : style.dashed
            ? "dashed"
            : "solid",
      fontSize: style.fontSize as number | undefined,
      fontColor: style.fontColor as string | undefined,
      fontFamily: style.fontFamily as string | undefined,
      fontStyle: style.fontStyle as number | undefined,
      labelBackgroundColor:
        typeof styleRec.labelBackgroundColor === "string" ? styleRec.labelBackgroundColor : undefined,
      labelBorderColor:
        typeof styleRec.labelBorderColor === "string" ? styleRec.labelBorderColor : undefined,
      spacing: typeof styleRec.spacing === "number" ? styleRec.spacing : undefined,
      rounded: Boolean(style.rounded),
      arcSize: typeof style.arcSize === "number" ? style.arcSize : undefined,
      shadow: Boolean(style.shadow),
      glass: Boolean(style.glass),
      sketch: styleRec.diagramSketch === "1" || styleRec.diagramSketch === true || undefined,
      multiple: styleRec.diagramMultiple === "1" || styleRec.diagramMultiple === true || undefined,
      opacity: style.opacity as number | undefined,
      rotation: typeof style.rotation === "number" ? style.rotation : undefined,
      flipH: Boolean(style.flipH) || undefined,
      flipV: Boolean(style.flipV) || undefined,
      verticalText: style.horizontal === false ? true : undefined,
      align: typeof style.align === "string" ? style.align : undefined,
      verticalAlign: typeof style.verticalAlign === "string" ? style.verticalAlign : undefined,
    },
  };
}

function edgeToDiagramEdge(cell: Cell): DiagramEdge | null {
  const source = cell.getTerminal(true);
  const target = cell.getTerminal(false);
  const geo = cell.getGeometry();
  const srcPt = !source ? geo?.getTerminalPoint(true) : null;
  const tgtPt = !target ? geo?.getTerminalPoint(false) : null;
  if ((!source && !srcPt) || (!target && !tgtPt)) return null;
  const style = cell.getStyle() ?? {};
  // An absent edgeStyle means the cell inherits the stylesheet default, which is
  // orthogonal. Only an explicit "none" is straight.
  let edgeStyle: EdgeStyle["edgeStyle"] = "orthogonal";
  const es = String(style.edgeStyle ?? "");
  if (es === "none") edgeStyle = "straight";
  else if (es.includes("entityRelation")) edgeStyle = "entityRelation";
  else if (es.includes("elbow")) edgeStyle = "elbow";
  const points =
    geo?.points?.map((p) => [p.x, p.y] as [number, number]).filter(Boolean) ?? undefined;
  const styleRec = style as Record<string, unknown>;
  return {
    id: cell.getId() || crypto.randomUUID(),
    source: source?.getId() || "",
    target: target?.getId() || "",
    ...(srcPt ? { sourcePoint: [srcPt.x, srcPt.y] as [number, number] } : {}),
    ...(tgtPt ? { targetPoint: [tgtPt.x, tgtPt.y] as [number, number] } : {}),
    label: String(cell.getValue() ?? ""),
    style: {
      stroke: style.strokeColor as string | undefined,
      strokeWidth: style.strokeWidth as number | undefined,
      dashed: Boolean(style.dashed),
      dashPattern:
        typeof styleRec.diagramDashPattern === "string"
          ? (styleRec.diagramDashPattern as EdgeStyle["dashPattern"])
          : style.dashed
            ? "dashed"
            : "solid",
      arrow: (style.endArrow as EdgeStyle["arrow"]) ?? "classic",
      startArrow: (style.startArrow as EdgeStyle["startArrow"]) ?? "none",
      edgeStyle,
      curved: Boolean(style.curved),
      rounded: style.rounded !== false,
      shadow: Boolean(style.shadow) || undefined,
      sketch: styleRec.diagramSketch === "1" || styleRec.diagramSketch === true || undefined,
      flowAnimation:
        styleRec.diagramFlowAnimation === "1" || styleRec.diagramFlowAnimation === true || undefined,
      fontSize: style.fontSize as number | undefined,
      fontColor: style.fontColor as string | undefined,
      fontFamily: style.fontFamily as string | undefined,
      fontStyle: typeof style.fontStyle === "number" ? style.fontStyle : undefined,
      labelBackgroundColor:
        typeof styleRec.labelBackgroundColor === "string" ? styleRec.labelBackgroundColor : undefined,
      exitX: typeof style.exitX === "number" ? style.exitX : undefined,
      exitY: typeof style.exitY === "number" ? style.exitY : undefined,
      entryX: typeof style.entryX === "number" ? style.entryX : undefined,
      entryY: typeof style.entryY === "number" ? style.entryY : undefined,
      exitPerimeter: style.exitPerimeter === true ? true : undefined,
      entryPerimeter: style.entryPerimeter === true ? true : undefined,
      floating: styleRec.diagramFloating === "0" ? false : true,
      jumpStyle:
        typeof styleRec.jumpStyle === "string"
          ? (styleRec.jumpStyle as EdgeStyle["jumpStyle"])
          : undefined,
      jumpSize:
        typeof styleRec.jumpSize === "number"
          ? (styleRec.jumpSize as number)
          : undefined,
      points: points?.length ? points : undefined,
    },
  };
}

/** Serialize the current graph contents into a page JSON. */
export function fromMaxGraph(
  graph: Graph,
  pageMeta: Pick<DiagramPage, "id" | "name"> &
    Partial<Pick<DiagramPage, "layers" | "activeLayerId">>
): DiagramPage {
  const parent = graph.getDefaultParent();
  const vertices: Cell[] = [];
  collectChildVertices(graph, parent, vertices);
  const edges: Cell[] = [];
  collectChildEdges(graph, parent, edges);

  const layers = pageMeta.layers?.length ? pageMeta.layers : defaultLayers();
  const nodes: DiagramNode[] = vertices.map((cell) => {
    const node = vertexToNode(graph, cell, parent);
    return { ...node, layerId: node.layerId ?? layers[0]!.id };
  });
  const pageEdges: DiagramEdge[] = edges
    .map((cell) => edgeToDiagramEdge(cell))
    .filter(Boolean) as DiagramEdge[];

  return {
    id: pageMeta.id,
    name: pageMeta.name,
    nodes,
    edges: pageEdges,
    layers,
    activeLayerId: pageMeta.activeLayerId ?? layers[0]!.id,
  };
}

export function parseDocument(raw: unknown): DiagramDocument {
  return upgradeDocument(diagramDocumentSchema.parse(raw));
}
