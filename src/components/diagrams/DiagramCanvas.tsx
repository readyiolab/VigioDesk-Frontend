import {
  useEffect,
  useImperativeHandle,
  useRef,
  forwardRef,
  useCallback,
  useState,
} from "react";
import {
  Graph,
  RubberBandHandler,
  InternalEvent,
  UndoManager,
  Clipboard,
  HierarchicalLayout,
  CompactTreeLayout,
  RadialTreeLayout,
  FastOrganicLayout,
  CircleLayout,
  ParallelEdgeLayout,
  getDefaultPlugins,
  StencilShapeConfig,
  VertexHandlerConfig,
  EdgeHandlerConfig,
  Geometry,
  HandleConfig,
  Point,
  SelectionHandler,
  type Cell,
  type CellStyle,
} from "@maxgraph/core";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Search } from "lucide-react";
import "@maxgraph/core/css/common.css";
import { ShapeThumb } from "@/components/diagrams/ShapePanel";
import {
  fromMaxGraph,
  toMaxGraph,
  shapeToMaxStyle,
  cellValueToDisplay,
  encodeCellValue,
  encodeEditedCellValue,
  parseCellValue,
  patchTableCellText,
  hitTestTableCell,
  type DiagramPage,
  type DiagramSettings,
  PAPER_SIZES,
} from "@/lib/diagram/model";
import { allShapes, type ShapeDef } from "@/lib/diagram/shapes";
import { getTheme } from "@/lib/diagram/themes";
import { type StrokePoint, erasePolylineByRadius } from "@/lib/diagram/freehand";
import { CUSTOM_SHAPE, registerDiagramCustomShapes } from "@/lib/diagram/customShapes";
import {
  clearConnectionPoints,
  configureGraphConnections,
  getFixedPortTable,
  isConnectableDiagramVertex,
  pinConnectionPoints,
} from "@/lib/diagram/connectionSetup";
import { CanvasRulers } from "@/components/diagrams/CanvasRulers";
import {
  CanvasContextMenu,
  type ContextAction,
  type ContextTarget,
} from "@/components/diagrams/CanvasContextMenu";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

registerDiagramCustomShapes();

export type CanvasToolMode =
  | "select"
  | "pan"
  | "pen"
  | "brush"
  | "eraser"
  | "connector"
  | "arrow"
  | "shape-place";

export type DefaultEdgeStyle = {
  edgeStyle: "orthogonal" | "straight" | "elbow";
  curved: boolean;
  endArrow: string;
  startArrow: string;
};

export type LayoutKindCanvas =
  | "vertical-flow"
  | "horizontal-flow"
  | "vertical-tree"
  | "horizontal-tree"
  | "radial"
  | "organic"
  | "circle"
  | "orthogonal";

// maxGraph can eval style/stencil strings when allowEval is true. Keep it off
// for production (default is already false; set explicitly for defense).
StencilShapeConfig.allowEval = false;
VertexHandlerConfig.rotationEnabled = true;
// Lucid / diagrams.net-like connector editing: virtual mid-segment bends + circular handles
EdgeHandlerConfig.virtualBendsEnabled = true;
EdgeHandlerConfig.virtualBendOpacity = 45;
EdgeHandlerConfig.handleShape = "circle";
EdgeHandlerConfig.selectionColor = "#3b82f6";
EdgeHandlerConfig.selectionDashed = true;
EdgeHandlerConfig.selectionStrokeWidth = 1.5;
EdgeHandlerConfig.connectFillColor = "#22c55e";
EdgeHandlerConfig.addBendOnShiftClickEnabled = true;
EdgeHandlerConfig.removeBendOnShiftClickEnabled = true;
HandleConfig.size = 8;

type Dir = "n" | "e" | "s" | "w";

const DIR_EXIT: Record<Dir, { exitX: number; exitY: number; entryX: number; entryY: number; dx: number; dy: number }> = {
  n: { exitX: 0.5, exitY: 0, entryX: 0.5, entryY: 1, dx: 0, dy: -140 },
  e: { exitX: 1, exitY: 0.5, entryX: 0, entryY: 0.5, dx: 160, dy: 0 },
  s: { exitX: 0.5, exitY: 1, entryX: 0.5, entryY: 0, dx: 0, dy: 140 },
  w: { exitX: 0, exitY: 0.5, entryX: 1, entryY: 0.5, dx: -160, dy: 0 },
};

const QUICK_SHAPES: { id: string; shape: string; label: string; w: number; h: number; preview: "rect" | "rounded" | "ellipse" | "diamond" }[] = [
  { id: "rect", shape: "rectangle", label: "Rectangle", w: 120, h: 60, preview: "rect" },
  { id: "rounded", shape: "rounded", label: "Rounded Rectangle", w: 120, h: 60, preview: "rounded" },
  { id: "ellipse", shape: "ellipse", label: "Circle / Ellipse", w: 80, h: 80, preview: "ellipse" },
  { id: "diamond", shape: "diamond", label: "Diamond", w: 90, h: 90, preview: "diamond" },
];

const KIND_SOFT_COLORS: Record<string, { fill: string; stroke: string; font: string }> = {
  decision: { fill: "#fff2cc", stroke: "#d6b656", font: "#333333" },
  diamond: { fill: "#fff2cc", stroke: "#d6b656", font: "#333333" },
  rhombus: { fill: "#fff2cc", stroke: "#d6b656", font: "#333333" },
  terminator: { fill: "#d5e8d4", stroke: "#82b366", font: "#1e293b" },
  ellipse: { fill: "#d5e8d4", stroke: "#82b366", font: "#1e293b" },
  cylinder: { fill: "#e1d5e7", stroke: "#9673a6", font: "#1e293b" },
  cloud: { fill: "#f5f5f5", stroke: "#666666", font: "#333333" },
  note: { fill: "#fff9c4", stroke: "#d6b656", font: "#333333" },
  stickyNote: { fill: "#fff59d", stroke: "#eab308", font: "#422006" },
  callout: { fill: "#ffe6cc", stroke: "#d79b00", font: "#333333" },
  firewall: { fill: "#f8cecc", stroke: "#b85450", font: "#333333" },
};

const PAGE_MARGIN = 40;

function getPaperSize(settings?: DiagramSettings) {
  const paper = settings?.paper ?? "a4-portrait";
  let base: { w: number; h: number };
  if (paper === "custom") {
    base = {
      w: settings?.pageWidth ?? PAPER_SIZES["a4-portrait"].w,
      h: settings?.pageHeight ?? PAPER_SIZES["a4-portrait"].h,
    };
  } else {
    base = PAPER_SIZES[paper as keyof typeof PAPER_SIZES] ?? PAPER_SIZES["a4-portrait"];
  }
  if (settings?.orientation === "landscape" && base.w < base.h) {
    return { w: base.h, h: base.w };
  }
  if (settings?.orientation === "portrait" && base.w > base.h && !paper.startsWith("widescreen") && paper !== "standard-4-3") {
    return { w: base.h, h: base.w };
  }
  return base;
}

/** Place the white page in the middle of the gray workspace (draw.io-style). */
function centerPageInViewport(graph: Graph, settings?: DiagramSettings) {
  const container = graph.container;
  const cw = container?.clientWidth ?? 0;
  const ch = container?.clientHeight ?? 0;
  if (cw <= 0 || ch <= 0) return;
  const scale = graph.getView().getScale() || 1;
  if (settings?.pageView === false) {
    graph.getView().setTranslate(PAGE_MARGIN / scale, PAGE_MARGIN / scale);
    return;
  }
  const paper = getPaperSize(settings);
  const paperW = paper.w * scale;
  const paperH = paper.h * scale;
  const tx = (cw - paperW) / 2 / scale;
  const ty = paperH + PAGE_MARGIN * 2 < ch ? (ch - paperH) / 2 / scale : PAGE_MARGIN / scale;
  graph.getView().setTranslate(tx, ty);
}

function fitGraphToContent(graph: Graph, settings?: DiagramSettings, onZoom?: (z: number) => void) {
  const container = graph.container;
  const cw = container?.clientWidth ?? 800;
  const ch = container?.clientHeight ?? 600;
  const pad = 48;

  if (settings?.pageView !== false) {
    const paper = getPaperSize(settings);
    const scale = Math.min(1, (cw - pad) / paper.w, (ch - pad) / paper.h);
    graph.getView().setScale(Number.isFinite(scale) && scale > 0 ? scale : 1);
    centerPageInViewport(graph, settings);
    onZoom?.(graph.getView().getScale());
    return;
  }

  const bounds = graph.getGraphBounds();
  if (!bounds || bounds.width <= 0 || bounds.height <= 0) {
    graph.getView().setScale(1);
    centerPageInViewport(graph, settings);
    onZoom?.(1);
    return;
  }
  const scale = Math.min(1, (cw - pad) / bounds.width, (ch - pad) / bounds.height);
  graph.getView().setScale(scale);
  const cx = bounds.x + bounds.width / 2;
  const cy = bounds.y + bounds.height / 2;
  graph.getView().setTranslate(cw / 2 / scale - cx, ch / 2 / scale - cy);
  onZoom?.(scale);
}

function syncPaperOverlay(graph: Graph, paperEl: HTMLElement | null) {
  if (!paperEl) return;
  const tr = graph.getView().getTranslate();
  const scale = graph.getView().getScale();
  paperEl.style.left = `${tr.x * scale}px`;
  paperEl.style.top = `${tr.y * scale}px`;
  paperEl.style.transform = `scale(${scale})`;
  paperEl.style.transformOrigin = "0 0";
}

function snapToGrid(n: number, grid: number) {
  return Math.round(n / grid) * grid;
}

function clientToGraph(graph: Graph, host: HTMLElement, clientX: number, clientY: number) {
  const rect = host.getBoundingClientRect();
  const scale = graph.getView().getScale();
  const tr = graph.getView().getTranslate();
  return {
    x: (clientX - rect.left) / scale - tr.x,
    y: (clientY - rect.top) / scale - tr.y,
  };
}

type FreehandStyle = {
  size: number;
  color: string;
  opacity: number;
  brush: "pen" | "brush";
};

function freehandStyleFromCell(cell: Cell): FreehandStyle {
  const parsed = parseCellValue(cell.getValue());
  const style = cell.getStyle() ?? {};
  return {
    size: parsed.freehand?.size ?? (typeof style.strokeWidth === "number" ? style.strokeWidth : 2),
    color: parsed.freehand?.color ?? (typeof style.strokeColor === "string" ? style.strokeColor : "#111827"),
    opacity: parsed.freehand?.opacity ?? 1,
    brush: parsed.freehand?.brush === "brush" ? "brush" : "pen",
  };
}

function pointsFromFreehandCell(cell: Cell): StrokePoint[] {
  const parsed = parseCellValue(cell.getValue());
  const pts = parsed.freehand?.points;
  if (!pts?.length) return [];
  return pts.map((p) => ({
    x: p[0]!,
    y: p[1]!,
    pressure: p[2] ?? 0.5,
  }));
}

function insertFreehandVertex(
  graph: Graph,
  graphPts: StrokePoint[],
  style: FreehandStyle
): Cell | null {
  if (graphPts.length < 2) return null;
  const xs = graphPts.map((p) => p.x);
  const ys = graphPts.map((p) => p.y);
  const pad = style.size + 4;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const maxX = Math.max(...xs) + pad;
  const maxY = Math.max(...ys) + pad;
  const relPts = graphPts.map(
    (p) => [p.x - minX, p.y - minY, p.pressure ?? 0.5] as [number, number, number]
  );
  const payload = JSON.stringify({
    kind: "freehand",
    label: "",
    freehand: {
      points: relPts,
      size: style.size,
      color: style.color,
      opacity: style.opacity,
      brush: style.brush,
    },
  });
  return graph.insertVertex({
    parent: graph.getDefaultParent(),
    id: crypto.randomUUID(),
    value: payload,
    position: [minX, minY],
    size: [Math.max(8, maxX - minX), Math.max(8, maxY - minY)],
    style: {
      shape: CUSTOM_SHAPE.freehand,
      fillColor: "none",
      strokeColor: style.color,
      strokeWidth: Math.max(1, style.size),
      opacity: Math.round(style.opacity * 100),
      fontSize: 1,
      fontColor: "none",
      diagramKind: "freehand",
      editable: false,
    } as CellStyle,
  });
}

/** Apply eraser samples (graph coords) to nearby freehand cells; mutates graph. */
function applyEraserToFreehand(
  graph: Graph,
  eraserGraphPts: StrokePoint[],
  radius: number
): boolean {
  if (!eraserGraphPts.length || radius <= 0) return false;
  let changed = false;
  const parent = graph.getDefaultParent();
  const vertices = graph.getChildVertices(parent);

  graph.getDataModel().beginUpdate();
  try {
    for (const cell of vertices) {
      if (!cell.isVertex()) continue;
      if (parseCellValue(cell.getValue()).kind !== "freehand") continue;
      const geo = cell.getGeometry();
      if (!geo) continue;
      const style = freehandStyleFromCell(cell);
      const eraseR = radius + style.size / 2;
      const expanded = {
        x: geo.x - eraseR,
        y: geo.y - eraseR,
        w: geo.width + eraseR * 2,
        h: geo.height + eraseR * 2,
      };
      const hitsBBox = eraserGraphPts.some(
        (p) =>
          p.x >= expanded.x &&
          p.x <= expanded.x + expanded.w &&
          p.y >= expanded.y &&
          p.y <= expanded.y + expanded.h
      );
      if (!hitsBBox) continue;

      const localPts = pointsFromFreehandCell(cell);
      if (localPts.length < 2) continue;
      const eraserLocal = eraserGraphPts.map((p) => ({
        x: p.x - geo.x,
        y: p.y - geo.y,
        pressure: 0.5,
      }));
      const runs = erasePolylineByRadius(localPts, eraserLocal, eraseR);
      const same =
        runs.length === 1 &&
        runs[0]!.length === localPts.length &&
        runs[0]!.every((p, i) => p.x === localPts[i]!.x && p.y === localPts[i]!.y);
      if (same) continue;

      changed = true;
      if (runs.length === 0) {
        graph.removeCells([cell]);
        continue;
      }

      if (runs.length === 1) {
        const run = runs[0]!;
        const graphPts = run.map((p) => ({
          x: p.x + geo.x,
          y: p.y + geo.y,
          pressure: p.pressure,
        }));
        const xs = graphPts.map((p) => p.x);
        const ys = graphPts.map((p) => p.y);
        const pad = style.size + 4;
        const minX = Math.min(...xs) - pad;
        const minY = Math.min(...ys) - pad;
        const maxX = Math.max(...xs) + pad;
        const maxY = Math.max(...ys) + pad;
        const relPts = graphPts.map(
          (p) => [p.x - minX, p.y - minY, p.pressure ?? 0.5] as [number, number, number]
        );
        const payload = JSON.stringify({
          kind: "freehand",
          label: "",
          freehand: {
            points: relPts,
            size: style.size,
            color: style.color,
            opacity: style.opacity,
            brush: style.brush,
          },
        });
        const g = geo.clone();
        g.x = minX;
        g.y = minY;
        g.width = Math.max(8, maxX - minX);
        g.height = Math.max(8, maxY - minY);
        graph.getDataModel().setValue(cell, payload);
        graph.getDataModel().setGeometry(cell, g);
        continue;
      }

      // 2+ runs → remove original, insert one cell per run
      graph.removeCells([cell]);
      for (const run of runs) {
        const graphPts = run.map((p) => ({
          x: p.x + geo.x,
          y: p.y + geo.y,
          pressure: p.pressure,
        }));
        insertFreehandVertex(graph, graphPts, style);
      }
    }
    if (changed) graph.setSelectionCells([]);
  } finally {
    graph.getDataModel().endUpdate();
  }
  return changed;
}

function edgeStyleKey(kind: DefaultEdgeStyle["edgeStyle"]): string {
  if (kind === "straight") return "none";
  if (kind === "elbow") return "elbowEdgeStyle";
  return "orthogonalEdgeStyle";
}

/**
 * Explicit style for a new edge. maxGraph inserts connector edges with an empty
 * style and only merges the stylesheet at render time, so the routing has to be
 * written onto the cell or serialization cannot tell it apart from straight.
 */
function buildEdgeCellStyle(preset: DefaultEdgeStyle): CellStyle {
  return {
    edgeStyle: edgeStyleKey(preset.edgeStyle),
    endArrow: preset.endArrow === "none" ? undefined : preset.endArrow,
    startArrow: preset.startArrow === "none" ? undefined : preset.startArrow,
    strokeColor: "#64748b",
    strokeWidth: 1.5,
    labelBackgroundColor: "#ffffff",
    rounded: preset.edgeStyle !== "straight",
    curved: preset.curved,
  } as CellStyle;
}

function applyDefaultEdgeStyle(graph: Graph, preset: DefaultEdgeStyle) {
  try {
    graph.getStylesheet().putDefaultEdgeStyle(buildEdgeCellStyle(preset));
  } catch {
    /* ignore */
  }
}

function applyToolModeToGraph(
  graph: Graph,
  mode: CanvasToolMode,
  opts: { readOnly: boolean; host: HTMLElement | null; spacePan?: boolean }
) {
  const drawing = mode === "pen" || mode === "brush" || mode === "eraser";
  const connecting = mode === "connector" || mode === "arrow";
  const isPan = mode === "pan" || Boolean(opts.spacePan);
  const isShapePlace = mode === "shape-place";
  const panning = isPan;
  graph.setPanning(panning);
  const connectable =
    !opts.readOnly && !drawing && !isPan && !isShapePlace && (connecting || mode === "select");
  graph.setConnectable(connectable);
  const ch = graph.getPlugin("ConnectionHandler") as { setEnabled?: (v: boolean) => void } | null;
  ch?.setEnabled?.(connectable && (connecting || mode === "select"));

  // Drawing tools must not select/move/rubberband
  const interactive = !drawing && !isShapePlace && !opts.readOnly && !isPan;
  graph.setCellsMovable(interactive);
  graph.setCellsResizable(interactive);
  graph.setCellsEditable(interactive && mode === "select");
  const rb = graph.getPlugin("RubberBandHandler") as { setEnabled?: (v: boolean) => void } | null;
  rb?.setEnabled?.(interactive && mode === "select");

  if (opts.host) {
    if (drawing || isShapePlace) opts.host.style.cursor = "crosshair";
    else if (isPan) opts.host.style.cursor = opts.spacePan && mode !== "pan" ? "grab" : "grab";
    else if (connecting) opts.host.style.cursor = "crosshair";
    else opts.host.style.cursor = "";
  }
}

export type SelectionInfo = {
  cells: Cell[];
  isEdge: boolean;
  isVertex: boolean;
  style: CellStyle;
};

export type DiagramCanvasHandle = {
  getGraph: () => Graph | null;
  loadPage: (page: DiagramPage, opts?: { fit?: boolean }) => void;
  serializePage: (meta: Pick<DiagramPage, "id" | "name">) => DiagramPage | null;
  addShape: (def: ShapeDef, at?: { x: number; y: number }) => void;
  /** Insert centered in current viewport (staggered), select, and focus — draw.io click-to-add. */
  insertShapeCentered: (def: ShapeDef) => void;
  /** Place shape at client (screen) coords — accounts for zoom/pan/scroll. */
  addShapeAtClient: (def: ShapeDef, clientX: number, clientY: number) => void;
  addConnectedShape: (
    fromCellId: string,
    dir: Dir,
    shape: string
  ) => void;
  deleteSelection: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  zoomIn: () => void;
  zoomOut: () => void;
  setZoom: (factor: number) => void;
  getZoom: () => number;
  resetView: () => void;
  fitPageWidth: () => void;
  bringToFront: () => void;
  sendToBack: () => void;
  bringForward: () => void;
  sendBackward: () => void;
  rotate90: () => void;
  flipHorizontal: () => void;
  flipVertical: () => void;
  autosizeSelection: () => void;
  selectAll: () => void;
  selectVertices: () => void;
  selectEdges: () => void;
  selectNone: () => void;
  clearSelection: () => void;
  applyStyle: (patch: Partial<CellStyle>) => void;
  copyStyle: () => void;
  pasteStyle: () => void;
  hasCopiedStyle: () => boolean;
  setAsDefaultStyle: () => void;
  clearDefaultStyle: () => void;
  reverseEdge: () => void;
  setCellGeometry: (x: number, y: number, w: number, h: number, rotation?: number) => void;
  getSelectionGeometry: () => { x: number; y: number; w: number; h: number; rotation: number } | null;
  updateSelectedMetadata: (patch: {
    data?: Record<string, string>;
    tooltip?: string;
    link?: string;
    tags?: string[];
  }) => void;
  getSelectedMetadata: () => {
    data: Record<string, string>;
    tooltip: string;
    link: string;
    tags: string[];
    label: string;
  } | null;
  selectByTag: (tag: string) => void;
  setTagVisibility: (tag: string, visible: boolean) => void;
  align: (dir: "left" | "center" | "right" | "top" | "middle" | "bottom") => void;
  distribute: (axis: "h" | "v") => void;
  autoLayout: () => void;
  copy: () => void;
  cut: () => void;
  paste: () => void;
  duplicate: () => void;
  nudge: (dx: number, dy: number) => void;
  setReadOnly: (ro: boolean) => void;
  setSpacePanning: (on: boolean) => void;
  fitToContent: () => void;
  runLayout: (kind: LayoutKindCanvas) => void;
  magicCleanup: () => void;
  insertTable: (
    rows: number,
    cols: number,
    opts?: { title?: boolean; container?: boolean }
  ) => void;
  insertContainer: (title?: string) => void;
  insertFreehand: (
    points: Array<[number, number] | [number, number, number]>,
    style: { size: number; color: string; opacity: number; brush: "pen" | "brush" }
  ) => void;
  setToolMode: (mode: CanvasToolMode) => void;
  setPendingShape: (shape: string | null) => void;
  setDefaultEdgeStyle: (style: DefaultEdgeStyle) => void;
  setPenStyle: (style: {
    size: number;
    color: string;
    opacity: number;
    brush?: "pen" | "brush";
  }) => void;
  setEraserStyle: (style: { size: number }) => void;
  focusNodes: (ids: string[]) => void;
  setFocusMode: (on: boolean, seedIds?: string[]) => void;
  playFlow: () => void;
  pauseFlow: () => void;
  restartFlow: () => void;
  stepFlow: () => void;
  stepFlowBack: () => void;
  setFlowSpeed: (s: number) => void;
  getSelectionBounds: () => { x: number; y: number; w: number; h: number } | null;
  lockSelection: (locked: boolean) => void;
  selectById: (id: string) => void;
  setCellHidden: (id: string, hidden: boolean) => void;
  setCellLockedById: (id: string, locked: boolean) => void;
  groupSelection: () => void;
  ungroupSelection: () => void;
  removeFromGroup: () => void;
  /** Clear waypoints and let orthogonal router recompute (draw.io auto-route). */
  autoRouteEdges: () => void;
  /** Remove bend points from selected edges. */
  clearWaypoints: () => void;
  /** Toggle floating vs fixed terminal attachment on selected edges. */
  setEdgeFloating: (floating: boolean) => void;
  /** Find cells whose label contains query (case-insensitive). */
  findByLabel: (query: string) => string[];
  /** Replace label text on matching cells; returns count replaced. */
  replaceLabels: (find: string, replace: string, all?: boolean) => number;
  startInlineEdit: () => void;
};

type HoverUi = {
  cellId: string;
  left: number;
  top: number;
  width: number;
  height: number;
};

type Props = {
  className?: string;
  settings?: DiagramSettings;
  onDirty?: () => void;
  onSelectionChange?: (info: SelectionInfo | null) => void;
  onZoomChange?: (zoom: number) => void;
  onShapePlaced?: () => void;
  onGraphReady?: () => void;
  onCanvasAction?: (action: ContextAction) => void;
  readOnly?: boolean;
};

function resolveShapeDef(shapeName: string): ShapeDef {
  const found = allShapes().find((s) => s.shape === shapeName || s.id === shapeName);
  if (found) return found;
  return {
    id: shapeName,
    label: shapeName === "text" ? "Text" : shapeName.charAt(0).toUpperCase() + shapeName.slice(1),
    shape: shapeName,
    w: 120,
    h: shapeName === "text" ? 40 : 60,
    category: "general",
    preview: "rect",
  };
}

function buildVertexStyleFromDef(
  def: ShapeDef,
  settings?: DiagramSettings,
  defaultOverride?: Partial<CellStyle> | null
): CellStyle {
  const mapped = shapeToMaxStyle(def.shape);
  const theme = getTheme(settings?.theme);
  const autoSoft = settings?.automaticDefaultStyle !== false;
  const soft = autoSoft ? KIND_SOFT_COLORS[def.shape] : undefined;
  const isText = def.shape === "text";
  const ds = def.defaultStyle;
  const ov = defaultOverride ?? undefined;

  const fillColor =
    ov?.fillColor ??
    ds?.fillColor ??
    soft?.fill ??
    mapped.fillColor ??
    (isText ? "none" : theme.defaultFill);
  const strokeColor =
    ov?.strokeColor ??
    ds?.strokeColor ??
    soft?.stroke ??
    mapped.strokeColor ??
    (isText ? "none" : theme.defaultStroke);
  const fontColor =
    ov?.fontColor ??
    ds?.fontColor ??
    soft?.font ??
    mapped.fontColor ??
    theme.defaultFontColor;

  const style: CellStyle = {
    ...mapped,
    fillColor,
    strokeColor,
    strokeWidth: ov?.strokeWidth ?? theme.strokeWidth ?? 1.5,
    fontSize: ov?.fontSize ?? 12,
    fontColor,
    fontFamily: ov?.fontFamily ?? theme.fontFamily ?? "Helvetica",
    whiteSpace: "wrap",
    ...(ds?.dashed ? { dashed: true } : {}),
    ...(typeof ds?.fontStyle === "number" ? { fontStyle: ds.fontStyle } : {}),
    ...(typeof ds?.rounded === "boolean"
      ? { rounded: ds.rounded }
      : settings?.rounded && def.shape === "rectangle"
        ? { rounded: true, arcSize: 16 }
        : {}),
    ...(settings?.shadow || ov?.shadow ? { shadow: true } : {}),
  };
  const rec = style as Record<string, unknown>;
  if (settings?.sketch) rec.diagramSketch = "1";
  return style;
}

function syncSvgEffects(graph: Graph, settings?: DiagramSettings) {
  const parent = graph.getDefaultParent();
  const cells = graph.getChildCells(parent, true, true);
  const globalSketch = Boolean(settings?.sketch);
  const flowOn = settings?.flowAnimations !== false;
  for (const cell of cells) {
    const state = graph.getView().getState(cell);
    const shapeNode = (state?.shape as { node?: Element | null } | null)?.node;
    if (!shapeNode) continue;
    const st = (cell.getStyle() ?? {}) as Record<string, unknown>;
    const isSketch = globalSketch || st.diagramSketch === "1" || st.diagramSketch === true;
    if (isSketch) {
      shapeNode.setAttribute("filter", "url(#diagram-sketch-filter)");
    } else if (shapeNode.getAttribute("filter") === "url(#diagram-sketch-filter)") {
      shapeNode.removeAttribute("filter");
    }

    if (cell.isEdge()) {
      const isFlow = flowOn && (st.diagramFlowAnimation === "1" || st.diagramFlowAnimation === true);
      shapeNode.classList.toggle("diagram-flow-edge", isFlow);
    }
  }
}

export const DiagramCanvas = forwardRef<DiagramCanvasHandle, Props>(function DiagramCanvas(
  {
    className,
    settings,
    onDirty,
    onSelectionChange,
    onZoomChange,
    onShapePlaced,
    onGraphReady,
    onCanvasAction,
    readOnly = false,
  },
  ref
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<Graph | null>(null);
  const undoRef = useRef<UndoManager | null>(null);
  const dirtySkip = useRef(false);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const readOnlyRef = useRef(readOnly);
  readOnlyRef.current = readOnly;
  const onCanvasActionRef = useRef(onCanvasAction);
  onCanvasActionRef.current = onCanvasAction;
  const copiedStyleRef = useRef<Partial<CellStyle> | null>(null);
  const defaultVertexStyleRef = useRef<Partial<CellStyle> | null>(null);
  const insertStaggerRef = useRef(0);
  const [contextTarget, setContextTarget] = useState<ContextTarget | null>(null);
  const [rulerState, setRulerState] = useState({
    scale: 1,
    tx: 0,
    ty: 0,
    w: 800,
    h: 600,
  });
  const [rulerCursor, setRulerCursor] = useState<{ x: number; y: number } | null>(null);

  const [hoverUi, setHoverUi] = useState<HoverUi | null>(null);
  const [paletteDir, setPaletteDir] = useState<Dir | null>(null);
  const [paletteHover, setPaletteHover] = useState<string | null>(null);
  const [quickInsertDir, setQuickInsertDir] = useState<Dir | null>(null);
  const [quickSearch, setQuickSearch] = useState("");
  const arrowHoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [arrowDrag, setArrowDrag] = useState<{
    cellId: string;
    dir: Dir;
    startGx: number;
    startGy: number;
    endGx: number;
    endGy: number;
    snapPort: { cellId: string; rx: number; ry: number; gx: number; gy: number } | null;
    snapBody: { cellId: string; x: number; y: number; w: number; h: number } | null;
  } | null>(null);
  const connectorPressRef = useRef<{ x: number; y: number; hadCell: boolean } | null>(null);
  const [toolModeUi, setToolModeUi] = useState<CanvasToolMode>("select");
  const [strokePreview, setStrokePreview] = useState<{
    d: string;
    color: string;
    opacity: number;
    size: number;
    left: number;
    top: number;
    width: number;
    height: number;
    vbW: number;
    vbH: number;
  } | null>(null);
  const [eraserCursor, setEraserCursor] = useState<{ x: number; y: number; r: number } | null>(
    null
  );
  const paletteDirRef = useRef<Dir | null>(null);
  paletteDirRef.current = paletteDir;

  const toolModeRef = useRef<CanvasToolMode>("select");
  const pendingShapeRef = useRef<string | null>(null);
  const defaultEdgeStyleRef = useRef<DefaultEdgeStyle>({
    edgeStyle: "orthogonal",
    curved: false,
    endArrow: "classic",
    startArrow: "none",
  });
  const onShapePlacedRef = useRef(onShapePlaced);
  onShapePlacedRef.current = onShapePlaced;
  const penStyleRef = useRef({ size: 2, color: "#111827", opacity: 1, brush: "pen" as "pen" | "brush" });
  const eraserStyleRef = useRef({ size: 14 });
  const freehandPtsRef = useRef<StrokePoint[]>([]);
  const freehandDrawingRef = useRef(false);
  const erasingRef = useRef(false);
  const eraseDirtyRef = useRef(false);
  const connectingRef = useRef(false);
  const focusModeRef = useRef(false);
  const focusSeedRef = useRef<string[]>([]);
  const flowTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const flowIndexRef = useRef(0);
  const flowSpeedRef = useRef(1);
  const flowEdgesRef = useRef<Cell[]>([]);
  const flowOrigStylesRef = useRef<Map<string, CellStyle>>(new Map());
  const onDirtyRef = useRef(onDirty);
  onDirtyRef.current = onDirty;
  const onZoomChangeRef = useRef(onZoomChange);
  onZoomChangeRef.current = onZoomChange;
  const emitSelectionRef = useRef<() => void>(() => undefined);
  const onGraphReadyRef = useRef(onGraphReady);
  onGraphReadyRef.current = onGraphReady;
  const graphReadyRef = useRef(false);
  const pendingPageRef = useRef<{ page: DiagramPage; fit?: boolean } | null>(null);
  const spacePanRef = useRef(false);
  const lastContainerSizeRef = useRef({ w: 0, h: 0 });
  const lastPaperLayoutRef = useRef("");
  const [tableEdit, setTableEdit] = useState<{
    cellId: string;
    row: number;
    col: number;
    value: string;
  } | null>(null);
  const [tableEditDraft, setTableEditDraft] = useState("");
  const tableEditResolverRef = useRef<((value: string | null) => void) | null>(null);

  const emitSelection = useCallback(() => {
    const graph = graphRef.current;
    if (!graph || !onSelectionChange) return;
    const cells = graph.getSelectionCells();
    if (!cells.length) {
      onSelectionChange(null);
      return;
    }
    const cell = cells[0];
    onSelectionChange({
      cells,
      isEdge: cell.isEdge(),
      isVertex: cell.isVertex(),
      style: { ...(cell.getStyle() ?? {}) },
    });
  }, [onSelectionChange]);
  emitSelectionRef.current = emitSelection;

  const updateHoverFromCell = useCallback((cell: Cell | null) => {
    const graph = graphRef.current;
    const root = rootRef.current;
    const mode = toolModeRef.current;
    if (mode !== "select") {
      setHoverUi(null);
      setPaletteDir(null);
      setQuickInsertDir(null);
      return;
    }
    if (!graph || !root || !cell || !cell.isVertex() || readOnlyRef.current) {
      setHoverUi(null);
      setPaletteDir(null);
      setQuickInsertDir(null);
      return;
    }
    if (settingsRef.current?.connectionArrows === false && mode === "select") {
      setHoverUi(null);
      setPaletteDir(null);
      setQuickInsertDir(null);
      return;
    }
    const state = graph.getView().getState(cell);
    if (!state) {
      setHoverUi(null);
      return;
    }
    // state.x/y are view coords relative to the graph container (host).
    // Overlay is positioned inside rootRef which may scroll — offset by host position.
    const host = hostRef.current;
    const hostLeft = host ? host.offsetLeft : 0;
    const hostTop = host ? host.offsetTop : 0;
    setHoverUi({
      cellId: cell.getId() || "",
      left: hostLeft + state.x,
      top: hostTop + state.y,
      width: state.width,
      height: state.height,
    });
    void root;
  }, []);

  const pageMetaRef = useRef<{ layers?: DiagramPage["layers"]; activeLayerId?: string }>({});

  const applyLayerVisibility = useCallback((graph: Graph, page: DiagramPage) => {
    const layers = page.layers ?? [];
    if (!layers.length) return;
    const visibility = new Map(layers.map((l) => [l.id, l.visible !== false]));
    const parent = graph.getDefaultParent();
    const cells = graph.getChildCells(parent, true, true);
    for (const cell of cells) {
      const style = (cell.getStyle() ?? {}) as Record<string, unknown>;
      const layerId = typeof style.diagramLayerId === "string" ? style.diagramLayerId : layers[0]?.id;
      const visible = layerId ? visibility.get(layerId) !== false : true;
      if (cell.isVisible() !== visible) {
        graph.getDataModel().setVisible(cell, visible);
      }
    }
  }, []);

  const applyLoadPage = useCallback(
    (page: DiagramPage, fit = false) => {
      const graph = graphRef.current;
      if (!graph) {
        pendingPageRef.current = { page, fit };
        return;
      }
      pageMetaRef.current = {
        layers: page.layers,
        activeLayerId: page.activeLayerId,
      };
      // Suppress dirty + discard load edits so Ctrl+Z never undoes a full wipe.
      dirtySkip.current = true;
      toMaxGraph(graph, page);
      applyLayerVisibility(graph, page);
      undoRef.current?.clear();
      dirtySkip.current = false;
      if (fit && settingsRef.current?.pageView === false) {
        fitGraphToContent(graph, settingsRef.current, (z) => onZoomChangeRef.current?.(z));
      } else {
        const settings = settingsRef.current;
        if (fit && settings?.pageView !== false) {
          const paper = getPaperSize(settings);
          const cw = graph.container?.clientWidth ?? 800;
          const scale = Math.min(1, Math.max(0.15, (cw - 80) / paper.w));
          graph.getView().setScale(scale);
          onZoomChangeRef.current?.(scale);
        }
        centerPageInViewport(graph, settings);
      }
      syncPaperOverlay(graph, paperRef.current);
      emitSelection();
      requestAnimationFrame(() => {
        const g = graphRef.current;
        if (!g) return;
        centerPageInViewport(g, settingsRef.current);
        syncPaperOverlay(g, paperRef.current);
        g.sizeDidChange();
      });
    },
    [emitSelection, applyLayerVisibility]
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    InternalEvent.disableContextMenu(host);
    const plugins = getDefaultPlugins();
    if (!plugins.includes(RubberBandHandler)) plugins.push(RubberBandHandler);
    const graph = new Graph(host, undefined, plugins);
    graph.setPanning(true);
    graph.setConnectable(!readOnly);
    graph.setCellsEditable(!readOnly);
    graph.setCellsResizable(!readOnly);
    graph.setCellsMovable(!readOnly);
    graph.setAllowDanglingEdges(true);
    graph.setDisconnectOnMove(false);
    graph.setGridEnabled(settings?.grid !== false);
    graph.setGridSize(settings?.gridSize ?? 10);
    graph.setTooltips(true);
    graph.setHtmlLabels(true);
    centerPageInViewport(graph, settingsRef.current);
    graph.getView().setAllowEval(false);

    // Never show raw JSON payloads as labels (table/freehand/container)
    graph.convertValueToString = (cell: Cell) => cellValueToDisplay(cell.getValue());
    (graph as Graph & { getTooltipForCell?: (cell: Cell) => string }).getTooltipForCell = (
      cell: Cell
    ) => {
      if (settingsRef.current?.tooltips === false) return "";
      const parsed = parseCellValue(cell.getValue());
      const parts: string[] = [];
      if (parsed.tooltip) parts.push(parsed.tooltip);
      if (parsed.link) parts.push(`Link: ${parsed.link}`);
      return parts.join("\n");
    };
    const baseIsHtmlLabel = graph.isHtmlLabel.bind(graph);
    graph.isHtmlLabel = (cell: Cell) => {
      const kind = parseCellValue(cell.getValue()).kind;
      if (kind === "table") return true;
      return baseIsHtmlLabel(cell);
    };
    const cellIsDiagramLocked = (cell: Cell) => {
      const style = (cell.getStyle() ?? {}) as Record<string, unknown>;
      return style.diagramLocked === "1" || style.diagramLocked === true;
    };
    const baseIsCellEditable = graph.isCellEditable.bind(graph);
    graph.isCellEditable = (cell: Cell) => {
      if (readOnlyRef.current) return false;
      if (cellIsDiagramLocked(cell)) return false;
      const kind = parseCellValue(cell.getValue()).kind;
      if (kind === "freehand") return false;
      // Tables use custom double-click cell editor (prompt), not in-place HTML edit
      if (kind === "table") return false;
      return baseIsCellEditable(cell);
    };
    const baseIsCellMovable = graph.isCellMovable.bind(graph);
    graph.isCellMovable = (cell: Cell) => {
      if (readOnlyRef.current) return false;
      if (cellIsDiagramLocked(cell)) return false;
      return baseIsCellMovable(cell);
    };
    const baseIsCellResizable = graph.isCellResizable.bind(graph);
    graph.isCellResizable = (cell: Cell) => {
      if (readOnlyRef.current) return false;
      if (cellIsDiagramLocked(cell)) return false;
      return baseIsCellResizable(cell);
    };
    const baseCellLabelChanged = graph.cellLabelChanged.bind(graph);
    graph.cellLabelChanged = (cell: Cell, value: unknown, autoSize?: boolean) => {
      const next = encodeEditedCellValue(cell.getValue(), String(value ?? ""));
      baseCellLabelChanged(cell, next, Boolean(autoSize));
    };

    configureGraphConnections(graph, {
      connectionPointsEnabled: () => settingsRef.current?.connectionPoints !== false,
      snapToPoint: () => settingsRef.current?.snapToPoint === true,
    });

    const selectionHandler = graph.getPlugin("SelectionHandler") as SelectionHandler | null;
    if (selectionHandler) {
      selectionHandler.guidesEnabled = settingsRef.current?.guides !== false;
    }

    const undo = new UndoManager();
    const listener = (_sender: unknown, evt: { getProperty: (k: string) => unknown }) => {
      undo.undoableEditHappened(evt.getProperty("edit") as never);
      if (!dirtySkip.current) onDirty?.();
    };
    graph.getDataModel().addListener(InternalEvent.UNDO, listener as never);
    graph.getView().addListener(InternalEvent.UNDO, listener as never);

    const syncRuler = () => {
      const tr = graph.getView().getTranslate();
      const root = rootRef.current;
      setRulerState({
        scale: graph.getView().getScale(),
        tx: tr.x,
        ty: tr.y,
        w: root?.clientWidth ?? 800,
        h: root?.clientHeight ?? 600,
      });
    };

    graph.getView().addListener(InternalEvent.SCALE, () => {
      syncPaperOverlay(graph, paperRef.current);
      syncRuler();
      syncSvgEffects(graph, settingsRef.current);
      onZoomChangeRef.current?.(graph.getView().getScale());
      emitSelectionRef.current();
    });
    graph.getView().addListener(InternalEvent.TRANSLATE, () => {
      syncPaperOverlay(graph, paperRef.current);
      syncRuler();
      emitSelectionRef.current();
    });
    graph.getDataModel().addListener(InternalEvent.CHANGE, () => {
      requestAnimationFrame(() => syncSvgEffects(graph, settingsRef.current));
    });

    const refreshHover = () => {
      if (paletteDirRef.current) return;
      const sel = graph.getSelectionCells().find((c) => c.isVertex());
      if (sel) updateHoverFromCell(sel);
    };

    graph.getSelectionModel().addListener(InternalEvent.CHANGE, () => {
      emitSelection();
      const sel = graph.getSelectionCells();
      const v = sel.find((c) => c.isVertex()) ?? null;
      updateHoverFromCell(v);
      if (v && isConnectableDiagramVertex(v)) pinConnectionPoints(graph, v);
      else clearConnectionPoints(graph);
    });

    graph.getView().addListener(InternalEvent.SCALE, refreshHover as never);
    graph.getView().addListener(InternalEvent.TRANSLATE, refreshHover as never);
    graph.getDataModel().addListener(InternalEvent.CHANGE, refreshHover as never);

    const mouseListener = {
      mouseDown: (_sender: unknown, me: { getCell: () => Cell | null; getEvent: () => MouseEvent }) => {
        if (readOnlyRef.current) return;
        const mode = toolModeRef.current;
        const evt = me.getEvent();

        if (mode === "shape-place" && pendingShapeRef.current) {
          const shapeName = pendingShapeRef.current;
          const pt = clientToGraph(graph, host, evt.clientX, evt.clientY);
          const def = resolveShapeDef(shapeName);
          const w = def.w ?? 120;
          const h = def.h ?? 60;
          const grid = graph.getGridSize();
          const x = snapToGrid(pt.x - w / 2, grid);
          const y = snapToGrid(pt.y - h / 2, grid);
          const mapped = shapeToMaxStyle(def.shape);
          const style: CellStyle = {
            ...mapped,
            fillColor: mapped.fillColor ?? "#dae8fc",
            strokeColor: mapped.strokeColor ?? "#6c8ebf",
            strokeWidth: 1.5,
            fontSize: 12,
            fontColor: "#333333",
            whiteSpace: "wrap",
          };
          graph.getDataModel().beginUpdate();
          try {
            const cell = graph.insertVertex({
              parent: graph.getDefaultParent(),
              id: crypto.randomUUID(),
              value: def.shape === "text" ? "Text" : "",
              position: [x, y],
              size: [w, h],
              style,
            });
            graph.setSelectionCell(cell);
          } finally {
            graph.getDataModel().endUpdate();
          }
          pendingShapeRef.current = null;
          toolModeRef.current = "select";
          setToolModeUi("select");
          applyToolModeToGraph(graph, "select", { readOnly: readOnlyRef.current, host, spacePan: spacePanRef.current });
          onDirtyRef.current?.();
          onShapePlacedRef.current?.();
          evt.preventDefault?.();
          return;
        }

        if (mode === "connector" || mode === "arrow") {
          connectingRef.current = true;
          connectorPressRef.current = {
            x: evt.clientX,
            y: evt.clientY,
            hadCell: Boolean(me.getCell()),
          };
        }
        setQuickInsertDir(null);

        if (mode !== "pen" && mode !== "brush" && mode !== "eraser") return;
        if (mode === "eraser") {
          erasingRef.current = true;
          eraseDirtyRef.current = false;
          freehandPtsRef.current = [];
          const pt = clientToGraph(graph, host, evt.clientX, evt.clientY);
          freehandPtsRef.current.push({ x: pt.x, y: pt.y, pressure: 0.5 });
          const radius = Math.max(2, eraserStyleRef.current.size / 2);
          if (applyEraserToFreehand(graph, [{ x: pt.x, y: pt.y }], radius)) {
            eraseDirtyRef.current = true;
          }
          setEraserCursor({ x: pt.x, y: pt.y, r: radius });
          me.getEvent().preventDefault?.();
          InternalEvent.consume(me.getEvent());
          return;
        }
        freehandDrawingRef.current = true;
        freehandPtsRef.current = [];
        setStrokePreview(null);
        const pt = clientToGraph(graph, host, evt.clientX, evt.clientY);
        freehandPtsRef.current.push({ x: pt.x, y: pt.y, pressure: 0.5 });
        me.getEvent().preventDefault?.();
        // Prevent maxGraph selection on pen down
        InternalEvent.consume(me.getEvent());
      },
      mouseUp: (_sender: unknown, me: { getCell: () => Cell | null; getEvent: () => MouseEvent }) => {
        connectingRef.current = false;
        const cp = connectorPressRef.current;
        connectorPressRef.current = null;
        const upMode = toolModeRef.current;
        if (
          cp &&
          !cp.hadCell &&
          (upMode === "connector" || upMode === "arrow") &&
          !readOnlyRef.current
        ) {
          const evt = me.getEvent();
          if (Math.hypot(evt.clientX - cp.x, evt.clientY - cp.y) < 5) {
            const pt = clientToGraph(graph, host, evt.clientX, evt.clientY);
            const grid = graph.getGridSize() || 10;
            const x1 = snapToGrid(pt.x - 60, grid);
            const y1 = snapToGrid(pt.y, grid);
            const x2 = snapToGrid(pt.x + 60, grid);
            const edgeStyle = buildEdgeCellStyle(defaultEdgeStyleRef.current);
            if (upMode === "arrow") edgeStyle.endArrow = "classic";
            graph.getDataModel().beginUpdate();
            try {
              const edge = graph.insertEdge({
                parent: graph.getDefaultParent(),
                id: crypto.randomUUID(),
                value: "",
                source: null,
                target: null,
                style: edgeStyle,
              });
              const geo = new Geometry(0, 0, 0, 0);
              geo.relative = true;
              geo.setTerminalPoint(new Point(x1, y1), true);
              geo.setTerminalPoint(new Point(x2, y1), false);
              graph.getDataModel().setGeometry(edge, geo);
              graph.setSelectionCell(edge);
            } finally {
              graph.getDataModel().endUpdate();
            }
            onDirtyRef.current?.();
            return;
          }
        }
        if (erasingRef.current) {
          erasingRef.current = false;
          freehandPtsRef.current = [];
          setEraserCursor(null);
          if (eraseDirtyRef.current) {
            eraseDirtyRef.current = false;
            onDirtyRef.current?.();
          }
          return;
        }
        if (!freehandDrawingRef.current) return;
        freehandDrawingRef.current = false;
        setStrokePreview(null);
        const pts = freehandPtsRef.current;
        freehandPtsRef.current = [];
        if (pts.length < 2) return;
        const mode = toolModeRef.current;
        const brush: "pen" | "brush" = mode === "brush" ? "brush" : "pen";
        const style: FreehandStyle = { ...penStyleRef.current, brush };
        insertFreehandVertex(graph, pts, style);
        graph.setSelectionCells([]);
        onDirtyRef.current?.();
      },
      mouseMove: (_sender: unknown, me: { getCell: () => Cell | null; getEvent: () => MouseEvent }) => {
        if (readOnlyRef.current) return;
        if (erasingRef.current) {
          const evt = me.getEvent();
          const pt = clientToGraph(graph, host, evt.clientX, evt.clientY);
          const prev = freehandPtsRef.current[freehandPtsRef.current.length - 1];
          freehandPtsRef.current.push({ x: pt.x, y: pt.y, pressure: 0.5 });
          // Keep trail short — only need last segment for coverage
          if (freehandPtsRef.current.length > 8) {
            freehandPtsRef.current = freehandPtsRef.current.slice(-4);
          }
          const radius = Math.max(2, eraserStyleRef.current.size / 2);
          const samples: StrokePoint[] = prev
            ? [prev, { x: pt.x, y: pt.y }]
            : [{ x: pt.x, y: pt.y }];
          if (applyEraserToFreehand(graph, samples, radius)) {
            eraseDirtyRef.current = true;
          }
          setEraserCursor({ x: pt.x, y: pt.y, r: radius });
          return;
        }
        if (freehandDrawingRef.current) {
          const evt = me.getEvent();
          const pt = clientToGraph(graph, host, evt.clientX, evt.clientY);
          freehandPtsRef.current.push({ x: pt.x, y: pt.y, pressure: 0.5 });
          const pts = freehandPtsRef.current;
          if (pts.length >= 2) {
            const style = penStyleRef.current;
            const xs = pts.map((p) => p.x);
            const ys = pts.map((p) => p.y);
            const pad = style.size + 4;
            const minX = Math.min(...xs) - pad;
            const minY = Math.min(...ys) - pad;
            const maxX = Math.max(...xs) + pad;
            const maxY = Math.max(...ys) + pad;
            const rel = pts.map((p) => ({
              x: p.x - minX,
              y: p.y - minY,
              pressure: p.pressure,
            }));
            const d =
              rel.length < 2
                ? ""
                : `M ${rel[0]!.x.toFixed(2)} ${rel[0]!.y.toFixed(2)}` +
                  rel
                    .slice(1)
                    .map((p) => ` L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
                    .join("");
            const scale = graph.getView().getScale();
            const tr = graph.getView().getTranslate();
            const vbW = Math.max(1, maxX - minX);
            const vbH = Math.max(1, maxY - minY);
            setStrokePreview({
              d,
              color: style.color,
              opacity: style.opacity,
              size: style.size,
              left: (minX + tr.x) * scale,
              top: (minY + tr.y) * scale,
              width: vbW * scale,
              height: vbH * scale,
              vbW,
              vbH,
            });
          }
          return;
        }
        if (paletteDirRef.current) return;
        const mode = toolModeRef.current;
        if (mode === "eraser") {
          const evt = me.getEvent();
          const pt = clientToGraph(graph, host, evt.clientX, evt.clientY);
          const radius = Math.max(2, eraserStyleRef.current.size / 2);
          setEraserCursor({ x: pt.x, y: pt.y, r: radius });
          setHoverUi(null);
          setPaletteDir(null);
          return;
        }
        setEraserCursor(null);
        if (mode !== "select" && mode !== "connector" && mode !== "arrow") {
          setHoverUi(null);
          setPaletteDir(null);
          clearConnectionPoints(graph);
          return;
        }

        const evt = me.getEvent();
        const hovered = me.getCell();
        const graphPt = clientToGraph(graph, host, evt.clientX, evt.clientY);

        if (mode === "connector" || mode === "arrow") {
          setHoverUi(null);
          setPaletteDir(null);
          if (hovered && isConnectableDiagramVertex(hovered)) {
            pinConnectionPoints(graph, hovered, {
              graphX: graphPt.x,
              graphY: graphPt.y,
              evt,
            });
          } else {
            const selected = graph
              .getSelectionCells()
              .find((c) => isConnectableDiagramVertex(c)) ?? null;
            if (selected) {
              pinConnectionPoints(graph, selected, {
                graphX: graphPt.x,
                graphY: graphPt.y,
                evt,
              });
            } else clearConnectionPoints(graph);
          }
          const conn = graph.getPlugin("ConnectionHandler") as { isConnecting?: () => boolean } | null;
          if (host) host.style.cursor = conn?.isConnecting?.() ? "crosshair" : "";
          return;
        }

        if (hovered?.isVertex()) {
          updateHoverFromCell(hovered);
          if (isConnectableDiagramVertex(hovered)) {
            pinConnectionPoints(graph, hovered, {
              graphX: graphPt.x,
              graphY: graphPt.y,
              evt,
            });
          }
        } else {
          const selected = graph
            .getSelectionCells()
            .find((c) => c.isVertex()) ?? null;
          if (selected) {
            updateHoverFromCell(selected);
            if (isConnectableDiagramVertex(selected)) {
              pinConnectionPoints(graph, selected, {
                graphX: graphPt.x,
                graphY: graphPt.y,
                evt,
              });
            }
          } else {
            setHoverUi(null);
            setPaletteDir(null);
            clearConnectionPoints(graph);
          }
        }
        const conn = graph.getPlugin("ConnectionHandler") as { isConnecting?: () => boolean } | null;
        if (host) host.style.cursor = conn?.isConnecting?.() ? "crosshair" : "";
      },
    };
    graph.addMouseListener(mouseListener as never);

    const onDblClick = (_sender: unknown, evt: { getProperty: (k: string) => unknown }) => {
      if (readOnlyRef.current) return;
      const cell = evt.getProperty("cell") as Cell | null;
      if (!cell?.isVertex()) return;
      const parsed = parseCellValue(cell.getValue());
      if (parsed.kind !== "table" || !parsed.table) return;
      const me = evt.getProperty("event") as MouseEvent | undefined;
      const geo = cell.getGeometry();
      if (!geo || !me) return;
      const pt = clientToGraph(graph, host, me.clientX, me.clientY);
      const hit = hitTestTableCell(parsed.table, pt.x - geo.x, pt.y - geo.y, {
        w: geo.width,
        h: geo.height,
        title: Boolean(parsed.label),
      });
      if (!hit) return;
      const existing =
        parsed.table.cells.find((c) => c.r === hit.r && c.c === hit.c)?.text ?? "";
      const cellId = cell.getId() || "";
      void new Promise<string | null>((resolve) => {
        tableEditResolverRef.current = resolve;
        setTableEditDraft(existing);
        setTableEdit({ cellId, row: hit.r, col: hit.c, value: existing });
      }).then((next) => {
        tableEditResolverRef.current = null;
        if (next == null) return;
        const table = patchTableCellText(parsed.table!, hit.r, hit.c, next);
        const payload = JSON.stringify({
          kind: "table",
          label: parsed.label,
          table,
          container: parsed.container,
        });
        graph.getDataModel().beginUpdate();
        try {
          graph.getDataModel().setValue(cell, payload);
        } finally {
          graph.getDataModel().endUpdate();
        }
        onDirtyRef.current?.();
      });
      InternalEvent.consume(me);
      return;
    };
    graph.addListener(InternalEvent.DOUBLE_CLICK, onDblClick as never);

    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (e.deltaY < 0) graph.zoomIn();
      else graph.zoomOut();
      onZoomChange?.(graph.getView().getScale());
    };
    host.addEventListener("wheel", onWheel, { passive: false });

    const onHostMouseLeave = () => {
      const sel =
        graph.getSelectionCells().find((c) => isConnectableDiagramVertex(c)) ?? null;
      if (sel) pinConnectionPoints(graph, sel);
      else clearConnectionPoints(graph);
    };
    host.addEventListener("mouseleave", onHostMouseLeave);

    applyDefaultEdgeStyle(graph, defaultEdgeStyleRef.current);

    // Connector drags insert an edge with an empty style, which would serialize
    // as "straight". Merge the active connector preset onto the new cell.
    const connectionHandler = graph.getPlugin("ConnectionHandler") as {
      insertEdge?: (
        parent: Cell,
        id: string,
        value: unknown,
        source: Cell | null,
        target: Cell | null,
        style: CellStyle
      ) => Cell;
    } | null;
    if (connectionHandler?.insertEdge) {
      const baseInsertEdge = connectionHandler.insertEdge.bind(connectionHandler);
      connectionHandler.insertEdge = (parent, id, value, source, target, style) =>
        baseInsertEdge(parent, id, value, source, target, {
          ...buildEdgeCellStyle(defaultEdgeStyleRef.current),
          ...(style ?? {}),
        });
    }

    // Safety net for any other insertion path that skips the handler above.
    graph.addListener(InternalEvent.CELLS_ADDED, ((
      _sender: unknown,
      evt: { getProperty: (k: string) => unknown }
    ) => {
      const cells = (evt.getProperty("cells") as Cell[] | undefined) ?? [];
      const missing = cells.filter((c) => c.isEdge() && !(c.getStyle() ?? {}).edgeStyle);
      if (!missing.length) return;
      const preset = buildEdgeCellStyle(defaultEdgeStyleRef.current);
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of missing) {
          graph.getDataModel().setStyle(cell, { ...preset, ...(cell.getStyle() ?? {}) });
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
    }) as never);

    graphRef.current = graph;
    undoRef.current = undo;
    graphReadyRef.current = true;
    syncPaperOverlay(graph, paperRef.current);
    if (pendingPageRef.current) {
      const pending = pendingPageRef.current;
      pendingPageRef.current = null;
      applyLoadPage(pending.page, pending.fit);
    }
    onGraphReadyRef.current?.();

    const rootEl = rootRef.current;
    const onRootScroll = () => emitSelectionRef.current();
    rootEl?.addEventListener("scroll", onRootScroll, { passive: true });

    return () => {
      graphReadyRef.current = false;
      pendingPageRef.current = null;
      rootEl?.removeEventListener("scroll", onRootScroll);
      host.removeEventListener("wheel", onWheel);
      host.removeEventListener("mouseleave", onHostMouseLeave);
      graph.removeMouseListener(mouseListener as never);
      graph.removeListener(onDblClick as never);
      if (flowTimerRef.current) {
        clearInterval(flowTimerRef.current);
        flowTimerRef.current = null;
      }
      graph.destroy();
      graphRef.current = null;
      undoRef.current = null;
    };
    // intentionally mount once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ro = new ResizeObserver(() => {
      const graph = graphRef.current;
      if (!graph) return;
      const cw = root.clientWidth;
      const ch = root.clientHeight;
      const prev = lastContainerSizeRef.current;
      if (prev.w <= 0 || prev.h <= 0) {
        if (cw > 0 && ch > 0) {
          centerPageInViewport(graph, settingsRef.current);
        }
      } else if (prev.w > 0 && prev.h > 0) {
        const scale = graph.getView().getScale() || 1;
        const tr = graph.getView().getTranslate();
        graph.getView().setTranslate(tr.x + (cw - prev.w) / 2 / scale, tr.y + (ch - prev.h) / 2 / scale);
      }
      lastContainerSizeRef.current = { w: cw, h: ch };
      graph.sizeDidChange();
      syncPaperOverlay(graph, paperRef.current);
      const tr2 = graph.getView().getTranslate();
      setRulerState({
        scale: graph.getView().getScale(),
        tx: tr2.x,
        ty: tr2.y,
        w: cw,
        h: ch,
      });
    });
    ro.observe(root);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const graph = graphRef.current;
    if (!graph || settings?.connectionPoints !== false) return;
    clearConnectionPoints(graph);
  }, [settings?.connectionPoints]);

  useEffect(() => {
    const graph = graphRef.current;
    if (!graph) return;
    graph.setGridEnabled(settings?.grid !== false);
    graph.setGridSize(settings?.gridSize ?? 10);
    const selectionHandler = graph.getPlugin("SelectionHandler") as SelectionHandler | null;
    if (selectionHandler) {
      selectionHandler.guidesEnabled = settings?.guides !== false;
    }
    // Re-apply active tool flags so settings/readOnly don't silently re-enable select/move.
    applyToolModeToGraph(graph, toolModeRef.current, {
      readOnly,
      host: hostRef.current,
      spacePan: spacePanRef.current,
    });
    if (paperRef.current) {
      const size = getPaperSize(settings);
      paperRef.current.style.width = `${size.w}px`;
      paperRef.current.style.height = `${size.h}px`;
      paperRef.current.style.background = settings?.background ?? "#ffffff";
      paperRef.current.style.display = settings?.pageView === false ? "none" : "block";
    }
    const layoutKey = `${settings?.paper ?? "a4-portrait"}|${settings?.pageView !== false}|${settings?.pageWidth ?? ""}|${settings?.pageHeight ?? ""}`;
    if (lastPaperLayoutRef.current !== layoutKey) {
      lastPaperLayoutRef.current = layoutKey;
      centerPageInViewport(graph, settings);
    }
    syncPaperOverlay(graph, paperRef.current);
    syncSvgEffects(graph, settings);
    if (settings?.connectionArrows === false) {
      setHoverUi(null);
      setPaletteDir(null);
    }
  }, [settings, readOnly]);

  const insertConnected = useCallback(
    (fromCellId: string, dir: Dir, shapeName: string) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const source = graph.getDataModel().getCell(fromCellId);
      if (!source?.isVertex()) return;
      const geo = source.getGeometry();
      if (!geo) return;
      const meta = DIR_EXIT[dir];
      const qs = QUICK_SHAPES.find((s) => s.shape === shapeName);
      const def = resolveShapeDef(shapeName);
      const w = qs?.w ?? def.w ?? geo.width;
      const h = qs?.h ?? def.h ?? geo.height;
      const grid = graph.getGridSize() || 10;
      const x = snapToGrid(geo.x + (geo.width - w) / 2 + meta.dx, grid);
      const y = snapToGrid(geo.y + (geo.height - h) / 2 + meta.dy, grid);
      const parent = graph.getDefaultParent();
      const style = buildVertexStyleFromDef(def, settingsRef.current, defaultVertexStyleRef.current);
      if (pageMetaRef.current.activeLayerId) {
        (style as Record<string, unknown>).diagramLayerId = pageMetaRef.current.activeLayerId;
      }
      graph.getDataModel().beginUpdate();
      try {
        const target = graph.insertVertex({
          parent,
          id: crypto.randomUUID(),
          value: def.defaultLabel ?? "",
          position: [x, y],
          size: [w, h],
          style,
        });
        graph.insertEdge({
          parent,
          id: crypto.randomUUID(),
          value: "",
          source,
          target,
          style: {
            ...buildEdgeCellStyle(defaultEdgeStyleRef.current),
            exitX: meta.exitX,
            exitY: meta.exitY,
            entryX: meta.entryX,
            entryY: meta.entryY,
          },
        });
        graph.setSelectionCell(target);
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
      setPaletteDir(null);
      updateHoverFromCell(graph.getSelectionCell());
    },
    [onDirty, updateHoverFromCell]
  );

  useImperativeHandle(ref, () => ({
    getGraph: () => graphRef.current,
    loadPage: (page, opts) => {
      applyLoadPage(page, opts?.fit ?? false);
    },
    serializePage: (meta) => {
      const graph = graphRef.current;
      if (!graph) return null;
      return fromMaxGraph(graph, {
        ...meta,
        layers: pageMetaRef.current.layers,
        activeLayerId: pageMetaRef.current.activeLayerId,
      });
    },
    addShape: (def, at) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const parent = graph.getDefaultParent();
      const w = def.w ?? 120;
      const h = def.h ?? 60;
      const x = at?.x ?? 80 + Math.random() * 40;
      const y = at?.y ?? 80 + Math.random() * 40;
      const style = buildVertexStyleFromDef(def, settingsRef.current, defaultVertexStyleRef.current);
      if (pageMetaRef.current.activeLayerId) {
        (style as Record<string, unknown>).diagramLayerId = pageMetaRef.current.activeLayerId;
      }
      const cell = graph.insertVertex({
        parent,
        id: crypto.randomUUID(),
        value: def.defaultLabel ?? (def.label === "Text" || def.shape === "text" ? "Text" : ""),
        position: [x, y],
        size: [w, h],
        style,
      });
      graph.setSelectionCell(cell);
      onDirtyRef.current?.();
    },
    insertShapeCentered: (def) => {
      const graph = graphRef.current;
      const root = rootRef.current;
      if (!graph || readOnlyRef.current) return;
      const parent = graph.getDefaultParent();
      const w = def.w ?? 120;
      const h = def.h ?? 60;
      const scale = graph.getView().getScale() || 1;
      const tr = graph.getView().getTranslate();
      const cw = root?.clientWidth ?? 800;
      const ch = root?.clientHeight ?? 600;
      const stagger = (insertStaggerRef.current++ % 6) * 20;
      const grid = graph.getGridSize() || 10;
      const cx = cw / 2 / scale - tr.x - w / 2 + stagger;
      const cy = ch / 2 / scale - tr.y - h / 2 + stagger;
      const x = snapToGrid(cx, grid);
      const y = snapToGrid(cy, grid);
      const style = buildVertexStyleFromDef(def, settingsRef.current, defaultVertexStyleRef.current);
      if (pageMetaRef.current.activeLayerId) {
        (style as Record<string, unknown>).diagramLayerId = pageMetaRef.current.activeLayerId;
      }
      graph.getDataModel().beginUpdate();
      try {
        const cell = graph.insertVertex({
          parent,
          id: crypto.randomUUID(),
          value: def.defaultLabel ?? (def.label === "Text" || def.shape === "text" ? "Text" : ""),
          position: [x, y],
          size: [w, h],
          style,
        });
        graph.setSelectionCell(cell);
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirtyRef.current?.();
    },
    addShapeAtClient: (def, clientX, clientY) => {
      const graph = graphRef.current;
      const host = hostRef.current;
      if (!graph || !host || readOnlyRef.current) return;
      const w = def.w ?? 120;
      const h = def.h ?? 60;
      const pt = clientToGraph(graph, host, clientX, clientY);
      const grid = graph.getGridSize();
      const x = snapToGrid(pt.x - w / 2, grid);
      const y = snapToGrid(pt.y - h / 2, grid);
      const style = buildVertexStyleFromDef(def, settingsRef.current, defaultVertexStyleRef.current);
      if (pageMetaRef.current.activeLayerId) {
        (style as Record<string, unknown>).diagramLayerId = pageMetaRef.current.activeLayerId;
      }
      const cell = graph.insertVertex({
        parent: graph.getDefaultParent(),
        id: crypto.randomUUID(),
        value: def.defaultLabel ?? (def.label === "Text" || def.shape === "text" ? "Text" : ""),
        position: [x, y],
        size: [w, h],
        style,
      });
      graph.setSelectionCell(cell);
      onDirtyRef.current?.();
    },
    addConnectedShape: (fromCellId, dir, shape) => {
      insertConnected(fromCellId, dir, shape);
    },
    deleteSelection: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      graph.removeCells(graph.getSelectionCells());
      onDirtyRef.current?.();
    },
    undo: () => undoRef.current?.undo(),
    redo: () => undoRef.current?.redo(),
    canUndo: () => Boolean(undoRef.current?.canUndo()),
    canRedo: () => Boolean(undoRef.current?.canRedo()),
    zoomIn: () => {
      graphRef.current?.zoomIn();
      onZoomChange?.(graphRef.current?.getView().getScale() ?? 1);
    },
    zoomOut: () => {
      graphRef.current?.zoomOut();
      onZoomChange?.(graphRef.current?.getView().getScale() ?? 1);
    },
    setZoom: (factor) => {
      graphRef.current?.getView().setScale(factor);
      onZoomChange?.(factor);
    },
    getZoom: () => graphRef.current?.getView().getScale() ?? 1,
    resetView: () => {
      const graph = graphRef.current;
      if (!graph) return;
      graph.getView().setScale(1);
      centerPageInViewport(graph, settingsRef.current);
      syncPaperOverlay(graph, paperRef.current);
      onZoomChange?.(1);
    },
    fitPageWidth: () => {
      const graph = graphRef.current;
      if (!graph) return;
      const paper = getPaperSize(settingsRef.current);
      const w = settingsRef.current?.orientation === "landscape" ? paper.h : paper.w;
      const cw = graph.container?.clientWidth ?? 800;
      const scale = Math.max(0.2, Math.min(2, (cw - 64) / w));
      graph.getView().setScale(scale);
      centerPageInViewport(graph, settingsRef.current);
      syncPaperOverlay(graph, paperRef.current);
      onZoomChange?.(scale);
    },
    bringToFront: () => {
      const graph = graphRef.current;
      if (!graph) return;
      graph.orderCells(false, graph.getSelectionCells());
      onDirty?.();
    },
    sendToBack: () => {
      const graph = graphRef.current;
      if (!graph) return;
      graph.orderCells(true, graph.getSelectionCells());
      onDirty?.();
    },
    bringForward: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells();
      if (!cells.length) return;
      const parent = graph.getDefaultParent();
      const children = graph.getChildCells(parent, true, true);
      graph.getDataModel().beginUpdate();
      try {
        for (const c of cells) {
          const idx = children.indexOf(c);
          if (idx >= 0 && idx < children.length - 1) {
            graph.getDataModel().add(parent, c, idx + 1);
          }
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    sendBackward: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells();
      if (!cells.length) return;
      const parent = graph.getDefaultParent();
      const children = graph.getChildCells(parent, true, true);
      graph.getDataModel().beginUpdate();
      try {
        for (const c of cells) {
          const idx = children.indexOf(c);
          if (idx > 0) {
            graph.getDataModel().add(parent, c, idx - 1);
          }
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    rotate90: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells().filter((c) => c.isVertex());
      if (!cells.length) return;
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of cells) {
          const st = cell.getStyle() ?? {};
          const cur = typeof st.rotation === "number" ? st.rotation : 0;
          const nextRot = (cur + 90) % 360;
          graph.getDataModel().setStyle(cell, { ...st, rotation: nextRot });
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      emitSelection();
      onDirty?.();
    },
    flipHorizontal: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells().filter((c) => c.isVertex());
      if (!cells.length) return;
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of cells) {
          const st = cell.getStyle() ?? {};
          graph.getDataModel().setStyle(cell, { ...st, flipH: !st.flipH });
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      emitSelection();
      onDirty?.();
    },
    flipVertical: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells().filter((c) => c.isVertex());
      if (!cells.length) return;
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of cells) {
          const st = cell.getStyle() ?? {};
          graph.getDataModel().setStyle(cell, { ...st, flipV: !st.flipV });
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      emitSelection();
      onDirty?.();
    },
    autosizeSelection: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells().filter((c) => c.isVertex());
      if (!cells.length) return;
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of cells) {
          graph.updateCellSize(cell, true);
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      emitSelection();
      onDirty?.();
    },
    selectAll: () => {
      const graph = graphRef.current;
      if (!graph) return;
      graph.selectAll(graph.getDefaultParent());
    },
    selectVertices: () => {
      const graph = graphRef.current;
      if (!graph) return;
      graph.setSelectionCells(graph.getChildVertices(graph.getDefaultParent()));
    },
    selectEdges: () => {
      const graph = graphRef.current;
      if (!graph) return;
      graph.setSelectionCells(graph.getChildEdges(graph.getDefaultParent()));
    },
    selectNone: () => graphRef.current?.clearSelection(),
    clearSelection: () => graphRef.current?.clearSelection(),
    applyStyle: (patch) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells();
      if (!cells.length) return;
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of cells) {
          const next = { ...(cell.getStyle() ?? {}), ...patch };
          graph.getDataModel().setStyle(cell, next);
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      requestAnimationFrame(() => syncSvgEffects(graph, settingsRef.current));
      emitSelection();
      onDirty?.();
    },
    copyStyle: () => {
      const graph = graphRef.current;
      const cell = graph?.getSelectionCells()[0];
      if (!cell) return;
      const st = { ...(cell.getStyle() ?? {}) };
      delete (st as Record<string, unknown>).shape;
      copiedStyleRef.current = st;
    },
    pasteStyle: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current || !copiedStyleRef.current) return;
      const cells = graph.getSelectionCells();
      if (!cells.length) return;
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of cells) {
          const cur = cell.getStyle() ?? {};
          graph.getDataModel().setStyle(cell, { ...cur, ...copiedStyleRef.current });
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      requestAnimationFrame(() => syncSvgEffects(graph, settingsRef.current));
      emitSelection();
      onDirty?.();
    },
    hasCopiedStyle: () => Boolean(copiedStyleRef.current),
    setAsDefaultStyle: () => {
      const graph = graphRef.current;
      const cell = graph?.getSelectionCells().find((c) => c.isVertex());
      if (!cell) return;
      const st = { ...(cell.getStyle() ?? {}) };
      defaultVertexStyleRef.current = {
        fillColor: st.fillColor,
        strokeColor: st.strokeColor,
        strokeWidth: st.strokeWidth,
        fontColor: st.fontColor,
        fontFamily: st.fontFamily,
        fontSize: st.fontSize,
        shadow: st.shadow,
      };
    },
    clearDefaultStyle: () => {
      defaultVertexStyleRef.current = null;
    },
    reverseEdge: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const edges = graph.getSelectionCells().filter((c) => c.isEdge());
      if (!edges.length) return;
      graph.getDataModel().beginUpdate();
      try {
        for (const edge of edges) {
          const src = edge.getTerminal(true);
          const trg = edge.getTerminal(false);
          if (!src || !trg) continue;
          graph.getDataModel().setTerminal(edge, trg, true);
          graph.getDataModel().setTerminal(edge, src, false);
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      emitSelection();
      onDirty?.();
    },
    setCellGeometry: (x, y, w, h, rotation) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cell = graph.getSelectionCells().find((c) => c.isVertex());
      if (!cell) return;
      const geo = cell.getGeometry()?.clone();
      if (!geo) return;
      geo.x = x;
      geo.y = y;
      geo.width = Math.max(8, w);
      geo.height = Math.max(8, h);
      graph.getDataModel().beginUpdate();
      try {
        graph.getDataModel().setGeometry(cell, geo);
        if (typeof rotation === "number" && Number.isFinite(rotation)) {
          graph.getDataModel().setStyle(cell, { ...(cell.getStyle() ?? {}), rotation });
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      emitSelection();
      onDirty?.();
    },
    getSelectionGeometry: () => {
      const graph = graphRef.current;
      const cell = graph?.getSelectionCells().find((c) => c.isVertex());
      if (!cell) return null;
      const geo = cell.getGeometry();
      if (!geo) return null;
      const st = cell.getStyle() ?? {};
      return {
        x: Math.round(geo.x),
        y: Math.round(geo.y),
        w: Math.round(geo.width),
        h: Math.round(geo.height),
        rotation: typeof st.rotation === "number" ? st.rotation : 0,
      };
    },
    updateSelectedMetadata: (patch) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells();
      if (!cells.length) return;
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of cells) {
          const parsed = parseCellValue(cell.getValue());
          const next = encodeCellValue({
            kind: parsed.kind,
            label: parsed.label,
            freehand: parsed.freehand,
            table: parsed.table,
            container: parsed.container,
            data: patch.data !== undefined ? patch.data : parsed.data,
            tooltip: patch.tooltip !== undefined ? patch.tooltip : parsed.tooltip,
            link: patch.link !== undefined ? patch.link : parsed.link,
            tags: patch.tags !== undefined ? patch.tags : parsed.tags,
          });
          graph.getDataModel().setValue(cell, next);
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      emitSelection();
      onDirty?.();
    },
    getSelectedMetadata: () => {
      const graph = graphRef.current;
      const cell = graph?.getSelectionCells()[0];
      if (!cell) return null;
      const parsed = parseCellValue(cell.getValue());
      return {
        label: parsed.label,
        data: parsed.data ?? {},
        tooltip: parsed.tooltip ?? "",
        link: parsed.link ?? "",
        tags: parsed.tags ?? [],
      };
    },
    selectByTag: (tag) => {
      const graph = graphRef.current;
      if (!graph) return;
      const cells = graph.getChildCells(graph.getDefaultParent(), true, true);
      const matches = cells.filter((c) => (parseCellValue(c.getValue()).tags ?? []).includes(tag));
      graph.setSelectionCells(matches);
    },
    setTagVisibility: (tag, visible) => {
      const graph = graphRef.current;
      if (!graph) return;
      const cells = graph.getChildCells(graph.getDefaultParent(), true, true);
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of cells) {
          if ((parseCellValue(cell.getValue()).tags ?? []).includes(tag)) {
            graph.getDataModel().setVisible(cell, visible);
          }
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    startInlineEdit: () => {
      const graph = graphRef.current;
      const cell = graph?.getSelectionCells()[0];
      if (!graph || !cell || readOnlyRef.current) return;
      graph.startEditingAtCell(cell);
    },
    align: (dir) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells().filter((c) => c.isVertex());
      if (cells.length < 2) return;
      const geos = cells.map((c) => c.getGeometry()!).filter(Boolean);
      graph.getDataModel().beginUpdate();
      try {
        if (dir === "left") {
          const min = Math.min(...geos.map((g) => g.x));
          cells.forEach((c, i) => {
            const g = geos[i].clone();
            g.x = min;
            graph.getDataModel().setGeometry(c, g);
          });
        } else if (dir === "right") {
          const max = Math.max(...geos.map((g) => g.x + g.width));
          cells.forEach((c, i) => {
            const g = geos[i].clone();
            g.x = max - g.width;
            graph.getDataModel().setGeometry(c, g);
          });
        } else if (dir === "center") {
          const cx =
            (Math.min(...geos.map((g) => g.x)) + Math.max(...geos.map((g) => g.x + g.width))) / 2;
          cells.forEach((c, i) => {
            const g = geos[i].clone();
            g.x = cx - g.width / 2;
            graph.getDataModel().setGeometry(c, g);
          });
        } else if (dir === "top") {
          const min = Math.min(...geos.map((g) => g.y));
          cells.forEach((c, i) => {
            const g = geos[i].clone();
            g.y = min;
            graph.getDataModel().setGeometry(c, g);
          });
        } else if (dir === "bottom") {
          const max = Math.max(...geos.map((g) => g.y + g.height));
          cells.forEach((c, i) => {
            const g = geos[i].clone();
            g.y = max - g.height;
            graph.getDataModel().setGeometry(c, g);
          });
        } else if (dir === "middle") {
          const cy =
            (Math.min(...geos.map((g) => g.y)) + Math.max(...geos.map((g) => g.y + g.height))) / 2;
          cells.forEach((c, i) => {
            const g = geos[i].clone();
            g.y = cy - g.height / 2;
            graph.getDataModel().setGeometry(c, g);
          });
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    distribute: (axis) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph
        .getSelectionCells()
        .filter((c) => c.isVertex())
        .sort((a, b) => {
          const ga = a.getGeometry()!;
          const gb = b.getGeometry()!;
          return axis === "h" ? ga.x - gb.x : ga.y - gb.y;
        });
      if (cells.length < 3) return;
      const first = cells[0].getGeometry()!;
      const last = cells[cells.length - 1].getGeometry()!;
      graph.getDataModel().beginUpdate();
      try {
        if (axis === "h") {
          const span = last.x - first.x;
          const step = span / (cells.length - 1);
          cells.forEach((c, i) => {
            if (i === 0 || i === cells.length - 1) return;
            const g = c.getGeometry()!.clone();
            g.x = first.x + step * i;
            graph.getDataModel().setGeometry(c, g);
          });
        } else {
          const span = last.y - first.y;
          const step = span / (cells.length - 1);
          cells.forEach((c, i) => {
            if (i === 0 || i === cells.length - 1) return;
            const g = c.getGeometry()!.clone();
            g.y = first.y + step * i;
            graph.getDataModel().setGeometry(c, g);
          });
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    autoLayout: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const layout = new HierarchicalLayout(graph);
      layout.orientation = "north";
      layout.intraCellSpacing = 40;
      layout.interRankCellSpacing = 60;
      graph.getDataModel().beginUpdate();
      try {
        layout.execute(graph.getDefaultParent());
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    copy: () => {
      const graph = graphRef.current;
      if (!graph) return;
      Clipboard.copy(graph, graph.getSelectionCells());
    },
    cut: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      Clipboard.cut(graph, graph.getSelectionCells());
      onDirty?.();
    },
    paste: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      Clipboard.paste(graph);
      onDirty?.();
    },
    duplicate: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells();
      if (!cells.length) return;
      Clipboard.copy(graph, cells);
      Clipboard.paste(graph);
      onDirty?.();
    },
    nudge: (dx, dy) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells().filter((c) => c.isVertex());
      if (!cells.length) return;
      graph.getDataModel().beginUpdate();
      try {
        for (const c of cells) {
          const g = c.getGeometry()?.clone();
          if (!g) continue;
          g.x += dx;
          g.y += dy;
          graph.getDataModel().setGeometry(c, g);
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    setReadOnly: (ro) => {
      readOnlyRef.current = ro;
      const graph = graphRef.current;
      if (!graph) return;
      graph.setConnectable(!ro);
      graph.setCellsEditable(!ro);
      graph.setCellsResizable(!ro);
      graph.setCellsMovable(!ro);
      applyToolModeToGraph(graph, toolModeRef.current, {
        readOnly: ro,
        host: hostRef.current,
        spacePan: spacePanRef.current,
      });
    },
    setSpacePanning: (on) => {
      spacePanRef.current = on;
      const graph = graphRef.current;
      if (!graph) return;
      applyToolModeToGraph(graph, toolModeRef.current, {
        readOnly: readOnlyRef.current,
        host: hostRef.current,
        spacePan: on,
      });
    },
    fitToContent: () => {
      const graph = graphRef.current;
      if (!graph) return;
      fitGraphToContent(graph, settingsRef.current, (z) => onZoomChangeRef.current?.(z));
      syncPaperOverlay(graph, paperRef.current);
    },
    runLayout: (kind) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const parent = graph.getDefaultParent();
      graph.getDataModel().beginUpdate();
      try {
        if (kind === "vertical-flow" || kind === "horizontal-flow") {
          const layout = new HierarchicalLayout(graph);
          layout.orientation = kind === "horizontal-flow" ? "west" : "north";
          layout.intraCellSpacing = 40;
          layout.interRankCellSpacing = 60;
          layout.execute(parent);
        } else if (kind === "vertical-tree" || kind === "horizontal-tree") {
          const layout = new CompactTreeLayout(graph, kind === "horizontal-tree");
          layout.execute(parent);
        } else if (kind === "radial") {
          const layout = new RadialTreeLayout(graph);
          layout.execute(parent);
        } else if (kind === "organic") {
          const layout = new FastOrganicLayout(graph);
          layout.execute(parent);
        } else if (kind === "circle") {
          const layout = new CircleLayout(graph);
          layout.execute(parent);
        } else if (kind === "orthogonal") {
          try {
            const parallel = new ParallelEdgeLayout(graph);
            parallel.execute(parent);
          } catch {
            /* optional */
          }
          const edges = graph.getChildEdges(parent);
          for (const edge of edges) {
            const style = { ...(edge.getStyle() ?? {}), edgeStyle: "orthogonalEdgeStyle", rounded: true };
            graph.getDataModel().setStyle(edge, style);
          }
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    magicCleanup: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const grid = graph.getGridSize() || 10;
      const parent = graph.getDefaultParent();
      const vertices = graph.getChildVertices(parent);
      graph.getDataModel().beginUpdate();
      try {
        // Snap to grid
        for (const cell of vertices) {
          const g = cell.getGeometry()?.clone();
          if (!g) continue;
          g.x = snapToGrid(g.x, grid);
          g.y = snapToGrid(g.y, grid);
          g.width = snapToGrid(g.width, grid) || g.width;
          g.height = snapToGrid(g.height, grid) || g.height;
          graph.getDataModel().setGeometry(cell, g);
        }
        // Normalize widths of similar shapes (same shape + similar height)
        const buckets = new Map<string, Cell[]>();
        for (const cell of vertices) {
          const style = cell.getStyle() ?? {};
          const g = cell.getGeometry();
          if (!g) continue;
          const key = `${style.shape ?? "rectangle"}:${Math.round(g.height / 10) * 10}`;
          const list = buckets.get(key) ?? [];
          list.push(cell);
          buckets.set(key, list);
        }
        for (const list of buckets.values()) {
          if (list.length < 2) continue;
          const widths = list.map((c) => c.getGeometry()!.width);
          const avg = widths.reduce((a, b) => a + b, 0) / widths.length;
          const target = snapToGrid(avg, grid) || avg;
          for (const cell of list) {
            const g = cell.getGeometry()!.clone();
            if (Math.abs(g.width - target) < 40) {
              g.width = target;
              graph.getDataModel().setGeometry(cell, g);
            }
          }
        }
        const layout = new HierarchicalLayout(graph);
        layout.orientation = "north";
        layout.intraCellSpacing = 40;
        layout.interRankCellSpacing = 60;
        layout.execute(parent);
        try {
          new ParallelEdgeLayout(graph).execute(parent);
        } catch {
          /* optional */
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    insertTable: (rows, cols, opts) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const r = Math.max(1, Math.min(20, rows));
      const c = Math.max(1, Math.min(20, cols));
      const cellW = 80;
      const cellH = 28;
      const titleH = opts?.title ? 32 : 0;
      const pad = 8;
      const w = c * cellW + pad * 2;
      const h = titleH + r * cellH + pad * 2;
      const x = 80 + Math.random() * 40;
      const y = 80 + Math.random() * 40;
      const cells = [];
      for (let ri = 0; ri < r; ri++) {
        for (let ci = 0; ci < c; ci++) {
          cells.push({ r: ri, c: ci, text: ri === 0 ? `Col ${ci + 1}` : "" });
        }
      }
      const title = opts?.title ? "Table" : "";
      const payload = JSON.stringify({
        kind: "table",
        label: title,
        table: { rows: r, cols: c, cells },
        container: opts?.container ? { title: "Table", childIds: [] } : undefined,
      });
      graph.getDataModel().beginUpdate();
      try {
        const parent = graph.getDefaultParent();
        const vertex = graph.insertVertex({
          parent,
          id: crypto.randomUUID(),
          value: payload,
          position: [x, y],
          size: [w, Math.max(h, 60)],
          style: {
            shape: opts?.container ? "swimlane" : "rectangle",
            rounded: false,
            fillColor: "#ffffff",
            strokeColor: "#6c8ebf",
            strokeWidth: 1.5,
            fontSize: 11,
            fontColor: "#334155",
            align: "left",
            verticalAlign: "top",
            whiteSpace: "wrap",
            overflow: "fill",
            spacing: 4,
            startSize: opts?.title || opts?.container ? 28 : undefined,
            diagramKind: "table",
          } as CellStyle,
        });
        graph.setSelectionCell(vertex);
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    insertContainer: (title = "Container") => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const payload = JSON.stringify({
        kind: "container",
        label: title,
        container: { title, collapsed: false, childIds: [] },
      });
      graph.getDataModel().beginUpdate();
      try {
        const cell = graph.insertVertex({
          parent: graph.getDefaultParent(),
          id: crypto.randomUUID(),
          value: payload,
          position: [100 + Math.random() * 40, 100 + Math.random() * 40],
          size: [280, 180],
          style: {
            shape: "swimlane",
            startSize: 28,
            fillColor: "#f8fafc",
            strokeColor: "#64748b",
            strokeWidth: 1.5,
            fontSize: 12,
            fontColor: "#0f172a",
            fontStyle: 1,
            whiteSpace: "wrap",
            diagramKind: "container",
          } as CellStyle,
        });
        graph.setSelectionCell(cell);
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    insertFreehand: (points, style) => {
      const graph = graphRef.current;
      if (!graph || readOnly || !points.length) return;
      const xs = points.map((p) => p[0]);
      const ys = points.map((p) => p[1]);
      const pad = style.size + 4;
      const minX = Math.min(...xs) - pad;
      const minY = Math.min(...ys) - pad;
      const maxX = Math.max(...xs) + pad;
      const maxY = Math.max(...ys) + pad;
      const relPts = points.map((p) => {
        if (p.length >= 3) return [p[0]! - minX, p[1]! - minY, p[2]!] as [number, number, number];
        return [p[0]! - minX, p[1]! - minY] as [number, number];
      });
      const payload = JSON.stringify({
        kind: "freehand",
        label: "",
        freehand: {
          points: relPts,
          size: style.size,
          color: style.color,
          opacity: style.opacity,
          brush: style.brush,
        },
      });
      graph.insertVertex({
        parent: graph.getDefaultParent(),
        id: crypto.randomUUID(),
        value: payload,
        position: [minX, minY],
        size: [Math.max(8, maxX - minX), Math.max(8, maxY - minY)],
        style: {
          shape: CUSTOM_SHAPE.freehand,
          fillColor: "none",
          strokeColor: style.color,
          strokeWidth: Math.max(1, style.size),
          opacity: Math.round(style.opacity * 100),
          fontSize: 1,
          fontColor: "none",
          diagramKind: "freehand",
        } as CellStyle,
      });
      onDirty?.();
    },
    setToolMode: (mode) => {
      toolModeRef.current = mode;
      setToolModeUi(mode);
      // Leaving shape-place must drop pending shape immediately (don't wait for sync).
      if (mode !== "shape-place") {
        pendingShapeRef.current = null;
      }
      if (mode !== "eraser") {
        setEraserCursor(null);
        erasingRef.current = false;
      }
      const graph = graphRef.current;
      if (!graph) return;
      applyToolModeToGraph(graph, mode, { readOnly: readOnlyRef.current, host: hostRef.current, spacePan: spacePanRef.current });
      if (mode !== "select") {
        setPaletteDir(null);
      }
      if (mode !== "select" && mode !== "connector" && mode !== "arrow") {
        setHoverUi(null);
        setPaletteDir(null);
      }
      if (mode === "connector" || mode === "arrow") {
        applyDefaultEdgeStyle(graph, defaultEdgeStyleRef.current);
      }
    },
    setPendingShape: (shape) => {
      pendingShapeRef.current = shape;
    },
    setEraserStyle: (style) => {
      eraserStyleRef.current = { size: Math.max(2, style.size) };
    },
    setDefaultEdgeStyle: (style) => {
      defaultEdgeStyleRef.current = style;
      const graph = graphRef.current;
      if (graph) applyDefaultEdgeStyle(graph, style);
    },
    setPenStyle: (style) => {
      penStyleRef.current = {
        size: style.size,
        color: style.color,
        opacity: style.opacity,
        brush: style.brush ?? penStyleRef.current.brush,
      };
    },
    focusNodes: (ids) => {
      const graph = graphRef.current;
      if (!graph || !ids.length) return;
      const cells = ids
        .map((id) => graph.getDataModel().getCell(id))
        .filter((c): c is Cell => Boolean(c));
      if (!cells.length) return;
      graph.setSelectionCells(cells);
      graph.scrollCellToVisible(cells[0]!);
    },
    setFocusMode: (on, seedIds) => {
      const graph = graphRef.current;
      if (!graph) return;
      focusModeRef.current = on;
      focusSeedRef.current = seedIds ?? [];
      const parent = graph.getDefaultParent();
      const vertices = graph.getChildVertices(parent);
      const edges = graph.getChildEdges(parent);
      if (!on) {
        graph.getDataModel().beginUpdate();
        try {
          for (const cell of [...vertices, ...edges]) {
            const style = { ...(cell.getStyle() ?? {}), opacity: 100 };
            graph.getDataModel().setStyle(cell, style);
          }
        } finally {
          graph.getDataModel().endUpdate();
        }
        return;
      }
      const seeds = new Set(seedIds ?? []);
      if (!seeds.size) {
        for (const c of graph.getSelectionCells()) {
          const id = c.getId();
          if (id) seeds.add(id);
        }
      }
      const highlight = new Set(seeds);
      for (const edge of edges) {
        const s = edge.getTerminal(true)?.getId();
        const t = edge.getTerminal(false)?.getId();
        if (s && seeds.has(s)) {
          highlight.add(s);
          if (t) highlight.add(t);
          highlight.add(edge.getId() || "");
        } else if (t && seeds.has(t)) {
          highlight.add(t);
          if (s) highlight.add(s);
          highlight.add(edge.getId() || "");
        }
      }
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of [...vertices, ...edges]) {
          const id = cell.getId() || "";
          const opacity = highlight.has(id) ? 100 : 20;
          graph.getDataModel().setStyle(cell, { ...(cell.getStyle() ?? {}), opacity });
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
    },
    playFlow: () => {
      const graph = graphRef.current;
      if (!graph) return;
      if (flowTimerRef.current) clearInterval(flowTimerRef.current);
      const edges = graph.getChildEdges(graph.getDefaultParent());
      flowEdgesRef.current = edges;
      flowOrigStylesRef.current = new Map(
        edges.map((e) => [e.getId() || "", { ...(e.getStyle() ?? {}) }])
      );
      if (!edges.length) return;
      const tick = () => {
        const g = graphRef.current;
        if (!g) return;
        const list = flowEdgesRef.current;
        if (!list.length) return;
        // reset previous
        for (const e of list) {
          const id = e.getId() || "";
          const orig = flowOrigStylesRef.current.get(id);
          if (orig) g.getDataModel().setStyle(e, { ...orig });
        }
        const idx = flowIndexRef.current % list.length;
        const edge = list[idx]!;
        const style = {
          ...(edge.getStyle() ?? {}),
          strokeColor: "#2563eb",
          strokeWidth: 3,
        };
        g.getDataModel().setStyle(edge, style);
        flowIndexRef.current = idx + 1;
        if (flowIndexRef.current >= list.length) flowIndexRef.current = 0;
      };
      tick();
      const ms = Math.max(150, 800 / flowSpeedRef.current);
      flowTimerRef.current = setInterval(tick, ms);
    },
    pauseFlow: () => {
      if (flowTimerRef.current) {
        clearInterval(flowTimerRef.current);
        flowTimerRef.current = null;
      }
    },
    restartFlow: () => {
      flowIndexRef.current = 0;
      const graph = graphRef.current;
      if (graph) {
        for (const e of flowEdgesRef.current) {
          const id = e.getId() || "";
          const orig = flowOrigStylesRef.current.get(id);
          if (orig) graph.getDataModel().setStyle(e, { ...orig });
        }
      }
      if (flowTimerRef.current) {
        clearInterval(flowTimerRef.current);
        flowTimerRef.current = null;
      }
      const g = graphRef.current;
      if (!g) return;
      const edges = g.getChildEdges(g.getDefaultParent());
      flowEdgesRef.current = edges;
      flowOrigStylesRef.current = new Map(
        edges.map((e) => [e.getId() || "", { ...(e.getStyle() ?? {}) }])
      );
      const tick = () => {
        const graph2 = graphRef.current;
        if (!graph2) return;
        const list = flowEdgesRef.current;
        for (const e of list) {
          const id = e.getId() || "";
          const orig = flowOrigStylesRef.current.get(id);
          if (orig) graph2.getDataModel().setStyle(e, { ...orig });
        }
        if (!list.length) return;
        const idx = flowIndexRef.current % list.length;
        const edge = list[idx]!;
        graph2.getDataModel().setStyle(edge, {
          ...(edge.getStyle() ?? {}),
          strokeColor: "#2563eb",
          strokeWidth: 3,
        });
        flowIndexRef.current = (idx + 1) % list.length;
      };
      tick();
      flowTimerRef.current = setInterval(tick, Math.max(150, 800 / flowSpeedRef.current));
    },
    stepFlow: () => {
      const graph = graphRef.current;
      if (!graph) return;
      if (flowTimerRef.current) {
        clearInterval(flowTimerRef.current);
        flowTimerRef.current = null;
      }
      let list = flowEdgesRef.current;
      if (!list.length) {
        list = graph.getChildEdges(graph.getDefaultParent());
        flowEdgesRef.current = list;
        flowOrigStylesRef.current = new Map(
          list.map((e) => [e.getId() || "", { ...(e.getStyle() ?? {}) }])
        );
      }
      if (!list.length) return;
      for (const e of list) {
        const id = e.getId() || "";
        const orig = flowOrigStylesRef.current.get(id);
        if (orig) graph.getDataModel().setStyle(e, { ...orig });
      }
      const idx = flowIndexRef.current % list.length;
      const edge = list[idx]!;
      graph.getDataModel().setStyle(edge, {
        ...(edge.getStyle() ?? {}),
        strokeColor: "#2563eb",
        strokeWidth: 3,
      });
      flowIndexRef.current = (idx + 1) % list.length;
    },
    stepFlowBack: () => {
      const graph = graphRef.current;
      if (!graph) return;
      if (flowTimerRef.current) {
        clearInterval(flowTimerRef.current);
        flowTimerRef.current = null;
      }
      let list = flowEdgesRef.current;
      if (!list.length) {
        list = graph.getChildEdges(graph.getDefaultParent());
        flowEdgesRef.current = list;
        flowOrigStylesRef.current = new Map(
          list.map((e) => [e.getId() || "", { ...(e.getStyle() ?? {}) }])
        );
      }
      if (!list.length) return;
      for (const e of list) {
        const id = e.getId() || "";
        const orig = flowOrigStylesRef.current.get(id);
        if (orig) graph.getDataModel().setStyle(e, { ...orig });
      }
      // flowIndex points to *next* after last highlight; step back twice worth of logic:
      // go to previous highlight index
      const nextIdx = flowIndexRef.current % list.length;
      const prevIdx = (nextIdx - 2 + list.length * 2) % list.length;
      const edge = list[prevIdx]!;
      graph.getDataModel().setStyle(edge, {
        ...(edge.getStyle() ?? {}),
        strokeColor: "#2563eb",
        strokeWidth: 3,
      });
      flowIndexRef.current = (prevIdx + 1) % list.length;
    },
    setFlowSpeed: (s) => {
      flowSpeedRef.current = Math.max(0.25, Math.min(3, s));
      if (flowTimerRef.current) {
        clearInterval(flowTimerRef.current);
        const tick = () => {
          const g = graphRef.current;
          if (!g) return;
          const list = flowEdgesRef.current;
          for (const e of list) {
            const id = e.getId() || "";
            const orig = flowOrigStylesRef.current.get(id);
            if (orig) g.getDataModel().setStyle(e, { ...orig });
          }
          if (!list.length) return;
          const idx = flowIndexRef.current % list.length;
          const edge = list[idx]!;
          g.getDataModel().setStyle(edge, {
            ...(edge.getStyle() ?? {}),
            strokeColor: "#2563eb",
            strokeWidth: 3,
          });
          flowIndexRef.current = (idx + 1) % list.length;
        };
        flowTimerRef.current = setInterval(tick, Math.max(150, 800 / flowSpeedRef.current));
      }
    },
    getSelectionBounds: () => {
      const graph = graphRef.current;
      const host = hostRef.current ?? graph?.container;
      if (!graph || !host) return null;
      const cells = graph.getSelectionCells().filter((c) => c.isVertex());
      if (!cells.length) return null;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const cell of cells) {
        const state = graph.getView().getState(cell);
        if (!state) continue;
        minX = Math.min(minX, state.x);
        minY = Math.min(minY, state.y);
        maxX = Math.max(maxX, state.x + state.width);
        maxY = Math.max(maxY, state.y + state.height);
      }
      if (!Number.isFinite(minX)) return null;
      // Viewport (fixed) coords so SelectionToolbar can portal above SVG handles.
      const rect = host.getBoundingClientRect();
      return {
        x: rect.left + minX,
        y: rect.top + minY,
        w: maxX - minX,
        h: maxY - minY,
      };
    },
    lockSelection: (locked) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells();
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of cells) {
          const style = {
            ...(cell.getStyle() ?? {}),
            diagramLocked: locked ? "1" : "0",
            movable: !locked,
            resizable: !locked,
            bendable: !locked,
            editable: !locked,
          } as CellStyle;
          graph.getDataModel().setStyle(cell, style);
          cell.setConnectable(!locked);
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
      emitSelection();
    },
    selectById: (id) => {
      const graph = graphRef.current;
      if (!graph) return;
      const cell = graph.getDataModel().getCell(id);
      if (cell) {
        graph.setSelectionCell(cell);
        emitSelection();
      }
    },
    setCellHidden: (id, hidden) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cell = graph.getDataModel().getCell(id);
      if (!cell) return;
      const style = {
        ...(cell.getStyle() ?? {}),
        diagramHidden: hidden ? "1" : "0",
        opacity: hidden ? 0 : ((cell.getStyle() as CellStyle)?.opacity ?? 100),
      } as CellStyle;
      graph.getDataModel().setStyle(cell, style);
      cell.setVisible(!hidden);
      onDirty?.();
      emitSelection();
    },
    setCellLockedById: (id, locked) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cell = graph.getDataModel().getCell(id);
      if (!cell) return;
      graph.setSelectionCell(cell);
      // reuse lockSelection path
      const style = {
        ...(cell.getStyle() ?? {}),
        diagramLocked: locked ? "1" : "0",
        movable: !locked,
        resizable: !locked,
        bendable: !locked,
        editable: !locked,
      } as CellStyle;
      graph.getDataModel().setStyle(cell, style);
      cell.setConnectable(!locked);
      onDirty?.();
      emitSelection();
    },
    groupSelection: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const cells = graph.getSelectionCells().filter((c) => c.isVertex());
      if (cells.length < 2) return;
      try {
        const group = graph.groupCells(null as unknown as Cell, 8, cells);
        if (group) {
          const style = {
            ...(group.getStyle() ?? {}),
            diagramKind: "container",
            fillColor: (group.getStyle()?.fillColor as string | undefined) ?? "#f8fafc",
            strokeColor: (group.getStyle()?.strokeColor as string | undefined) ?? "#94a3b8",
          } as CellStyle;
          graph.getDataModel().setStyle(group, style);
          const childIds = cells.map((c) => c.getId()).filter(Boolean) as string[];
          group.setValue(
            JSON.stringify({
              kind: "container",
              label: "Group",
              container: { title: "Group", collapsed: false, childIds },
            })
          );
          graph.setSelectionCell(group);
        }
        onDirtyRef.current?.();
      } catch {
        /* grouping may fail without group cell */
      }
    },
    ungroupSelection: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      try {
        const cells = graph.ungroupCells(graph.getSelectionCells());
        if (cells?.length) graph.setSelectionCells(cells);
        onDirtyRef.current?.();
      } catch {
        /* ignore */
      }
    },
    removeFromGroup: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      try {
        const cells = graph.getSelectionCells();
        if (!cells.length) return;
        graph.removeCellsFromParent(cells);
        onDirtyRef.current?.();
      } catch {
        /* ignore */
      }
    },
    autoRouteEdges: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const edges = graph.getSelectionCells().filter((c) => c.isEdge());
      const targets = edges.length
        ? edges
        : graph.getChildEdges(graph.getDefaultParent());
      graph.getDataModel().beginUpdate();
      try {
        for (const edge of targets) {
          const geo = edge.getGeometry()?.clone();
          if (geo) {
            geo.points = [];
            graph.getDataModel().setGeometry(edge, geo);
          }
          const style = {
            ...(edge.getStyle() ?? {}),
            edgeStyle: "orthogonalEdgeStyle",
            rounded: true,
          };
          graph.getDataModel().setStyle(edge, style);
        }
        try {
          new ParallelEdgeLayout(graph).execute(graph.getDefaultParent());
        } catch {
          /* optional */
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    clearWaypoints: () => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const edges = graph.getSelectionCells().filter((c) => c.isEdge());
      if (!edges.length) return;
      graph.getDataModel().beginUpdate();
      try {
        for (const edge of edges) {
          const geo = edge.getGeometry()?.clone();
          if (!geo) continue;
          geo.points = [];
          graph.getDataModel().setGeometry(edge, geo);
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      onDirty?.();
    },
    setEdgeFloating: (floating) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current) return;
      const edges = graph.getSelectionCells().filter((c) => c.isEdge());
      if (!edges.length) return;
      graph.getDataModel().beginUpdate();
      try {
        for (const edge of edges) {
          const style = { ...(edge.getStyle() ?? {}) } as CellStyle & Record<string, unknown>;
          style.diagramFloating = floating ? "1" : "0";
          if (floating) {
            style.exitPerimeter = true;
            style.entryPerimeter = true;
          } else {
            // Pin to mid-sides if no fixed points yet
            if (typeof style.exitX !== "number") {
              style.exitX = 1;
              style.exitY = 0.5;
            }
            if (typeof style.entryX !== "number") {
              style.entryX = 0;
              style.entryY = 0.5;
            }
            delete style.exitPerimeter;
            delete style.entryPerimeter;
          }
          graph.getDataModel().setStyle(edge, style);
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      emitSelection();
      onDirty?.();
    },
    findByLabel: (query) => {
      const graph = graphRef.current;
      if (!graph || !query.trim()) return [];
      const q = query.trim().toLowerCase();
      const parent = graph.getDefaultParent();
      const cells = graph.getChildCells(parent, true, true);
      const ids: string[] = [];
      for (const cell of cells) {
        const label = cellValueToDisplay(cell.getValue()).toLowerCase();
        if (label.includes(q)) {
          const id = cell.getId();
          if (id) ids.push(id);
        }
      }
      return ids;
    },
    replaceLabels: (find, replace, all = true) => {
      const graph = graphRef.current;
      if (!graph || readOnlyRef.current || !find) return 0;
      const q = find.toLowerCase();
      const parent = graph.getDefaultParent();
      const cells = graph.getChildCells(parent, true, true);
      let count = 0;
      graph.getDataModel().beginUpdate();
      try {
        for (const cell of cells) {
          const display = cellValueToDisplay(cell.getValue());
          if (!display.toLowerCase().includes(q)) continue;
          const next = all
            ? display.replace(new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), replace)
            : display.replace(new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), replace);
          graph.getDataModel().setValue(cell, encodeEditedCellValue(cell.getValue(), next));
          count += 1;
          if (!all) break;
        }
      } finally {
        graph.getDataModel().endUpdate();
      }
      if (count) onDirty?.();
      return count;
    },
  }));

  const size = getPaperSize(settings);
  const isDarkAppearance =
    settings?.appearance === "dark" ||
    (settings?.appearance === "automatic" &&
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches);

  const handleContextAction = (action: ContextAction, target: ContextTarget) => {
    const graph = graphRef.current;
    if (!graph) return;
    const exec = (fn: () => void) => {
      fn();
      onDirty?.();
    };
    switch (action) {
      case "cut":
        Clipboard.cut(graph, graph.getSelectionCells());
        onDirty?.();
        return;
      case "copy":
        Clipboard.copy(graph, graph.getSelectionCells());
        return;
      case "paste":
        Clipboard.paste(graph);
        onDirty?.();
        return;
      case "duplicate": {
        const cells = graph.getSelectionCells();
        if (cells.length) {
          Clipboard.copy(graph, cells);
          Clipboard.paste(graph);
          onDirty?.();
        }
        return;
      }
      case "delete":
        graph.removeCells(graph.getSelectionCells());
        onDirty?.();
        return;
      case "select-all":
        graph.selectAll(graph.getDefaultParent());
        return;
      case "select-vertices":
        graph.setSelectionCells(graph.getChildVertices(graph.getDefaultParent()));
        return;
      case "select-edges":
        graph.setSelectionCells(graph.getChildEdges(graph.getDefaultParent()));
        return;
      case "select-none":
        graph.clearSelection();
        return;
      case "edit-text": {
        const cell = graph.getSelectionCells()[0];
        if (cell) graph.startEditingAtCell(cell);
        return;
      }
      case "copy-style": {
        const cell = graph.getSelectionCells()[0];
        if (cell) {
          const st = { ...(cell.getStyle() ?? {}) };
          delete (st as Record<string, unknown>).shape;
          copiedStyleRef.current = st;
        }
        return;
      }
      case "paste-style": {
        if (!copiedStyleRef.current) return;
        exec(() => {
          graph.getDataModel().beginUpdate();
          try {
            for (const c of graph.getSelectionCells()) {
              graph.getDataModel().setStyle(c, { ...(c.getStyle() ?? {}), ...copiedStyleRef.current });
            }
          } finally {
            graph.getDataModel().endUpdate();
          }
          emitSelection();
        });
        return;
      }
      case "to-front":
        exec(() => graph.orderCells(false, graph.getSelectionCells()));
        return;
      case "to-back":
        exec(() => graph.orderCells(true, graph.getSelectionCells()));
        return;
      case "bring-forward": {
        const cells = graph.getSelectionCells();
        const parent = graph.getDefaultParent();
        const children = graph.getChildCells(parent, true, true);
        exec(() => {
          graph.getDataModel().beginUpdate();
          try {
            for (const c of cells) {
              const idx = children.indexOf(c);
              if (idx >= 0 && idx < children.length - 1) graph.getDataModel().add(parent, c, idx + 1);
            }
          } finally {
            graph.getDataModel().endUpdate();
          }
        });
        return;
      }
      case "send-backward": {
        const cells = graph.getSelectionCells();
        const parent = graph.getDefaultParent();
        const children = graph.getChildCells(parent, true, true);
        exec(() => {
          graph.getDataModel().beginUpdate();
          try {
            for (const c of cells) {
              const idx = children.indexOf(c);
              if (idx > 0) graph.getDataModel().add(parent, c, idx - 1);
            }
          } finally {
            graph.getDataModel().endUpdate();
          }
        });
        return;
      }
      case "rotate-90":
        exec(() => {
          graph.getDataModel().beginUpdate();
          try {
            for (const c of graph.getSelectionCells().filter((x) => x.isVertex())) {
              const st = c.getStyle() ?? {};
              const cur = typeof st.rotation === "number" ? st.rotation : 0;
              graph.getDataModel().setStyle(c, { ...st, rotation: (cur + 90) % 360 });
            }
          } finally {
            graph.getDataModel().endUpdate();
          }
          emitSelection();
        });
        return;
      case "flip-h":
        exec(() => {
          graph.getDataModel().beginUpdate();
          try {
            for (const c of graph.getSelectionCells().filter((x) => x.isVertex())) {
              const st = c.getStyle() ?? {};
              graph.getDataModel().setStyle(c, { ...st, flipH: !st.flipH });
            }
          } finally {
            graph.getDataModel().endUpdate();
          }
          emitSelection();
        });
        return;
      case "flip-v":
        exec(() => {
          graph.getDataModel().beginUpdate();
          try {
            for (const c of graph.getSelectionCells().filter((x) => x.isVertex())) {
              const st = c.getStyle() ?? {};
              graph.getDataModel().setStyle(c, { ...st, flipV: !st.flipV });
            }
          } finally {
            graph.getDataModel().endUpdate();
          }
          emitSelection();
        });
        return;
      case "autosize":
        exec(() => {
          graph.getDataModel().beginUpdate();
          try {
            for (const c of graph.getSelectionCells().filter((x) => x.isVertex())) {
              graph.updateCellSize(c, true);
            }
          } finally {
            graph.getDataModel().endUpdate();
          }
          emitSelection();
        });
        return;
      case "group":
        try {
          const verts = graph.getSelectionCells().filter((c) => c.isVertex());
          if (verts.length >= 2) {
            const grp = graph.groupCells(null as unknown as Cell, 8, verts);
            if (grp) graph.setSelectionCell(grp);
            onDirty?.();
          }
        } catch {
          /* ignore */
        }
        return;
      case "ungroup":
        try {
          const cells = graph.ungroupCells(graph.getSelectionCells());
          if (cells?.length) graph.setSelectionCells(cells);
          onDirty?.();
        } catch {
          /* ignore */
        }
        return;
      case "remove-from-group":
        try {
          graph.removeCellsFromParent(graph.getSelectionCells());
          onDirty?.();
        } catch {
          /* ignore */
        }
        return;
      case "lock-toggle": {
        const cells = graph.getSelectionCells();
        const curLocked =
          cells[0] &&
          String((cells[0].getStyle() as Record<string, unknown> | undefined)?.diagramLocked) === "1";
        const nextLocked = !curLocked;
        exec(() => {
          graph.getDataModel().beginUpdate();
          try {
            for (const c of cells) {
              graph.getDataModel().setStyle(c, {
                ...(c.getStyle() ?? {}),
                diagramLocked: nextLocked ? "1" : "0",
                movable: !nextLocked,
                resizable: !nextLocked,
                bendable: !nextLocked,
                editable: !nextLocked,
              } as CellStyle);
              c.setConnectable(!nextLocked);
            }
          } finally {
            graph.getDataModel().endUpdate();
          }
          emitSelection();
        });
        return;
      }
      case "clear-waypoints":
        exec(() => {
          graph.getDataModel().beginUpdate();
          try {
            for (const e of graph.getSelectionCells().filter((x) => x.isEdge())) {
              const g = e.getGeometry()?.clone();
              if (g) {
                g.points = [];
                graph.getDataModel().setGeometry(e, g);
              }
            }
          } finally {
            graph.getDataModel().endUpdate();
          }
        });
        return;
      case "reverse-edge":
        exec(() => {
          graph.getDataModel().beginUpdate();
          try {
            for (const e of graph.getSelectionCells().filter((x) => x.isEdge())) {
              const s = e.getTerminal(true);
              const t = e.getTerminal(false);
              if (s && t) {
                graph.getDataModel().setTerminal(e, t, true);
                graph.getDataModel().setTerminal(e, s, false);
              }
            }
          } finally {
            graph.getDataModel().endUpdate();
          }
        });
        return;
      case "edge-orthogonal":
      case "edge-straight":
      case "edge-curved":
      case "edge-elbow":
      case "edge-er": {
        const esMap: Record<string, Partial<CellStyle>> = {
          "edge-orthogonal": { edgeStyle: "orthogonalEdgeStyle", curved: false },
          "edge-straight": { edgeStyle: "none", curved: false },
          "edge-curved": { edgeStyle: "orthogonalEdgeStyle", curved: true },
          "edge-elbow": { edgeStyle: "elbowEdgeStyle", curved: false },
          "edge-er": { edgeStyle: "entityRelationEdgeStyle", curved: false },
        };
        const patch = esMap[action]!;
        exec(() => {
          graph.getDataModel().beginUpdate();
          try {
            for (const e of graph.getSelectionCells().filter((x) => x.isEdge())) {
              graph.getDataModel().setStyle(e, { ...(e.getStyle() ?? {}), ...patch });
            }
          } finally {
            graph.getDataModel().endUpdate();
          }
          emitSelection();
        });
        return;
      }
      case "insert-rect":
      case "insert-ellipse":
      case "insert-diamond":
      case "insert-text":
      case "insert-sticky":
      case "insert-container": {
        const shapeMap: Record<string, ShapeDef> = {
          "insert-rect": resolveShapeDef("rectangle"),
          "insert-ellipse": resolveShapeDef("ellipse"),
          "insert-diamond": resolveShapeDef("diamond"),
          "insert-text": resolveShapeDef("text"),
          "insert-sticky": resolveShapeDef("stickyNote"),
          "insert-container": resolveShapeDef("swimlane"),
        };
        const def = shapeMap[action]!;
        const gx = target.kind === "canvas" ? target.graphX : 120;
        const gy = target.kind === "canvas" ? target.graphY : 120;
        const w = def.w ?? 120;
        const h = def.h ?? 60;
        const style = buildVertexStyleFromDef(def, settingsRef.current, defaultVertexStyleRef.current);
        const cell = graph.insertVertex({
          parent: graph.getDefaultParent(),
          id: crypto.randomUUID(),
          value: def.defaultLabel ?? (def.shape === "text" ? "Text" : ""),
          position: [snapToGrid(gx - w / 2, graph.getGridSize()), snapToGrid(gy - h / 2, graph.getGridSize())],
          size: [w, h],
          style,
        });
        graph.setSelectionCell(cell);
        onDirty?.();
        return;
      }
      default:
        onCanvasActionRef.current?.(action);
    }
  };

  return (
    <div
      ref={rootRef}
      className={cn(
        "diagram-canvas-root relative h-full w-full overflow-auto",
        isDarkAppearance ? "bg-[#1e2430]" : "bg-[#e5e7eb]",
        className
      )}
      onMouseMove={(e) => {
        if (!settings?.ruler || !rootRef.current) return;
        const r = rootRef.current.getBoundingClientRect();
        setRulerCursor({ x: e.clientX - r.left, y: e.clientY - r.top });
      }}
      onMouseLeave={() => setRulerCursor(null)}
      onContextMenu={(e) => {
        if (readOnlyRef.current) return;
        const graph = graphRef.current;
        const host = hostRef.current;
        if (!graph || !host) return;
        e.preventDefault();
        const pt = clientToGraph(graph, host, e.clientX, e.clientY);
        const cell = graph.getCellAt(pt.x, pt.y);
        if (cell) {
          if (!graph.isCellSelected(cell)) {
            graph.setSelectionCell(cell);
          }
          const locked =
            String((cell.getStyle() as Record<string, unknown> | undefined)?.diagramLocked) === "1";
          if (cell.isEdge()) {
            setContextTarget({
              kind: "edge",
              clientX: e.clientX,
              clientY: e.clientY,
              cellId: cell.getId() || "",
              locked,
            });
          } else {
            setContextTarget({
              kind: "vertex",
              clientX: e.clientX,
              clientY: e.clientY,
              cellId: cell.getId() || "",
              locked,
            });
          }
        } else {
          setContextTarget({
            kind: "canvas",
            clientX: e.clientX,
            clientY: e.clientY,
            graphX: pt.x,
            graphY: pt.y,
          });
        }
      }}
    >
      {/* Hidden SVG filter for draw.io Sketch (hand-drawn) effect */}
      <svg className="pointer-events-none absolute h-0 w-0 overflow-hidden" aria-hidden>
        <defs>
          <filter id="diagram-sketch-filter" x="-8%" y="-8%" width="116%" height="116%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" result="noise" seed="7" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <CanvasRulers
        visible={Boolean(settings?.ruler)}
        scale={rulerState.scale}
        translateX={rulerState.tx}
        translateY={rulerState.ty}
        units={settings?.units ?? "pt"}
        cursor={rulerCursor}
        width={rulerState.w}
        height={rulerState.h}
      />

      {arrowDrag ? (() => {
        const graph = graphRef.current;
        const scale = graph?.getView().getScale() ?? 1;
        const tr = graph?.getView().getTranslate() ?? { x: 0, y: 0 };
        const x1 = (arrowDrag.startGx + tr.x) * scale;
        const y1 = (arrowDrag.startGy + tr.y) * scale;
        const x2 = ((arrowDrag.snapPort?.gx ?? arrowDrag.endGx) + tr.x) * scale;
        const y2 = ((arrowDrag.snapPort?.gy ?? arrowDrag.endGy) + tr.y) * scale;
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        const pathD =
          arrowDrag.dir === "n" || arrowDrag.dir === "s"
            ? `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`
            : `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
        const pxLen = Math.round(
          Math.hypot(
            (arrowDrag.snapPort?.gx ?? arrowDrag.endGx) - arrowDrag.startGx,
            (arrowDrag.snapPort?.gy ?? arrowDrag.endGy) - arrowDrag.startGy
          )
        );
        return (
          <div className="pointer-events-none absolute inset-0 z-40">
            {arrowDrag.snapBody ? (
              <div
                className="absolute rounded border-2 border-[#3b82f6] bg-[#3b82f6]/10"
                style={{
                  left: (arrowDrag.snapBody.x + tr.x) * scale - 3,
                  top: (arrowDrag.snapBody.y + tr.y) * scale - 3,
                  width: arrowDrag.snapBody.w * scale + 6,
                  height: arrowDrag.snapBody.h * scale + 6,
                }}
              />
            ) : null}
            {arrowDrag.snapPort ? (
              <div
                className="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#16a34a] bg-[#22c55e]/35"
                style={{ left: x2, top: y2 }}
              />
            ) : null}
            <svg className="h-full w-full overflow-visible">
              <defs>
                <marker id="arrow-drag-head" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#1e293b" />
                </marker>
              </defs>
              <path
                d={pathD}
                fill="none"
                stroke="#1e293b"
                strokeWidth="1.75"
                strokeDasharray="4 2"
                markerEnd="url(#arrow-drag-head)"
              />
            </svg>
            <div
              className="absolute rounded bg-[#1e293b] px-1.5 py-0.5 text-[10px] font-medium text-white shadow"
              style={{ left: x2 + 12, top: y2 + 12 }}
            >
              {pxLen}
            </div>
          </div>
        );
      })() : null}

      <div
        ref={paperRef}
        className="pointer-events-none absolute left-0 top-0 z-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_rgba(0,0,0,0.08)]"
        style={{
          width: size.w,
          height: size.h,
          background: settings?.background ?? "#ffffff",
          backgroundImage:
            settings?.grid === false
              ? "none"
              : `linear-gradient(${settings?.gridColor ?? "#e2e8f0"} 1px, transparent 1px), linear-gradient(90deg, ${settings?.gridColor ?? "#e2e8f0"} 1px, transparent 1px)`,
          backgroundSize: `${settings?.gridSize ?? 10}px ${settings?.gridSize ?? 10}px`,
          display: settings?.pageView === false ? "none" : "block",
        }}
        aria-hidden
      />
      <div ref={hostRef} className="absolute inset-0 z-[1] min-h-full min-w-full" />

      {strokePreview ? (
        <svg
          className="pointer-events-none absolute z-30 overflow-visible"
          style={{
            left: strokePreview.left,
            top: strokePreview.top,
            width: strokePreview.width,
            height: strokePreview.height,
          }}
          viewBox={`0 0 ${strokePreview.vbW} ${strokePreview.vbH}`}
          aria-hidden
        >
          <path
            d={strokePreview.d}
            fill="none"
            stroke={strokePreview.color}
            strokeOpacity={strokePreview.opacity}
            strokeWidth={strokePreview.size}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}

      {eraserCursor && toolModeUi === "eraser" ? (
        <div
          className="pointer-events-none absolute z-30 rounded-full border border-[#64748b] bg-white/30"
          style={(() => {
            const graph = graphRef.current;
            const scale = graph?.getView().getScale() ?? 1;
            const tr = graph?.getView().getTranslate() ?? { x: 0, y: 0 };
            const d = eraserCursor.r * 2 * scale;
            return {
              left: (eraserCursor.x + tr.x) * scale - d / 2,
              top: (eraserCursor.y + tr.y) * scale - d / 2,
              width: d,
              height: d,
            };
          })()}
          aria-hidden
        />
      ) : null}

      {hoverUi &&
        !readOnly &&
        toolModeUi === "select" &&
        settings?.connectionArrows !== false && (
        <div
          className="pointer-events-none absolute z-20"
          style={{
            left: hoverUi.left,
            top: hoverUi.top,
            width: hoverUi.width,
            height: hoverUi.height,
          }}
        >
          {(["n", "e", "s", "w"] as Dir[]).map((dir) => {
            const isClassic = settings?.uiMode === "classic";
            const pos =
              dir === "n"
                ? { left: "50%", top: 0, transform: "translate(-50%, -175%)" }
                : dir === "s"
                  ? { left: "50%", top: "100%", transform: "translate(-50%, 75%)" }
                  : dir === "e"
                    ? { left: "100%", top: "50%", transform: "translate(75%, -50%)" }
                    : { left: 0, top: "50%", transform: "translate(-175%, -50%)" };
            return (
              <button
                key={dir}
                type="button"
                title="Click: quick insert · Hover: 4 shapes · Drag: draw connector"
                className={
                  isClassic
                    ? "pointer-events-auto absolute flex size-5 items-center justify-center rounded-sm bg-[#93c5fd]/80 text-[10px] text-[#1e3a8a] shadow-sm hover:bg-[#3b82f6] hover:text-white"
                    : "pointer-events-auto absolute flex size-6 items-center justify-center rounded-full border border-[#cbd5e1] bg-white text-[#475569] shadow-sm transition-colors hover:border-[#1e293b] hover:bg-[#1e293b] hover:text-white"
                }
                style={pos}
                onMouseEnter={() => {
                  if (quickInsertDir || arrowDrag) return;
                  if (arrowHoverTimerRef.current) clearTimeout(arrowHoverTimerRef.current);
                  arrowHoverTimerRef.current = setTimeout(() => {
                    setPaletteDir(dir);
                  }, 420);
                }}
                onMouseLeave={() => {
                  if (arrowHoverTimerRef.current) {
                    clearTimeout(arrowHoverTimerRef.current);
                    arrowHoverTimerRef.current = null;
                  }
                }}
                onPointerDown={(downEv) => {
                  if (downEv.button !== 0) return;
                  downEv.stopPropagation();
                  if (arrowHoverTimerRef.current) {
                    clearTimeout(arrowHoverTimerRef.current);
                    arrowHoverTimerRef.current = null;
                  }
                  const graph = graphRef.current;
                  const host = hostRef.current;
                  if (!graph || !host) return;
                  const srcCell = graph.getDataModel().getCell(hoverUi.cellId);
                  const srcGeo = srcCell?.getGeometry();
                  if (!srcCell || !srcGeo) return;
                  const exitMeta = DIR_EXIT[dir];
                  const startGx = srcGeo.x + srcGeo.width * exitMeta.exitX;
                  const startGy = srcGeo.y + srcGeo.height * exitMeta.exitY;
                  const startCx = downEv.clientX;
                  const startCy = downEv.clientY;
                  const targetCellId = hoverUi.cellId;
                  let dragged = false;
                  let latestDrag: typeof arrowDrag = null;

                  const onMove = (mv: PointerEvent) => {
                    if (!dragged && Math.hypot(mv.clientX - startCx, mv.clientY - startCy) < 5) {
                      return;
                    }
                    dragged = true;
                    setPaletteDir(null);
                    setQuickInsertDir(null);
                    const gPt = clientToGraph(graph, host, mv.clientX, mv.clientY);
                    const scale = graph.getView().getScale() || 1;
                    const candidates = graph
                      .getChildCells(graph.getDefaultParent(), true, false)
                      .filter((c) => c !== srcCell && isConnectableDiagramVertex(c));

                    let snapPort: NonNullable<typeof arrowDrag>["snapPort"] = null;
                    let snapBody: NonNullable<typeof arrowDrag>["snapBody"] = null;
                    const portSnapR = 14 / scale;

                    for (const cand of candidates) {
                      const cGeo = cand.getGeometry();
                      if (!cGeo) continue;
                      const ports = getFixedPortTable(cand);
                      for (const [rx, ry] of ports) {
                        const px = cGeo.x + cGeo.width * rx;
                        const py = cGeo.y + cGeo.height * ry;
                        if (Math.hypot(gPt.x - px, gPt.y - py) <= portSnapR) {
                          snapPort = {
                            cellId: cand.getId() || "",
                            rx,
                            ry,
                            gx: px,
                            gy: py,
                          };
                          pinConnectionPoints(graph, cand, { graphX: px, graphY: py });
                          break;
                        }
                      }
                      if (snapPort) break;
                      if (
                        gPt.x >= cGeo.x &&
                        gPt.x <= cGeo.x + cGeo.width &&
                        gPt.y >= cGeo.y &&
                        gPt.y <= cGeo.y + cGeo.height
                      ) {
                        snapBody = {
                          cellId: cand.getId() || "",
                          x: cGeo.x,
                          y: cGeo.y,
                          w: cGeo.width,
                          h: cGeo.height,
                        };
                        pinConnectionPoints(graph, cand, { graphX: gPt.x, graphY: gPt.y });
                        break;
                      }
                    }
                    if (!snapPort && !snapBody) {
                      clearConnectionPoints(graph);
                    }

                    latestDrag = {
                      cellId: targetCellId,
                      dir,
                      startGx,
                      startGy,
                      endGx: gPt.x,
                      endGy: gPt.y,
                      snapPort,
                      snapBody,
                    };
                    setArrowDrag(latestDrag);
                  };

                  const onUp = () => {
                    window.removeEventListener("pointermove", onMove);
                    window.removeEventListener("pointerup", onUp);
                    setArrowDrag(null);
                    clearConnectionPoints(graph);
                    if (!dragged) {
                      setPaletteDir(null);
                      setQuickSearch("");
                      setQuickInsertDir((cur) => (cur === dir ? null : dir));
                      return;
                    }
                    if (!latestDrag) return;
                    const parent = graph.getDefaultParent();
                    const style: CellStyle & Record<string, unknown> = {
                      ...buildEdgeCellStyle(defaultEdgeStyleRef.current),
                    };
                    let targetCell: Cell | null = null;
                    if (latestDrag.snapPort) {
                      targetCell = graph.getDataModel().getCell(latestDrag.snapPort.cellId);
                      style.entryX = latestDrag.snapPort.rx;
                      style.entryY = latestDrag.snapPort.ry;
                      style.entryPerimeter = false;
                      style.diagramFloating = "0";
                    } else if (latestDrag.snapBody) {
                      targetCell = graph.getDataModel().getCell(latestDrag.snapBody.cellId);
                      style.diagramFloating = "1";
                    }
                    graph.getDataModel().beginUpdate();
                    try {
                      const edge = graph.insertEdge({
                        parent,
                        id: crypto.randomUUID(),
                        value: "",
                        source: srcCell,
                        target: targetCell,
                        style,
                      });
                      if (!targetCell) {
                        const geo = edge.getGeometry()?.clone() ?? new Geometry(0, 0, 0, 0);
                        geo.relative = true;
                        geo.setTerminalPoint(new Point(latestDrag.endGx, latestDrag.endGy), false);
                        graph.getDataModel().setGeometry(edge, geo);
                      }
                      graph.setSelectionCell(edge);
                    } finally {
                      graph.getDataModel().endUpdate();
                    }
                    onDirtyRef.current?.();
                  };

                  window.addEventListener("pointermove", onMove);
                  window.addEventListener("pointerup", onUp);
                }}
              >
                {isClassic ? (
                  dir === "n" ? "▲" : dir === "s" ? "▼" : dir === "e" ? "▶" : "◀"
                ) : dir === "n" ? (
                  <ChevronUp className="size-3.5" />
                ) : dir === "s" ? (
                  <ChevronDown className="size-3.5" />
                ) : dir === "e" ? (
                  <ChevronRight className="size-3.5" />
                ) : (
                  <ChevronLeft className="size-3.5" />
                )}
              </button>
            );
          })}

          {paletteDir && !quickInsertDir && toolModeUi === "select" && (
            <div
              className="pointer-events-auto absolute z-30 flex items-start gap-1"
              style={
                paletteDir === "e" || paletteDir === "n"
                  ? { left: "100%", top: "50%", transform: "translate(28px, -50%)" }
                  : paletteDir === "w"
                    ? { right: "100%", top: "50%", transform: "translate(-28px, -50%)" }
                    : { left: "50%", top: "100%", transform: "translate(-50%, 28px)" }
              }
              onMouseLeave={() => {
                setPaletteDir(null);
                setPaletteHover(null);
              }}
            >
              <div
                className={cn(
                  "flex gap-0.5 rounded-md border border-[#cbd5e1] bg-white p-1 shadow-md",
                  settings?.uiMode === "classic" ? "flex-col bg-[#f1f5f9]" : "flex-row"
                )}
              >
                {QUICK_SHAPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    title={s.label}
                    className={cn(
                      "flex size-7 items-center justify-center rounded p-0.5 hover:bg-[#eff6ff]",
                      paletteHover === s.id && "bg-[#eff6ff] ring-1 ring-[#3b82f6]"
                    )}
                    onMouseEnter={() => setPaletteHover(s.id)}
                    onClick={(e) => {
                      e.stopPropagation();
                      insertConnected(hoverUi.cellId, paletteDir, s.shape);
                    }}
                  >
                    <svg viewBox="0 0 36 36" className="size-5">
                      <ShapeThumb preview={s.preview} fill="#ffffff" stroke="#334155" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          {quickInsertDir && toolModeUi === "select" && (
            <div
              className="pointer-events-auto absolute z-30 w-[168px] rounded-lg border border-[#cbd5e1] bg-white p-2 shadow-xl"
              style={
                quickInsertDir === "e"
                  ? { left: "100%", top: "50%", transform: "translate(28px, -50%)" }
                  : quickInsertDir === "w"
                    ? { right: "100%", top: "50%", transform: "translate(-28px, -50%)" }
                    : quickInsertDir === "n"
                      ? { left: "50%", bottom: "100%", transform: "translate(-50%, -28px)" }
                      : { left: "50%", top: "100%", transform: "translate(-50%, 28px)" }
              }
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="mb-1.5 flex items-center gap-1 rounded border border-[#cbd5e1] bg-[#f8fafc] px-1.5 py-1">
                <Search className="size-3 shrink-0 text-[#64748b]" />
                <input
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Search Shapes"
                  autoFocus
                  className="w-full bg-transparent text-[11px] text-[#0f172a] outline-none placeholder:text-[#94a3b8]"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setQuickInsertDir(null);
                  }}
                />
              </div>
              <div className="grid grid-cols-4 gap-1">
                {allShapes()
                  .filter(
                    (s) =>
                      !quickSearch.trim() ||
                      s.label.toLowerCase().includes(quickSearch.toLowerCase()) ||
                      s.shape.toLowerCase().includes(quickSearch.toLowerCase())
                  )
                  .slice(0, 16)
                  .map((s) => (
                    <button
                      key={`${s.category}-${s.id}`}
                      type="button"
                      title={s.label}
                      className="flex size-8 items-center justify-center rounded border border-transparent hover:border-[#93c5fd] hover:bg-[#eff6ff]"
                      onClick={(e) => {
                        e.stopPropagation();
                        insertConnected(hoverUi.cellId, quickInsertDir, s.shape);
                        setQuickInsertDir(null);
                      }}
                    >
                      <svg viewBox="0 0 36 36" className="size-6">
                        <ShapeThumb preview={s.preview} fill="#ffffff" stroke="#334155" />
                      </svg>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      <CanvasContextMenu
        target={contextTarget}
        hasCopiedStyle={Boolean(copiedStyleRef.current)}
        onAction={handleContextAction}
        onClose={() => setContextTarget(null)}
      />

      <style>{`
        .diagram-canvas-root .mxGraph { background: transparent !important; }
        .diagram-canvas-root svg { background: transparent; }
        @keyframes diagramFlowDash {
          to { stroke-dashoffset: -24; }
        }
        .diagram-canvas-root .diagram-flow-edge path {
          stroke-dasharray: 8 4 !important;
          animation: diagramFlowDash 0.8s linear infinite;
        }
      `}</style>

      <Dialog
        open={tableEdit != null}
        onOpenChange={(open) => {
          if (!open) {
            tableEditResolverRef.current?.(null);
            tableEditResolverRef.current = null;
            setTableEdit(null);
          }
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              Edit cell ({tableEdit ? tableEdit.row + 1 : 0}, {tableEdit ? tableEdit.col + 1 : 0})
            </DialogTitle>
          </DialogHeader>
          <Input
            value={tableEditDraft}
            onChange={(e) => setTableEditDraft(e.target.value)}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                tableEditResolverRef.current?.(tableEditDraft);
                tableEditResolverRef.current = null;
                setTableEdit(null);
              }
            }}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                tableEditResolverRef.current?.(null);
                tableEditResolverRef.current = null;
                setTableEdit(null);
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                tableEditResolverRef.current?.(tableEditDraft);
                tableEditResolverRef.current = null;
                setTableEdit(null);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
});
