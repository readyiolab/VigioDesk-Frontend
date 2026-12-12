import {
  emptyDocument,
  emptyPage,
  type DiagramDocument,
  type DiagramEdge,
  type DiagramNode,
  type DiagramPage,
  type EdgeStyle,
} from "./model";

/**
 * Decode compressed diagrams.net `<diagram>` payload (base64 -> raw deflate -> URI decode).
 */
async function decodeCompressedDiagramContent(raw: string): Promise<string | null> {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("<")) return null;
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const bin = atob(trimmed);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const ds = new DecompressionStream("deflate-raw");
    const writer = ds.writable.getWriter();
    void writer.write(bytes);
    void writer.close();
    const outBuf = await new Response(ds.readable).arrayBuffer();
    const text = new TextDecoder().decode(outBuf);
    try {
      return decodeURIComponent(text);
    } catch {
      return text;
    }
  } catch {
    return null;
  }
}

/**
 * Import diagrams.net / draw.io mxfile XML into Vigodesk diagram JSON.
 * Supports multi-page mxfile diagrams (both uncompressed and deflate-raw compressed).
 */
export async function fromDrawioXmlAsync(xml: string): Promise<DiagramDocument> {
  if (typeof DOMParser === "undefined") {
    throw new Error("Draw.io import requires a browser DOMParser");
  }
  const parser = new DOMParser();
  const parsed = parser.parseFromString(xml, "application/xml");
  if (parsed.querySelector("parsererror")) {
    throw new Error("Invalid draw.io / mxfile XML");
  }

  const diagramEls = Array.from(parsed.querySelectorAll("diagram"));
  const pages: DiagramPage[] = [];

  for (let i = 0; i < diagramEls.length; i++) {
    const el = diagramEls[i]!;
    const name = el.getAttribute("name") || `Page-${i + 1}`;
    let pageRoot: Element = el;
    if (!el.querySelector("mxCell") && el.textContent?.trim()) {
      const decoded = await decodeCompressedDiagramContent(el.textContent);
      if (decoded) {
        const inner = parser.parseFromString(decoded, "application/xml");
        if (!inner.querySelector("parsererror")) {
          pageRoot = inner.documentElement;
        }
      }
    }
    const page = parseCellsIntoPage(pageRoot, name);
    if (page.nodes.length || page.edges.length) pages.push(page);
  }

  if (!pages.length) {
    const page = parseCellsIntoPage(parsed.documentElement, "Imported");
    if (page.nodes.length || page.edges.length) pages.push(page);
  }

  if (!pages.length) {
    throw new Error("No shapes found in this draw.io file");
  }

  const doc = emptyDocument();
  doc.pages = pages;
  return doc;
}

export function fromDrawioXml(xml: string): DiagramDocument {
  if (typeof DOMParser === "undefined") {
    throw new Error("Draw.io import requires a browser DOMParser");
  }

  const parsed = new DOMParser().parseFromString(xml, "application/xml");
  if (parsed.querySelector("parsererror")) {
    throw new Error("Invalid draw.io / mxfile XML");
  }

  const diagramEls = Array.from(parsed.querySelectorAll("diagram"));
  const pages: DiagramPage[] = [];

  if (diagramEls.length) {
    diagramEls.forEach((el, i) => {
      const name = el.getAttribute("name") || `Page-${i + 1}`;
      const page = parseCellsIntoPage(el, name);
      if (page.nodes.length || page.edges.length) pages.push(page);
    });
  }

  if (!pages.length) {
    const page = parseCellsIntoPage(parsed.documentElement, "Imported");
    if (page.nodes.length || page.edges.length) pages.push(page);
  }

  if (!pages.length) {
    throw new Error("No shapes found in this draw.io file");
  }

  const doc = emptyDocument();
  doc.pages = pages;
  return doc;
}

function parseStyleMap(style: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of style.split(";")) {
    if (!part.trim()) continue;
    const eq = part.indexOf("=");
    if (eq < 0) {
      out[part.trim().toLowerCase()] = "1";
      continue;
    }
    out[part.slice(0, eq).trim().toLowerCase()] = part.slice(eq + 1).trim();
  }
  return out;
}

function parseCellsIntoPage(root: Element, name: string): DiagramPage {
  const page = emptyPage(name);
  page.nodes = [];
  page.edges = [];

  const cells = Array.from(root.querySelectorAll("mxCell"));
  const idMap = new Map<string, string>();
  let n = 0;

  for (const cell of cells) {
    const id = cell.getAttribute("id") || "";
    if (!id || id === "0" || id === "1") continue;
    if (cell.getAttribute("vertex") !== "1") continue;

    const ourId = `dio-${++n}`;
    idMap.set(id, ourId);

    const geo = cell.querySelector("mxGeometry");
    const x = Number(geo?.getAttribute("x") || 40);
    const y = Number(geo?.getAttribute("y") || 40);
    const w = Number(geo?.getAttribute("width") || 120);
    const h = Number(geo?.getAttribute("height") || 60);
    const styleAttr = cell.getAttribute("style") || "";
    const styleMap = parseStyleMap(styleAttr);
    const shape = mapDrawioShape(styleAttr, styleMap);
    const label = decodeDrawioLabel(cell.getAttribute("value") || "");
    const node: DiagramNode = {
      id: ourId,
      label,
      shape,
      x,
      y,
      w: Math.max(20, w),
      h: Math.max(20, h),
      kind: shape === "text" ? "text" : "shape",
      style: {
        fill: styleMap.fillcolor,
        stroke: styleMap.strokecolor,
        strokeWidth: styleMap.strokewidth ? Number(styleMap.strokewidth) : undefined,
        dashed: styleMap.dashed === "1",
        fontSize: styleMap.fontsize ? Number(styleMap.fontsize) : undefined,
        fontColor: styleMap.fontcolor,
        rounded: styleMap.rounded === "1",
        shadow: styleMap.shadow === "1",
        sketch: styleMap.sketch === "1" || undefined,
        glass: styleMap.glass === "1" || undefined,
      },
      layerId: page.layers?.[0]?.id,
    };
    page.nodes.push(node);
  }

  for (const cell of cells) {
    if (cell.getAttribute("edge") !== "1") continue;
    const id = cell.getAttribute("id") || "";
    const ourId = idMap.get(id) || `dio-e-${++n}`;
    if (!idMap.has(id)) idMap.set(id, ourId);
    const source = idMap.get(cell.getAttribute("source") || "");
    const target = idMap.get(cell.getAttribute("target") || "");
    if (!source || !target) continue;
    const styleMap = parseStyleMap(cell.getAttribute("style") || "");
    const geo = cell.querySelector("mxGeometry");
    const pointEls = geo ? Array.from(geo.querySelectorAll("mxPoint")) : [];
    const points = pointEls
      .map((p) => [Number(p.getAttribute("x") || 0), Number(p.getAttribute("y") || 0)] as [number, number])
      .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));

    let edgeStyle: EdgeStyle["edgeStyle"] = "orthogonal";
    const es = (styleMap.edgestyle || "").toLowerCase();
    if (es.includes("none") || es === "") {
      if (styleMap.curved === "1") edgeStyle = "orthogonal";
      else if (!styleMap.edgestyle) edgeStyle = "orthogonal";
      else edgeStyle = "straight";
    }
    if (es.includes("elbow")) edgeStyle = "elbow";
    if (es.includes("entityrelation")) edgeStyle = "entityRelation";
    if (es === "none") edgeStyle = "straight";

    const edge: DiagramEdge = {
      id: ourId,
      source,
      target,
      label: decodeDrawioLabel(cell.getAttribute("value") || ""),
      style: {
        stroke: styleMap.strokecolor,
        strokeWidth: styleMap.strokewidth ? Number(styleMap.strokewidth) : undefined,
        dashed: styleMap.dashed === "1",
        arrow: (styleMap.endarrow as EdgeStyle["arrow"]) || "classic",
        startArrow: (styleMap.startarrow as EdgeStyle["startArrow"]) || "none",
        edgeStyle,
        curved: styleMap.curved === "1",
        flowAnimation: styleMap.flowanimation === "1" || undefined,
        exitX: styleMap.exitx ? Number(styleMap.exitx) : undefined,
        exitY: styleMap.exity ? Number(styleMap.exity) : undefined,
        entryX: styleMap.entryx ? Number(styleMap.entryx) : undefined,
        entryY: styleMap.entryy ? Number(styleMap.entryy) : undefined,
        floating: !(styleMap.exitx || styleMap.entryx),
        points: points.length ? points : undefined,
      },
    };
    page.edges.push(edge);
  }

  return page;
}

function mapDrawioShape(style: string, map: Record<string, string>): string {
  const s = style.toLowerCase();
  const shape = (map.shape || "").toLowerCase();
  if (map.text === "1" || shape === "text") return "text";
  if (shape.includes("umlactor") || s.includes("actor")) return "actor";
  if (shape.includes("offpage")) return "offPageConnector";
  if (shape.includes("manualinput")) return "manualInput";
  if (shape.includes("datastore") || shape.includes("datastorage")) return "dataStorage";
  if (shape.includes("internalstorage")) return "internalStorage";
  if (shape.includes("document")) return "document";
  if (shape.includes("note")) return "note";
  if (shape.includes("step")) return "step";
  if (shape.includes("tape")) return "tape";
  if (shape.includes("card")) return "card";
  if (shape.includes("callout")) return "callout";
  if (shape.includes("cube")) return "cube";
  if (shape.includes("component") || shape.includes("module")) return "component";
  if (shape.includes("display")) return "display";
  if (shape.includes("delay")) return "delay";
  if (shape.includes("parallelogram") || s.includes("parallelogram")) return "parallelogram";
  if (shape.includes("hexagon") || s.includes("hexagon")) return "hexagon";
  if (shape.includes("cylinder") || s.includes("cylinder")) return "cylinder";
  if (shape.includes("cloud") || s.includes("cloud")) return "cloud";
  if (shape.includes("doubleellipse") || s.includes("doubleellipse")) return "doubleEllipse";
  if (shape.includes("triangle") || s.includes("triangle")) return "triangle";
  if (s.includes("rhombus") || s.includes("diamond") || shape.includes("rhombus")) return "diamond";
  if (s.includes("ellipse") || shape.includes("ellipse")) return "ellipse";
  if (s.includes("swimlane") || shape.includes("swimlane")) return "swimlane";
  if (map.rounded === "1") return "rounded";
  return "rectangle";
}

function decodeDrawioLabel(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .trim();
}

export function isDrawioFile(name: string, text: string): boolean {
  const lower = name.toLowerCase();
  if (lower.endsWith(".drawio") || lower.endsWith(".dio") || lower.endsWith(".xml")) return true;
  return /<mxfile[\s>]|<mxGraphModel[\s>]/.test(text);
}

/**
 * Import an indented text outline (or `A -> B` list) into tree/flow nodes + edges.
 */
export function fromTextOutline(text: string): DiagramPage {
  const page = emptyPage("Outline");
  const lines = text
    .split(/\r?\n/)
    .map((raw) => ({ raw, trimmed: raw.trim() }))
    .filter((l) => l.trimmed.length > 0 && !l.trimmed.startsWith("#"));

  if (!lines.length) throw new Error("Paste at least one line");

  // Support simple arrow syntax: `Start -> Process -> End`
  if (lines.some((l) => l.trimmed.includes("->"))) {
    const nodeMap = new Map<string, DiagramNode>();
    let idx = 0;
    const ensure = (lbl: string) => {
      const clean = lbl.trim();
      let node = nodeMap.get(clean);
      if (!node) {
        node = {
          id: crypto.randomUUID(),
          label: clean,
          shape: "rounded",
          x: 80 + (idx % 4) * 190,
          y: 80 + Math.floor(idx / 4) * 110,
          w: 140,
          h: 56,
          kind: "shape",
          style: { fill: "#dae8fc", stroke: "#6c8ebf", rounded: true },
        };
        idx++;
        nodeMap.set(clean, node);
      }
      return node;
    };
    for (const l of lines) {
      const parts = l.trimmed.split("->").map((p) => p.trim()).filter(Boolean);
      for (let i = 0; i < parts.length - 1; i++) {
        const s = ensure(parts[i]!);
        const t = ensure(parts[i + 1]!);
        page.edges.push({ id: crypto.randomUUID(), source: s.id, target: t.id, label: "" });
      }
      if (parts.length === 1) ensure(parts[0]!);
    }
    page.nodes = Array.from(nodeMap.values());
    return page;
  }

  // Indented hierarchy -> tree
  const stack: { indent: number; nodeId: string }[] = [];
  const levelCounts = new Map<number, number>();
  for (const l of lines) {
    const indent = l.raw.search(/\S/);
    while (stack.length && stack[stack.length - 1]!.indent >= indent) {
      stack.pop();
    }
    const depth = stack.length;
    const row = levelCounts.get(depth) ?? 0;
    levelCounts.set(depth, row + 1);
    const id = crypto.randomUUID();
    page.nodes.push({
      id,
      label: l.trimmed.replace(/^[-*•]\s*/, ""),
      shape: depth === 0 ? "rounded" : "rectangle",
      x: 80 + depth * 200,
      y: 60 + row * 90,
      w: 150,
      h: 52,
      kind: "shape",
      style: {
        fill: depth === 0 ? "#dae8fc" : depth === 1 ? "#d5e8d4" : "#fff2cc",
        stroke: depth === 0 ? "#6c8ebf" : depth === 1 ? "#82b366" : "#d6b656",
        rounded: true,
      },
    });
    if (stack.length) {
      page.edges.push({
        id: crypto.randomUUID(),
        source: stack[stack.length - 1]!.nodeId,
        target: id,
        label: "",
      });
    }
    stack.push({ indent, nodeId: id });
  }
  return page;
}

/**
 * Import simple CSV (`label,parent` or `from,to,label`) into diagram nodes + edges.
 */
export function fromCsvRows(csvText: string): DiagramPage {
  const page = emptyPage("CSV Import");
  const rows = csvText
    .split(/\r?\n/)
    .map((r) => r.trim())
    .filter((r) => r && !r.startsWith("#"))
    .map((r) => r.split(",").map((c) => c.trim().replace(/^"|"$/g, "")));

  if (rows.length < 1) throw new Error("CSV has no rows");
  const header = rows[0]!.map((h) => h.toLowerCase());
  const hasHeader =
    header.includes("name") ||
    header.includes("label") ||
    header.includes("from") ||
    header.includes("source") ||
    header.includes("id");
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const byKey = new Map<string, DiagramNode>();
  let idx = 0;
  const ensure = (key: string) => {
    let n = byKey.get(key);
    if (!n) {
      n = {
        id: crypto.randomUUID(),
        label: key,
        shape: "rounded",
        x: 80 + (idx % 4) * 190,
        y: 80 + Math.floor(idx / 4) * 110,
        w: 140,
        h: 56,
        kind: "shape",
        style: { fill: "#dae8fc", stroke: "#6c8ebf", rounded: true },
      };
      idx++;
      byKey.set(key, n);
    }
    return n;
  };

  for (const cols of dataRows) {
    if (!cols[0]) continue;
    const a = ensure(cols[0]);
    if (cols[1]) {
      const b = ensure(cols[1]);
      page.edges.push({
        id: crypto.randomUUID(),
        source: a.id,
        target: b.id,
        label: cols[2] ?? "",
      });
    }
  }
  page.nodes = Array.from(byKey.values());
  return page;
}
