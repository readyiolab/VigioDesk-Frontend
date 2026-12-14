import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  loadPdfDocument,
  renderPageToCanvas,
  type PDFDocumentProxy,
  type RenderTask,
} from "@/lib/pdf";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

export type NormalizedRegion = {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

type DragState = {
  page: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
};

interface PdfPageAnnotatorProps {
  file: File | null;
  mode: "redact" | "edit";
  regions?: NormalizedRegion[];
  onRegionsChange?: (regions: NormalizedRegion[]) => void;
  /** Edit: called when user clicks a page (normalized top-left coords). */
  onPlaceStamp?: (page: number, x: number, y: number) => void;
  stampMarkers?: { page: number; x: number; y: number; label: string }[];
  disabled?: boolean;
  className?: string;
}

function pdfjsTransform(m1: number[], m2: number[]): number[] {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

/** Find text matches as normalized (0–1, top-left) regions on every page. */
async function findTextRegions(
  pdf: PDFDocumentProxy,
  query: string
): Promise<NormalizedRegion[]> {
  const needle = query.trim();
  if (!needle) return [];
  const lower = needle.toLowerCase();
  const regions: NormalizedRegion[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const items = content.items as {
      str?: string;
      transform: number[];
      width: number;
      height: number;
    }[];

    // Build a flat string with item boundaries so multi-item phrases can match.
    const parts: { str: string; itemIndex: number }[] = [];
    let flat = "";
    for (let i = 0; i < items.length; i++) {
      const str = items[i]?.str ?? "";
      if (!str) continue;
      if (flat.length) {
        flat += " ";
        parts.push({ str: " ", itemIndex: -1 });
      }
      parts.push({ str, itemIndex: i });
      flat += str;
    }
    const flatLower = flat.toLowerCase();
    let from = 0;
    while (from < flatLower.length) {
      const at = flatLower.indexOf(lower, from);
      if (at === -1) break;

      // Map character range → item indices
      let charPos = 0;
      const hitItemIndexes = new Set<number>();
      for (const part of parts) {
        const next = charPos + part.str.length;
        if (part.itemIndex >= 0 && at < next && at + needle.length > charPos) {
          hitItemIndexes.add(part.itemIndex);
        }
        charPos = next;
      }

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const idx of hitItemIndexes) {
        const item = items[idx];
        if (!item) continue;
        const tx = pdfjsTransform(viewport.transform, item.transform);
        const fontHeight = Math.hypot(tx[2], tx[3]) || item.height || 10;
        const w = item.width || fontHeight * (item.str?.length || 1) * 0.5;
        const x = tx[4];
        const yTop = tx[5] - fontHeight;
        minX = Math.min(minX, x);
        minY = Math.min(minY, yTop);
        maxX = Math.max(maxX, x + w);
        maxY = Math.max(maxY, yTop + fontHeight);
      }

      if (Number.isFinite(minX) && maxX > minX && maxY > minY) {
        const padX = 2 / viewport.width;
        const padY = 1 / viewport.height;
        regions.push({
          page: pageNum,
          x: Math.max(0, minX / viewport.width - padX),
          y: Math.max(0, minY / viewport.height - padY),
          width: Math.min(1, (maxX - minX) / viewport.width + padX * 2),
          height: Math.min(1, (maxY - minY) / viewport.height + padY * 2),
        });
      }
      from = at + Math.max(1, needle.length);
    }
  }

  return regions;
}

const PageCanvas: React.FC<{
  pdf: PDFDocumentProxy;
  pageNum: number;
  regions: NormalizedRegion[];
  stampMarkers?: { page: number; x: number; y: number; label: string }[];
  mode: "redact" | "edit";
  disabled?: boolean;
  drag: DragState | null;
  onDragStart: (page: number, nx: number, ny: number) => void;
  onDragMove: (nx: number, ny: number) => void;
  onDragEnd: () => void;
  onClickPlace: (page: number, nx: number, ny: number) => void;
}> = ({
  pdf,
  pageNum,
  regions,
  stampMarkers,
  mode,
  disabled,
  drag,
  onDragStart,
  onDragMove,
  onDragEnd,
  onClickPlace,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const movedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let task: RenderTask | null = null;

    (async () => {
      const page = await pdf.getPage(pageNum);
      if (cancelled || !canvasRef.current || !wrapRef.current) return;
      const maxW = Math.min(wrapRef.current.clientWidth || 560, 720);
      const base = page.getViewport({ scale: 1 });
      const scale = maxW / base.width;
      task = renderPageToCanvas(page, canvasRef.current, scale);
      await task.promise;
      if (cancelled) return;
      setSize({
        w: canvasRef.current.clientWidth,
        h: canvasRef.current.clientHeight,
      });
    })().catch(() => {});

    return () => {
      cancelled = true;
      try {
        task?.cancel();
      } catch {
        /* ignore */
      }
    };
  }, [pdf, pageNum]);

  const toNorm = (clientX: number, clientY: number) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect || !size.w || !size.h) return { x: 0, y: 0 };
    return {
      x: Math.min(1, Math.max(0, (clientX - rect.left) / size.w)),
      y: Math.min(1, Math.max(0, (clientY - rect.top) / size.h)),
    };
  };

  const pageRegions = regions.filter((r) => r.page === pageNum);
  const pageStamps = (stampMarkers || []).filter((s) => s.page === pageNum);
  const live =
    drag && drag.page === pageNum
      ? {
          x: Math.min(drag.startX, drag.endX),
          y: Math.min(drag.startY, drag.endY),
          width: Math.abs(drag.endX - drag.startX),
          height: Math.abs(drag.endY - drag.startY),
        }
      : null;

  return (
    <div className="space-y-1">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        Page {pageNum}
      </p>
      <div
        ref={wrapRef}
        className={cn(
          "relative mx-auto w-full max-w-[720px] overflow-hidden rounded-lg border bg-white shadow-sm",
          mode === "redact" && !disabled && "cursor-crosshair",
          mode === "edit" && !disabled && "cursor-cell"
        )}
        onPointerDown={(e) => {
          if (disabled || mode !== "redact") return;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          movedRef.current = false;
          const n = toNorm(e.clientX, e.clientY);
          onDragStart(pageNum, n.x, n.y);
        }}
        onPointerMove={(e) => {
          if (disabled || mode !== "redact" || !drag || drag.page !== pageNum) return;
          movedRef.current = true;
          const n = toNorm(e.clientX, e.clientY);
          onDragMove(n.x, n.y);
        }}
        onPointerUp={() => {
          if (disabled) return;
          if (mode === "redact") {
            onDragEnd();
          }
        }}
        onClick={(e) => {
          if (disabled || mode !== "edit") return;
          const n = toNorm(e.clientX, e.clientY);
          onClickPlace(pageNum, n.x, n.y);
        }}
      >
        <canvas ref={canvasRef} className="block h-auto w-full" />
        {size.w > 0 &&
          pageRegions.map((r, i) => (
            <div
              key={`${r.page}-${i}-${r.x}`}
              className="pointer-events-none absolute bg-black/85"
              style={{
                left: `${r.x * 100}%`,
                top: `${r.y * 100}%`,
                width: `${r.width * 100}%`,
                height: `${r.height * 100}%`,
              }}
            />
          ))}
        {live && live.width > 0.002 && live.height > 0.002 && (
          <div
            className="pointer-events-none absolute border-2 border-amber-400 bg-black/50"
            style={{
              left: `${live.x * 100}%`,
              top: `${live.y * 100}%`,
              width: `${live.width * 100}%`,
              height: `${live.height * 100}%`,
            }}
          />
        )}
        {pageStamps.map((s, i) => (
          <div
            key={`stamp-${i}`}
            className="pointer-events-none absolute -translate-x-1 -translate-y-1 rounded bg-emerald-600/90 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow"
            style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}
          >
            {s.label || "Text"}
          </div>
        ))}
      </div>
    </div>
  );
};

export const PdfPageAnnotator: React.FC<PdfPageAnnotatorProps> = ({
  file,
  mode,
  regions = [],
  onRegionsChange,
  onPlaceStamp,
  stampMarkers,
  disabled,
  className,
}) => {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [pageLimit, setPageLimit] = useState(8);

  useEffect(() => {
    let cancelled = false;
    let doc: PDFDocumentProxy | null = null;
    setPdf(null);
    setError(null);
    if (!file) return;

    (async () => {
      setLoading(true);
      try {
        const buf = await file.arrayBuffer();
        doc = await loadPdfDocument(buf.slice(0));
        if (cancelled) {
          doc.destroy();
          return;
        }
        setPdf(doc);
      } catch (err: any) {
        if (!cancelled) setError(err?.message || "Could not open PDF");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      doc?.destroy().catch(() => {});
    };
  }, [file]);

  const handleSearchAdd = useCallback(async () => {
    if (!pdf || !search.trim() || !onRegionsChange) return;
    setSearching(true);
    try {
      const found = await findTextRegions(pdf, search);
      if (!found.length) {
        setError(`No matches for “${search.trim()}”.`);
        return;
      }
      setError(null);
      // Merge, skip near-duplicates
      const next = [...regions];
      for (const r of found) {
        const dup = next.some(
          (o) =>
            o.page === r.page &&
            Math.abs(o.x - r.x) < 0.01 &&
            Math.abs(o.y - r.y) < 0.01 &&
            Math.abs(o.width - r.width) < 0.01
        );
        if (!dup) next.push(r);
      }
      onRegionsChange(next);
    } finally {
      setSearching(false);
    }
  }, [pdf, search, regions, onRegionsChange]);

  const onDragEnd = useCallback(() => {
    if (!drag || !onRegionsChange) {
      setDrag(null);
      return;
    }
    const x = Math.min(drag.startX, drag.endX);
    const y = Math.min(drag.startY, drag.endY);
    const width = Math.abs(drag.endX - drag.startX);
    const height = Math.abs(drag.endY - drag.startY);
    setDrag(null);
    if (width < 0.008 || height < 0.008) return;
    onRegionsChange([...regions, { page: drag.page, x, y, width, height }]);
  }, [drag, regions, onRegionsChange]);

  if (!file) {
    return (
      <p className="text-xs text-muted-foreground">Upload a PDF to preview and annotate.</p>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      {mode === "redact" && (
        <div className="space-y-2">
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Search for text to redact every match, or drag on a page to draw a black box.
          </p>
          <div className="flex gap-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              disabled={disabled || loading}
              placeholder="Search text to redact…"
              className="h-9 text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSearchAdd();
                }
              }}
            />
            <Button
              type="button"
              size="sm"
              disabled={disabled || loading || searching || !search.trim()}
              onClick={handleSearchAdd}
            >
              {searching ? <Spinner className="size-3.5" /> : null}
              Redact matches
            </Button>
          </div>
          {regions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-muted-foreground">
                {regions.length} region{regions.length === 1 ? "" : "s"}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={() => onRegionsChange?.([])}
              >
                Clear all
              </Button>
            </div>
          )}
          {regions.length > 0 && (
            <ul className="max-h-28 space-y-1 overflow-auto text-[11px]">
              {regions.map((r, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between gap-2 rounded-lg border px-2 py-1"
                >
                  <span>
                    Page {r.page} · box {Math.round(r.width * 100)}% × {Math.round(r.height * 100)}%
                  </span>
                  <button
                    type="button"
                    disabled={disabled}
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => onRegionsChange?.(regions.filter((_, idx) => idx !== i))}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {mode === "edit" && (
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Click on a page to place the current stamp. Adjust text, size, and color in the list below.
        </p>
      )}

      {error && <p className="text-[11px] text-destructive">{error}</p>}

      {loading && (
        <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
          <Spinner className="size-4" /> Opening PDF…
        </div>
      )}

      {pdf && (
        <div className="max-h-[420px] space-y-4 overflow-auto rounded-xl border bg-muted/20 p-3">
          {Array.from({ length: Math.min(pdf.numPages, pageLimit) }, (_, i) => i + 1).map(
            (pageNum) => (
              <PageCanvas
                key={pageNum}
                pdf={pdf}
                pageNum={pageNum}
                regions={regions}
                stampMarkers={stampMarkers}
                mode={mode}
                disabled={disabled}
                drag={drag}
                onDragStart={(page, x, y) =>
                  setDrag({ page, startX: x, startY: y, endX: x, endY: y })
                }
                onDragMove={(x, y) =>
                  setDrag((d) => (d ? { ...d, endX: x, endY: y } : null))
                }
                onDragEnd={onDragEnd}
                onClickPlace={(page, x, y) => onPlaceStamp?.(page, x, y)}
              />
            )
          )}
          {pdf.numPages > pageLimit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setPageLimit((n) => n + 8)}
            >
              Show more pages ({pageLimit}/{pdf.numPages})
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
