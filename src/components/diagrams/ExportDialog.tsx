import { useEffect, useState } from "react";
import { Copy, Download, X } from "lucide-react";
import type { Graph } from "@maxgraph/core";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  downloadBlob,
  exportHtmlViewer,
  exportPdf,
  exportPng,
  exportSvg,
} from "@/lib/diagram/export";
import { toDrawioXml } from "@/lib/diagram/toDrawio";
import { toKubernetes, toMermaid, toOpenApi, toSql, toTerraform } from "@/lib/diagram/codegen";
import type { DiagramDocument, DiagramPage } from "@/lib/diagram/model";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type PrimaryFormat = "png" | "pdf" | "jpeg" | "svg";
type ExtraFormat =
  | ""
  | "webp"
  | "xml"
  | "html"
  | "json"
  | "mermaid"
  | "sql"
  | "terraform"
  | "k8s"
  | "openapi";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  getGraph: () => Graph | null;
  getDoc: () => DiagramDocument;
  getPage: () => DiagramPage;
  onExportMultiPagePdf?: () => Promise<void>;
};

export function ExportDialog({
  open,
  onClose,
  title,
  getGraph,
  getDoc,
  getPage,
  onExportMultiPagePdf,
}: Props) {
  const [format, setFormat] = useState<PrimaryFormat>("png");
  const [extraFormat, setExtraFormat] = useState<ExtraFormat>("");
  const [scale, setScale] = useState<1 | 2 | 3>(2);
  const [look, setLook] = useState<"light" | "dark">("light");
  const [transparent, setTransparent] = useState(false);
  const [allPagesPdf, setAllPagesPdf] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeFormat = extraFormat || format;

  useEffect(() => {
    if (!open) {
      setPreviewUrl(null);
      return;
    }
    const graph = getGraph();
    if (!graph) return;
    let url: string | null = null;
    try {
      const svg = exportSvg(graph, { flattenHtml: true });
      if (svg) {
        url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
        setPreviewUrl(url);
      }
    } catch {
      setPreviewUrl(null);
    }
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, getGraph]);

  if (!open) return null;

  const base = title.replace(/[^\w\-]+/g, "_") || "diagram";

  const handleExport = async () => {
    const graph = getGraph();
    if (!graph) return;
    setBusy(true);
    try {
      const bg = look === "dark" ? "#0f172a" : "#ffffff";
      if (activeFormat === "png") {
        downloadBlob(
          await exportPng(graph, scale, { transparent, background: bg, mime: "image/png" }),
          `${base}.png`
        );
      } else if (activeFormat === "jpeg") {
        downloadBlob(
          await exportPng(graph, scale, { transparent: false, background: bg, mime: "image/jpeg" }),
          `${base}.jpg`
        );
      } else if (activeFormat === "webp") {
        downloadBlob(
          await exportPng(graph, scale, { transparent, background: bg, mime: "image/webp" }),
          `${base}.webp`
        );
      } else if (activeFormat === "svg") {
        const svg = exportSvg(graph);
        downloadBlob(new Blob([svg], { type: "image/svg+xml" }), `${base}.svg`);
      } else if (activeFormat === "pdf") {
        if (allPagesPdf && onExportMultiPagePdf) {
          await onExportMultiPagePdf();
        } else {
          downloadBlob(await exportPdf(graph), `${base}.pdf`);
        }
      } else if (activeFormat === "xml") {
        const xml = toDrawioXml(getDoc(), title);
        downloadBlob(new Blob([xml], { type: "application/xml" }), `${base}.drawio`);
      } else if (activeFormat === "html") {
        const html = exportHtmlViewer(graph, title);
        downloadBlob(new Blob([html], { type: "text/html" }), `${base}.html`);
      } else if (activeFormat === "json") {
        downloadBlob(
          new Blob([JSON.stringify(getDoc(), null, 2)], { type: "application/json" }),
          `${base}.json`
        );
      } else if (activeFormat === "mermaid") {
        downloadBlob(new Blob([toMermaid(getPage())], { type: "text/plain" }), `${base}.mmd`);
      } else if (activeFormat === "sql") {
        downloadBlob(new Blob([toSql(getPage())], { type: "text/sql" }), `${base}.sql`);
      } else if (activeFormat === "terraform") {
        downloadBlob(new Blob([toTerraform(getPage())], { type: "text/plain" }), `${base}.tf`);
      } else if (activeFormat === "k8s") {
        downloadBlob(new Blob([toKubernetes(getPage())], { type: "text/yaml" }), `${base}.yaml`);
      } else if (activeFormat === "openapi") {
        downloadBlob(
          new Blob([toOpenApi(getPage())], { type: "text/yaml" }),
          `${base}.openapi.yaml`
        );
      }
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(false);
    }
  };

  const copyPng = async () => {
    const graph = getGraph();
    if (!graph || typeof ClipboardItem === "undefined") {
      toast.error("Clipboard image copy is not supported in this browser");
      return;
    }
    try {
      const blob = await exportPng(graph, scale, {
        transparent,
        background: look === "dark" ? "#0f172a" : "#ffffff",
      });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast.success("Copied diagram PNG to clipboard");
    } catch {
      toast.error("Could not copy image to clipboard");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-label="Export diagram"
        className="flex w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#cfd8e3] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#e2e8f0] px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-[#0f172a]">Export</h2>
            <p className="text-[11px] text-[#64748b]">{title}</p>
          </div>
          <button
            type="button"
            className="rounded p-1 hover:bg-[#f1f5f9]"
            onClick={onClose}
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
          {/* Preview pane */}
          <div
            className={cn(
              "flex min-h-[220px] items-center justify-center overflow-hidden rounded-lg border border-[#e2e8f0] p-3",
              look === "dark" ? "bg-[#0f172a]" : transparent ? "bg-[repeating-conic-gradient(#e2e8f0_0%_25%,transparent_0%_50%)_50%/16px_16px]" : "bg-[#f8fafc]"
            )}
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Export preview"
                className="max-h-[220px] max-w-full object-contain"
              />
            ) : (
              <p className="text-xs text-[#94a3b8]">No shapes on canvas</p>
            )}
          </div>

          {/* Options */}
          <div className="space-y-3 text-xs">
            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Format
              </Label>
              <div className="grid grid-cols-4 gap-1">
                {(["png", "pdf", "jpeg", "svg"] as const).map((f) => (
                  <Button
                    key={f}
                    type="button"
                    size="sm"
                    variant={extraFormat === "" && format === f ? "default" : "outline"}
                    className="h-7 text-[11px] uppercase"
                    onClick={() => {
                      setFormat(f);
                      setExtraFormat("");
                    }}
                  >
                    {f}
                  </Button>
                ))}
              </div>
              <select
                value={extraFormat}
                onChange={(e) => setExtraFormat(e.target.value as ExtraFormat)}
                className="h-8 w-full rounded-md border border-[#cfd8e3] bg-white px-2 text-xs"
              >
                <option value="">More formats…</option>
                <option value="xml">XML (.drawio)</option>
                <option value="html">HTML (Interactive Viewer)</option>
                <option value="webp">WebP (.webp)</option>
                <option value="json">JSON (.json)</option>
                <option value="mermaid">Mermaid (.mmd)</option>
                <option value="sql">SQL DDL (.sql)</option>
                <option value="terraform">Terraform (.tf)</option>
                <option value="k8s">Kubernetes (.yaml)</option>
                <option value="openapi">OpenAPI (.yaml)</option>
              </select>
            </div>

            {activeFormat === "png" || activeFormat === "jpeg" || activeFormat === "webp" ? (
              <>
                <div className="space-y-1">
                  <Label className="text-[11px] text-[#475569]">Size (Scale)</Label>
                  <div className="grid grid-cols-3 gap-1">
                    {([1, 2, 3] as const).map((s) => (
                      <Button
                        key={s}
                        type="button"
                        size="sm"
                        variant={scale === s ? "default" : "outline"}
                        className="h-7 text-xs"
                        onClick={() => setScale(s)}
                      >
                        {s}×
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] text-[#475569]">Look</Label>
                  <div className="grid grid-cols-2 gap-1">
                    {(["light", "dark"] as const).map((l) => (
                      <Button
                        key={l}
                        type="button"
                        size="sm"
                        variant={look === l ? "default" : "outline"}
                        className="h-7 text-xs capitalize"
                        onClick={() => setLook(l)}
                      >
                        {l}
                      </Button>
                    ))}
                  </div>
                </div>
                {activeFormat !== "jpeg" ? (
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Transparent background</Label>
                    <Switch checked={transparent} onCheckedChange={setTransparent} />
                  </div>
                ) : null}
              </>
            ) : null}

            {activeFormat === "pdf" && onExportMultiPagePdf ? (
              <div className="flex items-center justify-between">
                <Label className="text-xs">Export all pages</Label>
                <Switch checked={allPagesPdf} onCheckedChange={setAllPagesPdf} />
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-3">
          <Button type="button" variant="outline" size="sm" onClick={() => void copyPng()}>
            <Copy className="mr-1.5 size-3.5" />
            Copy as PNG
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={busy}
              className="bg-[#2563eb] hover:bg-[#1d4ed8]"
              onClick={() => void handleExport()}
            >
              <Download className="mr-1.5 size-3.5" />
              Export {activeFormat.toUpperCase()}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
