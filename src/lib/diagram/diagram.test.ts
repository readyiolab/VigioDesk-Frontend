import { describe, expect, it } from "vitest";
import {
  applyDataPlaceholders,
  cellValueToDisplay,
  diagramEdgeSchema,
  emptyPage,
  encodeCellValue,
  parseCellValue,
} from "./model";
import { getFixedPortTable } from "./connectionSetup";
import { fromCsvRows, fromTextOutline, isDrawioFile } from "./fromDrawio";
import { applyPaletteToPage, applyThemeToPage, getTheme } from "./themes";

describe("diagram model metadata & placeholders", () => {
  it("validates dangling edges with sourcePoint/targetPoint in diagramEdgeSchema", () => {
    const dangling = diagramEdgeSchema.parse({
      id: "e1",
      source: "n1",
      target: "",
      targetPoint: [320, 180],
    });
    expect(dangling.target).toBe("");
    expect(dangling.targetPoint).toEqual([320, 180]);

    const free = diagramEdgeSchema.parse({
      id: "e2",
      sourcePoint: [40, 40],
      targetPoint: [160, 40],
    });
    expect(free.source).toBe("");
    expect(free.target).toBe("");
  });

  it("provides 16 fixed ports on rectangles and 8 on diamonds", () => {
    const rectCell = { getStyle: () => ({ shape: "rectangle" }) } as never;
    const diamondCell = { getStyle: () => ({ shape: "rhombus" }) } as never;
    expect(getFixedPortTable(rectCell)).toHaveLength(16);
    expect(getFixedPortTable(diamondCell)).toHaveLength(8);
  });
  it("replaces %key% placeholders in labels and leaves unknown tokens untouched", () => {
    const out = applyDataPlaceholders("%service% (%env%) - %missing%", {
      service: "Auth API",
      env: "prod",
    });
    expect(out).toBe("Auth API (prod) - %missing%");
  });

  it("round-trips metadata through encodeCellValue, parseCellValue, and cellValueToDisplay", () => {
    const raw = encodeCellValue({
      kind: "shape",
      label: "%name% v2",
      tooltip: "Primary endpoint",
      link: "https://example.com/docs",
      tags: ["api", "core"],
      data: { name: "Gateway" },
    });
    const parsed = parseCellValue(raw);
    expect(parsed.tooltip).toBe("Primary endpoint");
    expect(parsed.link).toBe("https://example.com/docs");
    expect(parsed.tags).toEqual(["api", "core"]);
    expect(parsed.data).toEqual({ name: "Gateway" });
    expect(cellValueToDisplay(raw)).toBe("Gateway v2");
  });
});

describe("diagram text outline & CSV importers", () => {
  it("builds nodes and edges from arrow syntax outline", () => {
    const page = fromTextOutline("Client -> Gateway -> Auth Service\nGateway -> Billing");
    expect(page.nodes.map((n) => n.label)).toEqual([
      "Client",
      "Gateway",
      "Auth Service",
      "Billing",
    ]);
    expect(page.edges).toHaveLength(3);
  });

  it("builds a tree from indented outline lines", () => {
    const page = fromTextOutline("System\n  Frontend\n  Backend\n    Database");
    expect(page.nodes).toHaveLength(4);
    expect(page.edges).toHaveLength(3);
  });

  it("builds nodes and labeled edges from CSV rows", () => {
    const page = fromCsvRows("from,to,label\nAPI,Queue,publish\nQueue,Worker,consume");
    expect(page.nodes).toHaveLength(3);
    expect(page.edges).toHaveLength(2);
    expect(page.edges[0]?.label).toBe("publish");
  });

  it("detects draw.io XML signatures", () => {
    expect(isDrawioFile("arch.drawio", "<mxfile></mxfile>")).toBe(true);
    expect(isDrawioFile("notes.txt", "<mxGraphModel></mxGraphModel>")).toBe(true);
    expect(isDrawioFile("notes.txt", "plain text")).toBe(false);
  });
});

describe("diagram themes and classic color palettes", () => {
  it("resolves Fusion / Night / Outline themes cleanly", () => {
    expect(getTheme("fusion").id).toBe("fusion");
    expect(getTheme("night").background).toBe("#0f172a");
  });

  it("applies a theme while optionally preserving existing colors", () => {
    const page = emptyPage("Test");
    page.nodes = [
      {
        id: "n1",
        label: "Custom",
        shape: "rectangle",
        x: 10,
        y: 10,
        w: 120,
        h: 60,
        kind: "shape",
        style: { fill: "#ff0000", stroke: "#111111" },
      },
    ];
    const keepColors = applyThemeToPage(page, "calm", { keepColors: true });
    expect(keepColors.nodes[0]?.style?.fill).toBe("#ff0000");

    const rethemed = applyThemeToPage(page, "calm", { keepColors: false });
    expect(rethemed.nodes[0]?.style?.fill).not.toBe("#ff0000");
  });

  it("applies classic palette swatches across non-text shapes", () => {
    const page = emptyPage("Palette");
    page.nodes = [
      { id: "a", label: "A", shape: "rectangle", x: 0, y: 0, w: 100, h: 50, kind: "shape" },
      { id: "t", label: "Note", shape: "text", x: 0, y: 80, w: 100, h: 30, kind: "shape" },
    ];
    const updated = applyPaletteToPage(page, "sand");
    expect(updated.nodes[0]?.style?.fill).toBeTruthy();
    expect(updated.nodes[1]?.style?.fill).toBeUndefined();
  });
});
