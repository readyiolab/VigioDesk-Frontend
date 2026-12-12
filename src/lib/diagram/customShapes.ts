import {
  Shape,
  ShapeRegistry,
  type AbstractCanvas2D,
  type Cell,
} from "@maxgraph/core";

/** Custom shape names registered for the diagram editor. */
export const CUSTOM_SHAPE = {
  freehand: "diagramFreehand",
  parallelogram: "parallelogram",
  document: "document",
  multiDocument: "diagramMultiDocument",
  note: "note",
  plus: "plus",
  step: "diagramStep",
  tape: "diagramTape",
  card: "diagramCard",
  callout: "diagramCallout",
  cube: "diagramCube",
  component: "diagramComponent",
  internalStorage: "diagramInternalStorage",
  dataStorage: "diagramDataStorage",
  offPageConnector: "diagramOffPage",
  manualInput: "diagramManualInput",
  manualOperation: "diagramManualOp",
  predefinedProcess: "diagramPredefinedProcess",
  sequentialData: "diagramSequentialData",
  directData: "diagramDirectData",
  orGate: "diagramOrGate",
  summingJunction: "diagramSummingJunction",
  collate: "diagramCollate",
  display: "diagramDisplay",
  delay: "diagramDelay",
  trapezoid: "diagramTrapezoid",
  pentagon: "diagramPentagon",
  octagon: "diagramOctagon",
  star: "diagramStar",
  doubleArrow: "diagramDoubleArrow",
  stickyNote: "diagramStickyNote",
  umlClass: "diagramUmlClass",
  umlPackage: "diagramUmlPackage",
  umlInitialState: "diagramUmlInitial",
  umlFinalState: "diagramUmlFinal",
  umlLifeline: "diagramUmlLifeline",
  c4Person: "diagramC4Person",
  erWeakEntity: "diagramErWeakEntity",
  erIdentifyingRel: "diagramErIdentifyingRel",
  serverRack: "diagramServerRack",
  router: "diagramRouter",
  firewall: "diagramFirewall",
  loadBalancer: "diagramLoadBalancer",
  browserWindow: "diagramBrowserWindow",
  mobileFrame: "diagramMobileFrame",
  bpmnGateway: "diagramBpmnGateway",
  bpmnEndEvent: "diagramBpmnEndEvent",
  k8sPod: "diagramK8sPod",
} as const;

function parseFreehandPoints(cell: Cell | null | undefined): {
  points: Array<[number, number, number?]>;
  size: number;
} | null {
  if (!cell) return null;
  const raw = cell.getValue();
  let parsed: { freehand?: { points?: Array<[number, number] | [number, number, number]>; size?: number } } | null =
    null;
  if (typeof raw === "string" && raw.startsWith("{")) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  } else if (raw && typeof raw === "object") {
    parsed = raw as typeof parsed;
  }
  const pts = parsed?.freehand?.points;
  if (!pts?.length) return null;
  return {
    points: pts.map((p) => [p[0], p[1], p[2] ?? 0.5] as [number, number, number?]),
    size: parsed?.freehand?.size ?? 2,
  };
}

/**
 * Freehand ink as a stroked polyline (not a filled outline).
 * Filled outlines self-intersect on loops and often leave a thin horizontal chord
 * through the cell midpoint — the gray line users were seeing.
 */
class FreehandShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, _w: number, _h: number) {
    const data = parseFreehandPoints(this.state?.cell);
    if (!data?.points.length) return;

    const ink = this.stroke && this.stroke !== "none" ? this.stroke : "#111827";
    const size = Math.max(1, data.size);
    c.translate(x, y);
    c.setFillColor("none");
    c.setStrokeColor(ink);
    c.setStrokeWidth(size);
    // Round caps/joins so short segments read as a continuous stroke
    c.setLineCap("round");
    c.setLineJoin("round");

    if (data.points.length === 1) {
      const p0 = data.points[0]!;
      c.ellipse(p0[0]! - size / 2, p0[1]! - size / 2, size, size);
      c.setFillColor(ink);
      c.setStrokeColor("none");
      c.fill();
      return;
    }

    c.begin();
    c.moveTo(data.points[0]![0]!, data.points[0]![1]!);
    for (let i = 1; i < data.points.length; i++) {
      c.lineTo(data.points[i]![0]!, data.points[i]![1]!);
    }
    c.stroke();
  }
}

class ParallelogramShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const skew = Math.min(w * 0.22, 28);
    c.translate(x, y);
    c.begin();
    c.moveTo(skew, 0);
    c.lineTo(w, 0);
    c.lineTo(w - skew, h);
    c.lineTo(0, h);
    c.close();
    c.fillAndStroke();
  }
}

class DocumentShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const fold = Math.min(w * 0.22, 18);
    c.translate(x, y);
    c.begin();
    c.moveTo(0, 0);
    c.lineTo(w - fold, 0);
    c.lineTo(w, fold);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.close();
    c.fillAndStroke();
    // Fold crease
    c.begin();
    c.moveTo(w - fold, 0);
    c.lineTo(w - fold, fold);
    c.lineTo(w, fold);
    c.stroke();
  }
}

class NoteShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const fold = Math.min(w * 0.2, 16);
    c.translate(x, y);
    c.begin();
    c.moveTo(0, 0);
    c.lineTo(w, 0);
    c.lineTo(w, h - fold);
    c.lineTo(w - fold, h);
    c.lineTo(0, h);
    c.close();
    c.fillAndStroke();
    c.begin();
    c.moveTo(w, h - fold);
    c.lineTo(w - fold, h - fold);
    c.lineTo(w - fold, h);
    c.stroke();
  }
}

class PlusShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const t = Math.min(w, h) * 0.28;
    const cx = w / 2;
    const cy = h / 2;
    c.translate(x, y);
    c.begin();
    c.moveTo(cx - t / 2, 0);
    c.lineTo(cx + t / 2, 0);
    c.lineTo(cx + t / 2, cy - t / 2);
    c.lineTo(w, cy - t / 2);
    c.lineTo(w, cy + t / 2);
    c.lineTo(cx + t / 2, cy + t / 2);
    c.lineTo(cx + t / 2, h);
    c.lineTo(cx - t / 2, h);
    c.lineTo(cx - t / 2, cy + t / 2);
    c.lineTo(0, cy + t / 2);
    c.lineTo(0, cy - t / 2);
    c.lineTo(cx - t / 2, cy - t / 2);
    c.close();
    c.fillAndStroke();
  }
}

class StepShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const s = Math.min(w * 0.22, 24);
    c.translate(x, y);
    c.begin();
    c.moveTo(0, 0);
    c.lineTo(w - s, 0);
    c.lineTo(w, h / 2);
    c.lineTo(w - s, h);
    c.lineTo(0, h);
    c.lineTo(s, h / 2);
    c.close();
    c.fillAndStroke();
  }
}

class TapeShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const wave = Math.min(h * 0.18, 10);
    c.translate(x, y);
    c.begin();
    c.moveTo(0, wave);
    c.quadTo(w / 4, 0, w / 2, wave);
    c.quadTo((3 * w) / 4, wave * 2, w, wave);
    c.lineTo(w, h - wave);
    c.quadTo((3 * w) / 4, h, w / 2, h - wave);
    c.quadTo(w / 4, h - wave * 2, 0, h - wave);
    c.close();
    c.fillAndStroke();
  }
}

class CardShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const cut = Math.min(w * 0.18, 16);
    c.translate(x, y);
    c.begin();
    c.moveTo(cut, 0);
    c.lineTo(w, 0);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.lineTo(0, cut);
    c.close();
    c.fillAndStroke();
  }
}

class CalloutShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const tip = Math.min(h * 0.28, 18);
    c.translate(x, y);
    c.begin();
    c.moveTo(0, 0);
    c.lineTo(w, 0);
    c.lineTo(w, h - tip);
    c.lineTo(w * 0.35, h - tip);
    c.lineTo(w * 0.22, h);
    c.lineTo(w * 0.28, h - tip);
    c.lineTo(0, h - tip);
    c.close();
    c.fillAndStroke();
  }
}

class CubeShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const d = Math.min(w, h) * 0.22;
    c.translate(x, y);
    c.begin();
    c.moveTo(0, d);
    c.lineTo(w - d, d);
    c.lineTo(w - d, h);
    c.lineTo(0, h);
    c.close();
    c.fillAndStroke();
    c.begin();
    c.moveTo(0, d);
    c.lineTo(d, 0);
    c.lineTo(w, 0);
    c.lineTo(w - d, d);
    c.close();
    c.fillAndStroke();
    c.begin();
    c.moveTo(w - d, d);
    c.lineTo(w, 0);
    c.lineTo(w, h - d);
    c.lineTo(w - d, h);
    c.close();
    c.fillAndStroke();
  }
}

class ComponentShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const tab = Math.min(w * 0.18, 14);
    c.translate(x, y);
    c.begin();
    c.moveTo(tab, 0);
    c.lineTo(w, 0);
    c.lineTo(w, h);
    c.lineTo(tab, h);
    c.close();
    c.fillAndStroke();
    c.rect(0, h * 0.18, tab * 1.4, h * 0.18);
    c.fillAndStroke();
    c.rect(0, h * 0.55, tab * 1.4, h * 0.18);
    c.fillAndStroke();
  }
}

class InternalStorageShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.rect(0, 0, w, h);
    c.fillAndStroke();
    c.begin();
    c.moveTo(w * 0.18, 0);
    c.lineTo(w * 0.18, h);
    c.moveTo(0, h * 0.22);
    c.lineTo(w, h * 0.22);
    c.stroke();
  }
}

class DataStorageShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const curve = Math.min(w * 0.18, 18);
    c.translate(x, y);
    c.begin();
    c.moveTo(curve, 0);
    c.lineTo(w, 0);
    c.quadTo(w - curve, h / 2, w, h);
    c.lineTo(curve, h);
    c.quadTo(0, h / 2, curve, 0);
    c.close();
    c.fillAndStroke();
  }
}

class OffPageShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.begin();
    c.moveTo(0, 0);
    c.lineTo(w, 0);
    c.lineTo(w, h * 0.65);
    c.lineTo(w / 2, h);
    c.lineTo(0, h * 0.65);
    c.close();
    c.fillAndStroke();
  }
}

class ManualInputShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const rise = Math.min(h * 0.28, 18);
    c.translate(x, y);
    c.begin();
    c.moveTo(0, rise);
    c.lineTo(w, 0);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.close();
    c.fillAndStroke();
  }
}

class DisplayShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const tip = Math.min(w * 0.18, 20);
    c.translate(x, y);
    c.begin();
    c.moveTo(tip, 0);
    c.lineTo(w - tip, 0);
    c.quadTo(w, h / 2, w - tip, h);
    c.lineTo(tip, h);
    c.lineTo(0, h / 2);
    c.close();
    c.fillAndStroke();
  }
}

class DelayShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const r = Math.min(w * 0.35, h / 2);
    c.translate(x, y);
    c.begin();
    c.moveTo(0, 0);
    c.lineTo(w - r, 0);
    c.quadTo(w, 0, w, h / 2);
    c.quadTo(w, h, w - r, h);
    c.lineTo(0, h);
    c.close();
    c.fillAndStroke();
  }
}

class MultiDocumentShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const off = 6;
    const dw = Math.max(20, w - off * 2);
    const dh = Math.max(20, h - off * 2);
    c.translate(x, y);
    for (let i = 2; i >= 0; i--) {
      const ox = i * off;
      const oy = (2 - i) * off;
      c.begin();
      c.moveTo(ox, oy);
      c.lineTo(ox + dw, oy);
      c.lineTo(ox + dw, oy + dh - 6);
      c.quadTo(ox + dw * 0.75, oy + dh - 12, ox + dw * 0.5, oy + dh - 4);
      c.quadTo(ox + dw * 0.25, oy + dh + 2, ox, oy + dh - 4);
      c.close();
      c.fillAndStroke();
    }
  }
}

class PredefinedProcessShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const bar = Math.min(w * 0.14, 14);
    c.translate(x, y);
    c.rect(0, 0, w, h);
    c.fillAndStroke();
    c.begin();
    c.moveTo(bar, 0);
    c.lineTo(bar, h);
    c.moveTo(w - bar, 0);
    c.lineTo(w - bar, h);
    c.stroke();
  }
}

class ManualOperationShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const inset = Math.min(w * 0.2, 22);
    c.translate(x, y);
    c.begin();
    c.moveTo(0, 0);
    c.lineTo(w, 0);
    c.lineTo(w - inset, h);
    c.lineTo(inset, h);
    c.close();
    c.fillAndStroke();
  }
}

class TrapezoidShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const inset = Math.min(w * 0.2, 22);
    c.translate(x, y);
    c.begin();
    c.moveTo(inset, 0);
    c.lineTo(w - inset, 0);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.close();
    c.fillAndStroke();
  }
}

class PentagonShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.begin();
    c.moveTo(w / 2, 0);
    c.lineTo(w, h * 0.38);
    c.lineTo(w * 0.81, h);
    c.lineTo(w * 0.19, h);
    c.lineTo(0, h * 0.38);
    c.close();
    c.fillAndStroke();
  }
}

class OctagonShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const k = 0.29;
    c.translate(x, y);
    c.begin();
    c.moveTo(w * k, 0);
    c.lineTo(w * (1 - k), 0);
    c.lineTo(w, h * k);
    c.lineTo(w, h * (1 - k));
    c.lineTo(w * (1 - k), h);
    c.lineTo(w * k, h);
    c.lineTo(0, h * (1 - k));
    c.lineTo(0, h * k);
    c.close();
    c.fillAndStroke();
  }
}

class StarShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const cx = w / 2;
    const cy = h / 2;
    const rx = w / 2;
    const ry = h / 2;
    c.translate(x, y);
    c.begin();
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const r = i % 2 === 0 ? 1 : 0.42;
      const px = cx + Math.cos(angle) * rx * r;
      const py = cy + Math.sin(angle) * ry * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.close();
    c.fillAndStroke();
  }
}

class DoubleArrowShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const head = Math.min(w * 0.28, 26);
    const bar = h * 0.26;
    c.translate(x, y);
    c.begin();
    c.moveTo(0, h / 2);
    c.lineTo(head, 0);
    c.lineTo(head, bar);
    c.lineTo(w - head, bar);
    c.lineTo(w - head, 0);
    c.lineTo(w, h / 2);
    c.lineTo(w - head, h);
    c.lineTo(w - head, h - bar);
    c.lineTo(head, h - bar);
    c.lineTo(head, h);
    c.close();
    c.fillAndStroke();
  }
}

class StickyNoteShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const fold = Math.min(w, h) * 0.18;
    c.translate(x, y);
    c.begin();
    c.moveTo(0, 0);
    c.lineTo(w, 0);
    c.lineTo(w, h - fold);
    c.lineTo(w - fold, h);
    c.lineTo(0, h);
    c.close();
    c.fillAndStroke();
    c.begin();
    c.moveTo(w, h - fold);
    c.lineTo(w - fold, h - fold);
    c.lineTo(w - fold, h);
    c.stroke();
  }
}

class SequentialDataShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.ellipse(0, 0, w, h);
    c.fillAndStroke();
    c.begin();
    c.moveTo(w * 0.5, h);
    c.lineTo(w, h);
    c.stroke();
  }
}

class DirectDataShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const rx = Math.min(w * 0.14, 14);
    c.translate(x, y);
    c.begin();
    c.moveTo(rx, 0);
    c.lineTo(w - rx, 0);
    c.quadTo(w + rx * 0.4, h / 2, w - rx, h);
    c.lineTo(rx, h);
    c.quadTo(-rx * 0.4, h / 2, rx, 0);
    c.close();
    c.fillAndStroke();
    c.begin();
    c.ellipse(w - rx * 2, 0, rx * 2, h);
    c.stroke();
  }
}

class OrGateShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.ellipse(0, 0, w, h);
    c.fillAndStroke();
    c.begin();
    c.moveTo(w / 2, 0);
    c.lineTo(w / 2, h);
    c.moveTo(0, h / 2);
    c.lineTo(w, h / 2);
    c.stroke();
  }
}

class SummingJunctionShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.ellipse(0, 0, w, h);
    c.fillAndStroke();
    c.begin();
    c.moveTo(w * 0.15, h * 0.15);
    c.lineTo(w * 0.85, h * 0.85);
    c.moveTo(w * 0.85, h * 0.15);
    c.lineTo(w * 0.15, h * 0.85);
    c.stroke();
  }
}

class CollateShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.begin();
    c.moveTo(0, 0);
    c.lineTo(w, 0);
    c.lineTo(0, h);
    c.lineTo(w, h);
    c.close();
    c.fillAndStroke();
  }
}

class UmlClassShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.rect(0, 0, w, h);
    c.fillAndStroke();
    const h1 = Math.min(28, h * 0.28);
    const h2 = h1 + (h - h1) * 0.45;
    c.begin();
    c.moveTo(0, h1);
    c.lineTo(w, h1);
    c.moveTo(0, h2);
    c.lineTo(w, h2);
    c.stroke();
  }
}

class UmlPackageShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const tabW = Math.min(w * 0.42, 64);
    const tabH = Math.min(h * 0.2, 22);
    c.translate(x, y);
    c.begin();
    c.moveTo(0, tabH);
    c.lineTo(0, 0);
    c.lineTo(tabW, 0);
    c.lineTo(tabW, tabH);
    c.lineTo(w, tabH);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.close();
    c.fillAndStroke();
    c.begin();
    c.moveTo(0, tabH);
    c.lineTo(tabW, tabH);
    c.stroke();
  }
}

class UmlInitialStateShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.setFillColor(this.stroke && this.stroke !== "none" ? this.stroke : "#1e293b");
    c.ellipse(0, 0, w, h);
    c.fillAndStroke();
  }
}

class UmlFinalStateShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.ellipse(0, 0, w, h);
    c.fillAndStroke();
    const pad = Math.min(w, h) * 0.22;
    c.setFillColor(this.stroke && this.stroke !== "none" ? this.stroke : "#1e293b");
    c.ellipse(pad, pad, Math.max(4, w - pad * 2), Math.max(4, h - pad * 2));
    c.fill();
  }
}

class UmlLifelineShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const boxH = Math.min(40, h * 0.25);
    c.translate(x, y);
    c.rect(0, 0, w, boxH);
    c.fillAndStroke();
    c.setDashed(true);
    c.begin();
    c.moveTo(w / 2, boxH);
    c.lineTo(w / 2, h);
    c.stroke();
  }
}

class C4PersonShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const headR = Math.min(w, h) * 0.2;
    c.translate(x, y);
    c.roundrect(0, headR * 1.6, w, Math.max(20, h - headR * 1.6), 12, 12);
    c.fillAndStroke();
    c.ellipse(w / 2 - headR, 0, headR * 2, headR * 2);
    c.fillAndStroke();
  }
}

class ErWeakEntityShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.rect(0, 0, w, h);
    c.fillAndStroke();
    c.rect(4, 4, Math.max(4, w - 8), Math.max(4, h - 8));
    c.stroke();
  }
}

class ErIdentifyingRelShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.begin();
    c.moveTo(w / 2, 0);
    c.lineTo(w, h / 2);
    c.lineTo(w / 2, h);
    c.lineTo(0, h / 2);
    c.close();
    c.fillAndStroke();
    const p = 5;
    c.begin();
    c.moveTo(w / 2, p);
    c.lineTo(w - p, h / 2);
    c.lineTo(w / 2, h - p);
    c.lineTo(p, h / 2);
    c.close();
    c.stroke();
  }
}

class ServerRackShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.roundrect(0, 0, w, h, 4, 4);
    c.fillAndStroke();
    const rows = 3;
    const slotH = h / rows;
    c.begin();
    for (let i = 1; i < rows; i++) {
      c.moveTo(0, slotH * i);
      c.lineTo(w, slotH * i);
    }
    c.stroke();
    for (let i = 0; i < rows; i++) {
      c.ellipse(8, slotH * i + slotH / 2 - 2.5, 5, 5);
      c.stroke();
    }
  }
}

class RouterShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.ellipse(0, 0, w, h);
    c.fillAndStroke();
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.28;
    c.begin();
    c.moveTo(cx - r, cy);
    c.lineTo(cx + r, cy);
    c.moveTo(cx, cy - r);
    c.lineTo(cx, cy + r);
    c.stroke();
  }
}

class FirewallShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.rect(0, 0, w, h);
    c.fillAndStroke();
    c.begin();
    c.moveTo(0, h * 0.33);
    c.lineTo(w, h * 0.33);
    c.moveTo(0, h * 0.66);
    c.lineTo(w, h * 0.66);
    c.moveTo(w * 0.5, 0);
    c.lineTo(w * 0.5, h * 0.33);
    c.moveTo(w * 0.25, h * 0.33);
    c.lineTo(w * 0.25, h * 0.66);
    c.moveTo(w * 0.75, h * 0.33);
    c.lineTo(w * 0.75, h * 0.66);
    c.moveTo(w * 0.5, h * 0.66);
    c.lineTo(w * 0.5, h);
    c.stroke();
  }
}

class LoadBalancerShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.roundrect(0, 0, w, h, 8, 8);
    c.fillAndStroke();
    c.begin();
    c.moveTo(w * 0.18, h / 2);
    c.lineTo(w * 0.45, h / 2);
    c.lineTo(w * 0.82, h * 0.25);
    c.moveTo(w * 0.45, h / 2);
    c.lineTo(w * 0.82, h * 0.5);
    c.moveTo(w * 0.45, h / 2);
    c.lineTo(w * 0.82, h * 0.75);
    c.stroke();
  }
}

class BrowserWindowShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const bar = Math.min(24, h * 0.2);
    c.translate(x, y);
    c.roundrect(0, 0, w, h, 6, 6);
    c.fillAndStroke();
    c.begin();
    c.moveTo(0, bar);
    c.lineTo(w, bar);
    c.stroke();
    c.ellipse(8, bar / 2 - 2.5, 5, 5);
    c.stroke();
    c.ellipse(17, bar / 2 - 2.5, 5, 5);
    c.stroke();
    c.ellipse(26, bar / 2 - 2.5, 5, 5);
    c.stroke();
  }
}

class MobileFrameShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    const pad = 6;
    const top = 14;
    const bot = 16;
    c.translate(x, y);
    c.roundrect(0, 0, w, h, 12, 12);
    c.fillAndStroke();
    c.rect(pad, top, Math.max(8, w - pad * 2), Math.max(12, h - top - bot));
    c.stroke();
    c.ellipse(w / 2 - 4, h - bot / 2 - 4, 8, 8);
    c.stroke();
  }
}

class BpmnGatewayShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.begin();
    c.moveTo(w / 2, 0);
    c.lineTo(w, h / 2);
    c.lineTo(w / 2, h);
    c.lineTo(0, h / 2);
    c.close();
    c.fillAndStroke();
    c.begin();
    c.moveTo(w * 0.35, h * 0.35);
    c.lineTo(w * 0.65, h * 0.65);
    c.moveTo(w * 0.65, h * 0.35);
    c.lineTo(w * 0.35, h * 0.65);
    c.stroke();
  }
}

class BpmnEndEventShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.setStrokeWidth(Math.max(3, (this.strokeWidth || 1.5) * 2));
    c.ellipse(0, 0, w, h);
    c.fillAndStroke();
  }
}

class K8sPodShape extends Shape {
  paintVertexShape(c: AbstractCanvas2D, x: number, y: number, w: number, h: number) {
    c.translate(x, y);
    c.begin();
    for (let i = 0; i < 7; i++) {
      const a = ((Math.PI * 2) / 7) * i - Math.PI / 2;
      const px = w / 2 + Math.cos(a) * (w / 2);
      const py = h / 2 + Math.sin(a) * (h / 2);
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.close();
    c.fillAndStroke();
  }
}

let registered = false;

/** Idempotent registration of diagram custom shapes into maxGraph. */
export function registerDiagramCustomShapes() {
  if (registered) return;
  registered = true;
  ShapeRegistry.add(CUSTOM_SHAPE.freehand, FreehandShape);
  ShapeRegistry.add(CUSTOM_SHAPE.parallelogram, ParallelogramShape);
  ShapeRegistry.add(CUSTOM_SHAPE.document, DocumentShape);
  ShapeRegistry.add(CUSTOM_SHAPE.multiDocument, MultiDocumentShape);
  ShapeRegistry.add(CUSTOM_SHAPE.note, NoteShape);
  ShapeRegistry.add(CUSTOM_SHAPE.plus, PlusShape);
  ShapeRegistry.add(CUSTOM_SHAPE.step, StepShape);
  ShapeRegistry.add(CUSTOM_SHAPE.tape, TapeShape);
  ShapeRegistry.add(CUSTOM_SHAPE.card, CardShape);
  ShapeRegistry.add(CUSTOM_SHAPE.callout, CalloutShape);
  ShapeRegistry.add(CUSTOM_SHAPE.cube, CubeShape);
  ShapeRegistry.add(CUSTOM_SHAPE.component, ComponentShape);
  ShapeRegistry.add(CUSTOM_SHAPE.internalStorage, InternalStorageShape);
  ShapeRegistry.add(CUSTOM_SHAPE.dataStorage, DataStorageShape);
  ShapeRegistry.add(CUSTOM_SHAPE.offPageConnector, OffPageShape);
  ShapeRegistry.add(CUSTOM_SHAPE.manualInput, ManualInputShape);
  ShapeRegistry.add(CUSTOM_SHAPE.manualOperation, ManualOperationShape);
  ShapeRegistry.add(CUSTOM_SHAPE.predefinedProcess, PredefinedProcessShape);
  ShapeRegistry.add(CUSTOM_SHAPE.sequentialData, SequentialDataShape);
  ShapeRegistry.add(CUSTOM_SHAPE.directData, DirectDataShape);
  ShapeRegistry.add(CUSTOM_SHAPE.orGate, OrGateShape);
  ShapeRegistry.add(CUSTOM_SHAPE.summingJunction, SummingJunctionShape);
  ShapeRegistry.add(CUSTOM_SHAPE.collate, CollateShape);
  ShapeRegistry.add(CUSTOM_SHAPE.display, DisplayShape);
  ShapeRegistry.add(CUSTOM_SHAPE.delay, DelayShape);
  ShapeRegistry.add(CUSTOM_SHAPE.trapezoid, TrapezoidShape);
  ShapeRegistry.add(CUSTOM_SHAPE.pentagon, PentagonShape);
  ShapeRegistry.add(CUSTOM_SHAPE.octagon, OctagonShape);
  ShapeRegistry.add(CUSTOM_SHAPE.star, StarShape);
  ShapeRegistry.add(CUSTOM_SHAPE.doubleArrow, DoubleArrowShape);
  ShapeRegistry.add(CUSTOM_SHAPE.stickyNote, StickyNoteShape);
  ShapeRegistry.add(CUSTOM_SHAPE.umlClass, UmlClassShape);
  ShapeRegistry.add(CUSTOM_SHAPE.umlPackage, UmlPackageShape);
  ShapeRegistry.add(CUSTOM_SHAPE.umlInitialState, UmlInitialStateShape);
  ShapeRegistry.add(CUSTOM_SHAPE.umlFinalState, UmlFinalStateShape);
  ShapeRegistry.add(CUSTOM_SHAPE.umlLifeline, UmlLifelineShape);
  ShapeRegistry.add(CUSTOM_SHAPE.c4Person, C4PersonShape);
  ShapeRegistry.add(CUSTOM_SHAPE.erWeakEntity, ErWeakEntityShape);
  ShapeRegistry.add(CUSTOM_SHAPE.erIdentifyingRel, ErIdentifyingRelShape);
  ShapeRegistry.add(CUSTOM_SHAPE.serverRack, ServerRackShape);
  ShapeRegistry.add(CUSTOM_SHAPE.router, RouterShape);
  ShapeRegistry.add(CUSTOM_SHAPE.firewall, FirewallShape);
  ShapeRegistry.add(CUSTOM_SHAPE.loadBalancer, LoadBalancerShape);
  ShapeRegistry.add(CUSTOM_SHAPE.browserWindow, BrowserWindowShape);
  ShapeRegistry.add(CUSTOM_SHAPE.mobileFrame, MobileFrameShape);
  ShapeRegistry.add(CUSTOM_SHAPE.bpmnGateway, BpmnGatewayShape);
  ShapeRegistry.add(CUSTOM_SHAPE.bpmnEndEvent, BpmnEndEventShape);
  ShapeRegistry.add(CUSTOM_SHAPE.k8sPod, K8sPodShape);
}
