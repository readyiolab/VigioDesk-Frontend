import {
  ConnectionConstraint,
  EllipseShape,
  ImageBox,
  InternalMouseEvent,
  Point,
  Rectangle,
  type Cell,
  type CellState,
  type Graph,
  type Shape,
} from "@maxgraph/core";
import { parseCellValue } from "./model";

/** Crisp cyan `x` crosshair port icon matching app.diagrams.net. */
const CONNECTION_CROSS_SVG = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 9 9">' +
    '<path d="M1.5 1.5 L7.5 7.5 M7.5 1.5 L1.5 7.5" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M1.75 1.75 L7.25 7.25 M7.25 1.75 L1.75 7.25" stroke="#00a8ff" stroke-width="1.5" stroke-linecap="round"/>' +
    "</svg>"
);
const CONNECTION_CROSS_URI = `data:image/svg+xml,${CONNECTION_CROSS_SVG}`;

type ConnectionHandlerPlugin = {
  constraintHandler?: ConstraintHandlerLike;
  outlineConnect?: boolean;
  livePreview?: boolean;
  marker?: { validColor?: string; invalidColor?: string };
  insertEdge?: (
    parent: Cell,
    id: string,
    value: unknown,
    source: Cell | null,
    target: Cell | null,
    style: Record<string, unknown>
  ) => Cell;
  isConnecting?: () => boolean;
};

type ConstraintHandlerLike = {
  pointImage: InstanceType<typeof ImageBox>;
  highlightColor: string;
  enabled: boolean;
  currentFocus: { cell: Cell } | null;
  createHighlightShape?: () => Shape;
  setFocus: (me: InternalMouseEvent, state: CellState | null, source: boolean) => void;
  update: (
    me: InternalMouseEvent,
    source: boolean,
    existingEdge: boolean,
    point: Point | null
  ) => void;
  redraw: () => void;
  reset: () => void;
};

export type ConnectionSetupOptions = {
  connectionPointsEnabled: () => boolean;
  /** When true, only discrete perimeter samples (no floating cursor port). */
  snapToPoint?: () => boolean;
};

export type PinConnectionOptions = {
  graphX?: number;
  graphY?: number;
  evt?: MouseEvent;
};

/** 16 fixed ports on rectangle/rounded/container shapes (draw.io exact): 4 corners + 3 per side. */
const RECT_PORTS: ReadonlyArray<readonly [number, number, string]> = [
  [0.25, 0, "n1"],
  [0.5, 0, "n2"],
  [0.75, 0, "n3"],
  [1, 0, "ne"],
  [1, 0.25, "e1"],
  [1, 0.5, "e2"],
  [1, 0.75, "e3"],
  [1, 1, "se"],
  [0.75, 1, "s3"],
  [0.5, 1, "s2"],
  [0.25, 1, "s1"],
  [0, 1, "sw"],
  [0, 0.75, "w3"],
  [0, 0.5, "w2"],
  [0, 0.25, "w1"],
  [0, 0, "nw"],
];

/** 8 fixed ports on diamond/rhombus (draw.io exact): 4 vertices + 4 edge midpoints. */
const DIAMOND_PORTS: ReadonlyArray<readonly [number, number, string]> = [
  [0.5, 0, "n"],
  [0.75, 0.25, "ne"],
  [1, 0.5, "e"],
  [0.75, 0.75, "se"],
  [0.5, 1, "s"],
  [0.25, 0.75, "sw"],
  [0, 0.5, "w"],
  [0.25, 0.25, "nw"],
];

/** 8 fixed ports around an ellipse perimeter (N, NE, E, SE, S, SW, W, NW). */
const D = Number((0.5 * Math.SQRT1_2).toFixed(4));
const ELLIPSE_PORTS: ReadonlyArray<readonly [number, number, string]> = [
  [0.5, 0, "n"],
  [0.5 + D, 0.5 - D, "ne"],
  [1, 0.5, "e"],
  [0.5 + D, 0.5 + D, "se"],
  [0.5, 1, "s"],
  [0.5 - D, 0.5 + D, "sw"],
  [0, 0.5, "w"],
  [0.5 - D, 0.5 - D, "nw"],
];

/** 6 fixed ports on upright triangle: 3 corners + 3 side midpoints. */
const TRIANGLE_PORTS: ReadonlyArray<readonly [number, number, string]> = [
  [0.5, 0, "n"],
  [0.75, 0.5, "ne"],
  [1, 1, "se"],
  [0.5, 1, "s"],
  [0, 1, "sw"],
  [0.25, 0.5, "nw"],
];

/** Hover context used to place optional cursor-aligned port on non-standard shapes. */
let hoverContext: { cellId: string; graphX: number; graphY: number } | null = null;
let pinnedCellId: string | null = null;
let pinnedMouse = { x: NaN, y: NaN };

/** Module-level flag read by buildShapeConstraints. */
let snapToPointActive = false;

export function getFixedPortTable(cell: Cell): ReadonlyArray<readonly [number, number, string]> {
  const style = (cell.getStyle() ?? {}) as Record<string, unknown>;
  const shape = String(style.shape ?? "").toLowerCase();
  if (shape.includes("rhombus") || shape.includes("diamond")) return DIAMOND_PORTS;
  if (shape.includes("ellipse") || shape.includes("circle") || shape === "cloud") return ELLIPSE_PORTS;
  if (shape.includes("triangle")) return TRIANGLE_PORTS;
  return RECT_PORTS;
}

function buildShapeConstraints(
  _graph: Graph,
  terminal: CellState,
  _source: boolean
): ConnectionConstraint[] {
  return getFixedPortTable(terminal.cell).map(
    ([x, y, name]) => new ConnectionConstraint(new Point(x, y), true, name)
  );
}

function patchConstraintHandler(ch: ConstraintHandlerLike | null | undefined) {
  if (!ch) return;
  ch.pointImage = new ImageBox(CONNECTION_CROSS_URI, 9, 9);
  ch.highlightColor = "#22c55e";
  // Render a bright translucent green circular halo over hovered/snapped `x` ports (draw.io exact).
  ch.createHighlightShape = () => {
    const hl = new EllipseShape(new Rectangle(), "#22c55e", "#16a34a", 1.5);
    hl.opacity = 38;
    return hl;
  };
}

export function isConnectableDiagramVertex(cell: Cell | null): cell is Cell {
  if (!cell?.isVertex() || !cell.isConnectable()) return false;
  const kind = parseCellValue(cell.getValue()).kind;
  return kind !== "freehand";
}

export function getConnectionHandler(graph: Graph): ConnectionHandlerPlugin | null {
  return graph.getPlugin("ConnectionHandler") as ConnectionHandlerPlugin | null;
}

export function getConstraintHandler(graph: Graph): ConstraintHandlerLike | null {
  return getConnectionHandler(graph)?.constraintHandler ?? null;
}

/** Show native connection-point dots on a vertex (hover or selection). */
export function pinConnectionPoints(
  graph: Graph,
  cell: Cell | null,
  opts?: PinConnectionOptions | MouseEvent
) {
  const conn = getConnectionHandler(graph);
  if (conn?.isConnecting?.()) return;

  const normalized: PinConnectionOptions =
    opts instanceof MouseEvent ? { evt: opts } : (opts ?? {});

  const ch = getConstraintHandler(graph);
  if (!ch) return;
  if (!cell || !isConnectableDiagramVertex(cell)) {
    pinnedCellId = null;
    hoverContext = null;
    ch.reset();
    return;
  }

  const cellId = cell.getId() || "";
  const state = graph.getView().getState(cell);
  if (!state) {
    pinnedCellId = null;
    hoverContext = null;
    ch.reset();
    return;
  }

  const gx = normalized.graphX ?? hoverContext?.graphX ?? state.getCenterX();
  const gy = normalized.graphY ?? hoverContext?.graphY ?? state.getCenterY();
  const mouseMoved =
    gx !== pinnedMouse.x || gy !== pinnedMouse.y || pinnedCellId !== cellId;

  hoverContext = { cellId, graphX: gx, graphY: gy };
  pinnedCellId = cellId;
  pinnedMouse = { x: gx, y: gy };

  if (!mouseMoved && ch.currentFocus?.cell === cell) {
    ch.redraw();
    return;
  }

  const me = new InternalMouseEvent(normalized.evt ?? new MouseEvent("mousemove"), state);
  me.graphX = gx;
  me.graphY = gy;
  ch.setFocus(me, state, true);
  ch.redraw();
}

/** Clear connection-point dots unless a connection drag is active. */
export function clearConnectionPoints(graph: Graph) {
  const conn = getConnectionHandler(graph);
  if (conn?.isConnecting?.()) return;
  pinnedCellId = null;
  hoverContext = null;
  pinnedMouse = { x: NaN, y: NaN };
  getConstraintHandler(graph)?.reset();
}

export function configureGraphConnections(graph: Graph, opts: ConnectionSetupOptions) {
  const baseOutline = graph.getOutlineConstraint.bind(graph);

  graph.getOutlineConstraint = (point, terminalState, me) => {
    const constraint = baseOutline(point, terminalState, me);
    if (constraint?.point) constraint.perimeter = true;
    return constraint;
  };

  graph.getAllConnectionConstraints = (terminal: CellState | null, source: boolean) => {
    if (!opts.connectionPointsEnabled()) return null;
    if (!terminal?.cell || !isConnectableDiagramVertex(terminal.cell)) return null;
    snapToPointActive = Boolean(opts.snapToPoint?.());
    void snapToPointActive;
    return buildShapeConstraints(graph, terminal, source);
  };

  const connectionHandler = getConnectionHandler(graph);
  if (connectionHandler) {
    connectionHandler.outlineConnect = true;
    connectionHandler.livePreview = true;
    if (connectionHandler.marker) {
      connectionHandler.marker.validColor = "#3b82f6";
    }
    patchConstraintHandler(connectionHandler.constraintHandler);
  }

  // Style EdgeHandler terminal handles (fixed = green, floating = blue ring, free = solid blue)
  const baseCreateEdgeHandler = graph.createEdgeHandler.bind(graph);
  graph.createEdgeHandler = (state, edgeStyle) => {
    const handler = baseCreateEdgeHandler(state, edgeStyle);
    handler.outlineConnect = true;
    if (handler.marker) {
      handler.marker.validColor = "#3b82f6";
    }
    patchConstraintHandler(handler.constraintHandler as unknown as ConstraintHandlerLike);

    const baseRedrawHandles = handler.redrawHandles.bind(handler);
    handler.redrawHandles = () => {
      baseRedrawHandles();
      const bends = handler.bends;
      if (bends?.length) {
        const edge = handler.state.cell;
        const style = (edge.getStyle() ?? {}) as Record<string, unknown>;
        const styleTerminalBend = (bendIdx: number, isSource: boolean) => {
          const b = bends[bendIdx];
          if (!b) return;
          const terminal = edge.getTerminal(isSource);
          if (!terminal) {
            // Free / dangling terminal -> solid blue dot
            b.fill = "#2563eb";
            b.stroke = "#ffffff";
            b.strokeWidth = 1.5;
          } else {
            const hasFixed = isSource
              ? style.exitX !== undefined && style.exitY !== undefined
              : style.entryX !== undefined && style.entryY !== undefined;
            if (hasFixed) {
              // Fixed perimeter port -> green circle
              b.fill = "#22c55e";
              b.stroke = "#ffffff";
              b.strokeWidth = 1.5;
            } else {
              // Floating perimeter terminal -> blue ring
              b.fill = "#ffffff";
              b.stroke = "#2563eb";
              b.strokeWidth = 2;
            }
          }
          b.redraw();
        };
        styleTerminalBend(0, true);
        if (bends.length > 1) {
          styleTerminalBend(bends.length - 1, false);
        }
      }
      if (handler.virtualBends?.length) {
        for (const vb of handler.virtualBends) {
          if (!vb) continue;
          vb.fill = "#60a5fa";
          vb.stroke = "#2563eb";
          vb.strokeWidth = 1;
          vb.opacity = 45;
          vb.redraw();
        }
      }
    };
    return handler;
  };
}
