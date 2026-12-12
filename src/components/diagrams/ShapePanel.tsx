import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Layers, Plus, Search, Trash2, X } from "lucide-react";
import {
  DEFAULT_CATEGORY_IDS,
  SHAPE_CATEGORIES,
  type ShapeDef,
  type ShapePreviewKind,
} from "@/lib/diagram/shapes";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LibrariesModal } from "./LibrariesModal";

export function ShapeThumb({
  preview,
  fill = "#f8fafc",
  stroke = "#4b5563",
}: {
  preview: ShapePreviewKind;
  fill?: string;
  stroke?: string;
}) {
  const s = stroke;
  const f = fill;
  switch (preview) {
    case "rounded":
      return <rect x="4" y="8" width="28" height="20" rx="5" fill={f} stroke={s} strokeWidth="1.5" />;
    case "text":
      return (
        <text x="18" y="23" textAnchor="middle" fontSize="16" fontWeight="600" fill={s}>
          Text
        </text>
      );
    case "ellipse":
      return <ellipse cx="18" cy="18" rx="14" ry="10" fill={f} stroke={s} strokeWidth="1.5" />;
    case "diamond":
      return <polygon points="18,4 32,18 18,32 4,18" fill={f} stroke={s} strokeWidth="1.5" />;
    case "hex":
      return <polygon points="10,6 26,6 32,18 26,30 10,30 4,18" fill={f} stroke={s} strokeWidth="1.5" />;
    case "pentagon":
      return <polygon points="18,4 32,14 27,31 9,31 4,14" fill={f} stroke={s} strokeWidth="1.5" />;
    case "octagon":
      return <polygon points="12,5 24,5 31,12 31,24 24,31 12,31 5,24 5,12" fill={f} stroke={s} strokeWidth="1.5" />;
    case "star":
      return (
        <polygon
          points="18,4 21.5,13 31,13.5 23.5,19.5 26,29 18,23.5 10,29 12.5,19.5 5,13.5 14.5,13"
          fill={f}
          stroke={s}
          strokeWidth="1.5"
        />
      );
    case "trapezoid":
      return <polygon points="10,8 26,8 32,28 4,28" fill={f} stroke={s} strokeWidth="1.5" />;
    case "manualOp":
      return <polygon points="4,8 32,8 26,28 10,28" fill={f} stroke={s} strokeWidth="1.5" />;
    case "manualInput":
      return <polygon points="4,13 32,7 32,29 4,29" fill={f} stroke={s} strokeWidth="1.5" />;
    case "cyl":
      return (
        <>
          <path d="M6 9 v18 a12 4 0 0 0 24 0 V9" fill={f} stroke={s} strokeWidth="1.5" />
          <ellipse cx="18" cy="9" rx="12" ry="4" fill={f} stroke={s} strokeWidth="1.5" />
        </>
      );
    case "cloud":
      return (
        <path
          d="M10 25c-3.5 0-6-2.5-6-5.5s2.8-5 5.5-5.2C10.8 10.5 14.5 9 18.2 10c2.8-2.5 7.5-1.5 8.8 2 2.8.5 5 3 4.5 6-.5 2.8-3 4-5.8 4H10z"
          fill={f}
          stroke={s}
          strokeWidth="1.5"
        />
      );
    case "actor":
      return (
        <>
          <circle cx="18" cy="8" r="4" fill={f} stroke={s} strokeWidth="1.5" />
          <path d="M18 12 v10 M11 16 h14 M18 22 l-5 9 M18 22 l5 9" stroke={s} strokeWidth="1.5" fill="none" />
        </>
      );
    case "c4Person":
      return (
        <>
          <rect x="7" y="15" width="22" height="16" rx="5" fill="#1168bd" stroke="#0b4884" strokeWidth="1.5" />
          <circle cx="18" cy="9" r="5" fill="#1168bd" stroke="#0b4884" strokeWidth="1.5" />
        </>
      );
    case "tri":
      return <polygon points="18,5 32,30 4,30" fill={f} stroke={s} strokeWidth="1.5" />;
    case "arrow":
      return <polygon points="4,13 21,13 21,7 32,18 21,29 21,23 4,23" fill={f} stroke={s} strokeWidth="1.5" />;
    case "doubleArrow":
      return (
        <polygon
          points="4,18 11,10 11,14 25,14 25,10 32,18 25,26 25,22 11,22 11,26"
          fill={f}
          stroke={s}
          strokeWidth="1.5"
        />
      );
    case "line":
      return <line x1="4" y1="18" x2="32" y2="18" stroke={s} strokeWidth="2" />;
    case "doc":
      return <path d="M7 6 h15 l6 6 v18 H7 V6z M22 6 v6 h6" fill={f} stroke={s} strokeWidth="1.5" />;
    case "multiDoc":
      return (
        <>
          <rect x="10" y="5" width="20" height="20" fill={f} stroke={s} strokeWidth="1.3" />
          <rect x="7" y="8" width="20" height="20" fill={f} stroke={s} strokeWidth="1.3" />
          <path d="M4 11 h20 v18 c-4 2-8 2-12 0 c-3 2-6 2-8 0 V11z" fill={f} stroke={s} strokeWidth="1.5" />
        </>
      );
    case "note":
      return <path d="M7 6 h22 v17 l-6 7 H7 V6z M29 23 h-6 v7" fill={f} stroke={s} strokeWidth="1.5" />;
    case "stickyNote":
      return <path d="M6 6 h24 v18 l-6 6 H6 V6z M30 24 h-6 v6" fill="#fff59d" stroke="#eab308" strokeWidth="1.5" />;
    case "dellipse":
      return (
        <>
          <ellipse cx="18" cy="18" rx="14" ry="10" fill={f} stroke={s} strokeWidth="1.5" />
          <ellipse cx="18" cy="18" rx="10" ry="6.5" fill="none" stroke={s} strokeWidth="1.2" />
        </>
      );
    case "swimlane":
      return (
        <>
          <rect x="4" y="6" width="28" height="24" fill={f} stroke={s} strokeWidth="1.5" />
          <line x1="4" y1="13" x2="32" y2="13" stroke={s} strokeWidth="1.5" />
        </>
      );
    case "parallelogram":
      return <polygon points="10,8 32,8 26,28 4,28" fill={f} stroke={s} strokeWidth="1.5" />;
    case "predefined":
      return (
        <>
          <rect x="4" y="8" width="28" height="20" fill={f} stroke={s} strokeWidth="1.5" />
          <line x1="9" y1="8" x2="9" y2="28" stroke={s} strokeWidth="1.3" />
          <line x1="27" y1="8" x2="27" y2="28" stroke={s} strokeWidth="1.3" />
        </>
      );
    case "plus":
      return (
        <polygon
          points="14,5 22,5 22,14 31,14 31,22 22,22 22,31 14,31 14,22 5,22 5,14 14,14"
          fill={f}
          stroke={s}
          strokeWidth="1.5"
        />
      );
    case "cube":
      return (
        <>
          <polygon points="4,12 24,12 24,31 4,31" fill={f} stroke={s} strokeWidth="1.4" />
          <polygon points="4,12 11,5 31,5 24,12" fill={f} stroke={s} strokeWidth="1.4" />
          <polygon points="24,12 31,5 31,24 24,31" fill={f} stroke={s} strokeWidth="1.4" />
        </>
      );
    case "callout":
      return (
        <path
          d="M5 7 h26 v16 H17 l-6 7 2-7 H5 V7z"
          fill={f}
          stroke={s}
          strokeWidth="1.5"
        />
      );
    case "card":
      return <polygon points="11,7 31,7 31,29 5,29 5,13" fill={f} stroke={s} strokeWidth="1.5" />;
    case "step":
      return <polygon points="5,9 26,9 32,18 26,27 5,27 11,18" fill={f} stroke={s} strokeWidth="1.5" />;
    case "tape":
      return (
        <path
          d="M5 10 Q11 6 18 10 T31 10 V26 Q24 30 18 26 T5 26 Z"
          fill={f}
          stroke={s}
          strokeWidth="1.5"
        />
      );
    case "delay":
      return <path d="M5 9 h16 a9 9 0 0 1 0 18 H5 Z" fill={f} stroke={s} strokeWidth="1.5" />;
    case "display":
      return <path d="M10 9 h16 Q32 18 26 27 H10 L4 18 Z" fill={f} stroke={s} strokeWidth="1.5" />;
    case "internalStorage":
      return (
        <>
          <rect x="5" y="7" width="26" height="22" fill={f} stroke={s} strokeWidth="1.5" />
          <line x1="11" y1="7" x2="11" y2="29" stroke={s} strokeWidth="1.2" />
          <line x1="5" y1="13" x2="31" y2="13" stroke={s} strokeWidth="1.2" />
        </>
      );
    case "dataStorage":
      return <path d="M10 8 h21 Q25 18 31 28 H10 Q4 18 10 8 Z" fill={f} stroke={s} strokeWidth="1.5" />;
    case "offPage":
      return <polygon points="6,6 30,6 30,22 18,31 6,22" fill={f} stroke={s} strokeWidth="1.5" />;
    case "orGate":
      return (
        <>
          <circle cx="18" cy="18" r="12" fill={f} stroke={s} strokeWidth="1.5" />
          <line x1="18" y1="6" x2="18" y2="30" stroke={s} strokeWidth="1.3" />
          <line x1="6" y1="18" x2="30" y2="18" stroke={s} strokeWidth="1.3" />
        </>
      );
    case "sumGate":
      return (
        <>
          <circle cx="18" cy="18" r="12" fill={f} stroke={s} strokeWidth="1.5" />
          <line x1="9.5" y1="9.5" x2="26.5" y2="26.5" stroke={s} strokeWidth="1.3" />
          <line x1="26.5" y1="9.5" x2="9.5" y2="26.5" stroke={s} strokeWidth="1.3" />
        </>
      );
    case "collate":
      return <polygon points="7,6 29,6 7,30 29,30" fill={f} stroke={s} strokeWidth="1.5" />;
    case "umlClass":
      return (
        <>
          <rect x="5" y="5" width="26" height="26" fill={f} stroke={s} strokeWidth="1.5" />
          <line x1="5" y1="13" x2="31" y2="13" stroke={s} strokeWidth="1.3" />
          <line x1="5" y1="22" x2="31" y2="22" stroke={s} strokeWidth="1.3" />
        </>
      );
    case "umlPackage":
      return (
        <path
          d="M5 11 V6 h11 v5 h15 v19 H5 Z M5 11 h11"
          fill={f}
          stroke={s}
          strokeWidth="1.5"
        />
      );
    case "umlComponent":
      return (
        <>
          <rect x="9" y="6" width="22" height="24" fill={f} stroke={s} strokeWidth="1.5" />
          <rect x="4" y="10" width="9" height="5" fill={f} stroke={s} strokeWidth="1.3" />
          <rect x="4" y="21" width="9" height="5" fill={f} stroke={s} strokeWidth="1.3" />
        </>
      );
    case "umlInitial":
      return <circle cx="18" cy="18" r="10" fill="#1e293b" stroke="#1e293b" strokeWidth="1.5" />;
    case "umlFinal":
      return (
        <>
          <circle cx="18" cy="18" r="11" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
          <circle cx="18" cy="18" r="6" fill="#1e293b" />
        </>
      );
    case "umlLifeline":
      return (
        <>
          <rect x="6" y="5" width="24" height="10" fill={f} stroke={s} strokeWidth="1.5" />
          <line x1="18" y1="15" x2="18" y2="32" stroke={s} strokeWidth="1.5" strokeDasharray="3 2" />
        </>
      );
    case "weakEntity":
      return (
        <>
          <rect x="4" y="8" width="28" height="20" fill={f} stroke={s} strokeWidth="1.5" />
          <rect x="7" y="11" width="22" height="14" fill="none" stroke={s} strokeWidth="1.1" />
        </>
      );
    case "identRel":
      return (
        <>
          <polygon points="18,4 32,18 18,32 4,18" fill={f} stroke={s} strokeWidth="1.5" />
          <polygon points="18,8 28,18 18,28 8,18" fill="none" stroke={s} strokeWidth="1.1" />
        </>
      );
    case "serverRack":
      return (
        <>
          <rect x="8" y="4" width="20" height="28" rx="2" fill={f} stroke={s} strokeWidth="1.5" />
          <line x1="8" y1="13" x2="28" y2="13" stroke={s} strokeWidth="1.2" />
          <line x1="8" y1="22" x2="28" y2="22" stroke={s} strokeWidth="1.2" />
          <circle cx="12" cy="8.5" r="1.5" fill={s} />
          <circle cx="12" cy="17.5" r="1.5" fill={s} />
          <circle cx="12" cy="26.5" r="1.5" fill={s} />
        </>
      );
    case "router":
      return (
        <>
          <circle cx="18" cy="18" r="12" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
          <path d="M11 18 h14 M18 11 v14" stroke="#0284c7" strokeWidth="1.5" />
        </>
      );
    case "firewall":
      return (
        <>
          <rect x="5" y="7" width="26" height="22" fill="#fee2e2" stroke="#dc2626" strokeWidth="1.5" />
          <path d="M5 14 h26 M5 21 h26 M18 7 v7 M12 14 v7 M24 14 v7 M18 21 v8" stroke="#dc2626" strokeWidth="1.1" />
        </>
      );
    case "loadBalancer":
      return (
        <>
          <rect x="5" y="7" width="26" height="22" rx="4" fill="#ede9fe" stroke="#7c3aed" strokeWidth="1.5" />
          <path d="M9 18 h8 l9 -6 M17 18 h9 M17 18 l9 6" stroke="#7c3aed" strokeWidth="1.4" fill="none" />
        </>
      );
    case "browser":
      return (
        <>
          <rect x="4" y="7" width="28" height="22" rx="3" fill={f} stroke={s} strokeWidth="1.5" />
          <line x1="4" y1="13" x2="32" y2="13" stroke={s} strokeWidth="1.2" />
          <circle cx="8" cy="10" r="1" fill={s} />
          <circle cx="11.5" cy="10" r="1" fill={s} />
        </>
      );
    case "mobile":
      return (
        <>
          <rect x="10" y="4" width="16" height="28" rx="3" fill={f} stroke={s} strokeWidth="1.5" />
          <rect x="12" y="8" width="12" height="18" fill="none" stroke={s} strokeWidth="1.1" />
          <circle cx="18" cy="29" r="1.2" fill={s} />
        </>
      );
    case "bpmnGateway":
      return (
        <>
          <polygon points="18,4 32,18 18,32 4,18" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.5" />
          <path d="M13 13 L23 23 M23 13 L13 23" stroke="#ca8a04" strokeWidth="1.8" />
        </>
      );
    case "bpmnEnd":
      return <circle cx="18" cy="18" r="11" fill="#fee2e2" stroke="#dc2626" strokeWidth="2.8" />;
    case "k8sPod":
      return (
        <polygon
          points="18,4 29,9 32,21 24,31 12,31 4,21 7,9"
          fill="#326ce5"
          stroke="#1d4ed8"
          strokeWidth="1.5"
        />
      );
    default:
      return <rect x="4" y="8" width="28" height="20" fill={f} stroke={s} strokeWidth="1.5" />;
  }
}

type Props = {
  onPickShape: (shape: ShapeDef) => void;
  onAddSelectedToScratchpad?: () => ShapeDef | null;
  onClose?: () => void;
  className?: string;
};

const SCRATCHPAD_KEY = "vigodesk.diagram.scratchpad";
const ENABLED_LIBS_KEY = "vigodesk.diagram.enabledLibs";

function loadScratchpad(): ShapeDef[] {
  try {
    const raw = localStorage.getItem(SCRATCHPAD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ShapeDef[];
    return Array.isArray(parsed) ? parsed.slice(0, 24) : [];
  } catch {
    return [];
  }
}

function loadEnabledLibs(): Set<string> {
  try {
    const raw = localStorage.getItem(ENABLED_LIBS_KEY);
    if (!raw) return new Set(DEFAULT_CATEGORY_IDS);
    const arr = JSON.parse(raw) as string[];
    return Array.isArray(arr) && arr.length ? new Set(arr) : new Set(DEFAULT_CATEGORY_IDS);
  } catch {
    return new Set(DEFAULT_CATEGORY_IDS);
  }
}

export function ShapePanel({
  onPickShape,
  onAddSelectedToScratchpad,
  onClose,
  className,
}: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({
    scratchpad: true,
    general: true,
    flowchart: true,
  });
  const [enabled, setEnabled] = useState<Set<string>>(() => loadEnabledLibs());
  const [moreOpen, setMoreOpen] = useState(false);
  const [showNames, setShowNames] = useState(false);
  const [scratchpad, setScratchpad] = useState<ShapeDef[]>(() => loadScratchpad());
  const [hoverPreview, setHoverPreview] = useState<{
    shape: ShapeDef;
    top: number;
    left: number;
  } | null>(null);

  const persistScratchpad = (next: ShapeDef[]) => {
    setScratchpad(next);
    try {
      localStorage.setItem(SCRATCHPAD_KEY, JSON.stringify(next.slice(0, 24)));
    } catch {
      /* ignore quota */
    }
  };

  const persistEnabled = (next: Set<string>) => {
    setEnabled(next);
    try {
      localStorage.setItem(ENABLED_LIBS_KEY, JSON.stringify(Array.from(next)));
    } catch {
      /* ignore */
    }
  };

  const { enabledMatches, unenabledMatches } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const mapped = SHAPE_CATEGORIES.map((cat) => ({
      ...cat,
      shapes: cat.shapes.filter(
        (s) =>
          !q ||
          s.label.toLowerCase().includes(q) ||
          s.shape.toLowerCase().includes(q) ||
          cat.label.toLowerCase().includes(q)
      ),
    }));
    if (!q) {
      return {
        enabledMatches: mapped.filter((c) => enabled.has(c.id)),
        unenabledMatches: [] as typeof mapped,
      };
    }
    return {
      enabledMatches: mapped.filter((c) => enabled.has(c.id) && c.shapes.length > 0),
      unenabledMatches: mapped.filter((c) => !enabled.has(c.id) && c.shapes.length > 0),
    };
  }, [query, enabled]);

  const toggleCat = (id: string) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  const showPreview = (e: React.MouseEvent<HTMLButtonElement>, shape: ShapeDef) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoverPreview({
      shape,
      top: Math.min(window.innerHeight - 150, Math.max(56, rect.top - 10)),
      left: rect.right + 10,
    });
  };

  const renderShapeTile = (shape: ShapeDef, onCtxRemove?: () => void) => (
    <button
      key={shape.id}
      type="button"
      title={shape.label}
      draggable
      onDragStart={(e) => {
        setHoverPreview(null);
        e.dataTransfer.setData("application/x-diagram-shape", JSON.stringify(shape));
        e.dataTransfer.effectAllowed = "copy";
      }}
      onMouseEnter={(e) => showPreview(e, shape)}
      onMouseLeave={() => setHoverPreview(null)}
      onClick={() => {
        setHoverPreview(null);
        onPickShape(shape);
      }}
      onContextMenu={
        onCtxRemove
          ? (e) => {
              e.preventDefault();
              onCtxRemove();
            }
          : undefined
      }
      className="flex flex-col items-center gap-0.5 rounded border border-transparent p-1 transition hover:border-[#93c5fd] hover:bg-white"
    >
      <svg viewBox="0 0 36 36" className="size-8">
        <ShapeThumb
          preview={shape.preview}
          fill={shape.defaultStyle?.fillColor}
          stroke={shape.defaultStyle?.strokeColor}
        />
      </svg>
      {showNames ? (
        <span className="max-w-full truncate text-[9px] text-[#64748b]">{shape.label}</span>
      ) : null}
    </button>
  );

  return (
    <aside
      className={cn(
        "relative flex h-full w-[224px] shrink-0 flex-col border-r border-[#cfd8e3] bg-[#f5f7fa]",
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-[#e2e8f0] px-2.5 py-1.5">
        <span className="text-[11px] font-semibold text-[#334155]">Shapes</span>
        {onClose ? (
          <button
            type="button"
            className="rounded p-0.5 text-[#64748b] hover:bg-[#e2e8f0] hover:text-[#0f172a]"
            onClick={onClose}
            title="Hide Shapes (Ctrl+Shift+K)"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>

      <div className="border-b border-[#cfd8e3] p-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search shapes"
            className="h-7 rounded-md border-[#cfd8e3] bg-white pl-7 pr-6 text-xs"
          />
          {query ? (
            <button
              type="button"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#94a3b8] hover:text-[#334155]"
              onClick={() => setQuery("")}
              title="Clear search"
            >
              <X className="size-3" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {/* Scratchpad */}
        {!query.trim() ? (
          <div className="mb-1">
            <div className="flex items-center justify-between rounded px-1 py-0.5 hover:bg-[#e8eef5]">
              <button
                type="button"
                onClick={() => toggleCat("scratchpad")}
                className="flex flex-1 items-center gap-1 py-0.5 text-left text-[11px] font-semibold uppercase tracking-wide text-[#475569]"
              >
                {open.scratchpad ? (
                  <ChevronDown className="size-3" />
                ) : (
                  <ChevronRight className="size-3" />
                )}
                Scratchpad
              </button>
              <div className="flex items-center gap-0.5">
                {onAddSelectedToScratchpad ? (
                  <button
                    type="button"
                    className="rounded p-0.5 text-[#64748b] hover:bg-white hover:text-[#0f172a]"
                    title="Add selected shape to scratchpad"
                    onClick={() => {
                      const added = onAddSelectedToScratchpad();
                      if (added) {
                        persistScratchpad([
                          added,
                          ...scratchpad.filter(
                            (s) => s.shape !== added.shape || s.label !== added.label
                          ),
                        ]);
                      }
                    }}
                  >
                    <Plus className="size-3" />
                  </button>
                ) : null}
                {scratchpad.length > 0 ? (
                  <button
                    type="button"
                    className="rounded p-0.5 text-[#64748b] hover:bg-white hover:text-destructive"
                    title="Clear scratchpad"
                    onClick={() => persistScratchpad([])}
                  >
                    <Trash2 className="size-3" />
                  </button>
                ) : null}
              </div>
            </div>
            {open.scratchpad && (
              <div
                className="min-h-[44px] rounded border border-dashed border-[#cbd5e1] bg-white/70 p-1"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  try {
                    const raw = e.dataTransfer.getData("application/x-diagram-shape");
                    if (!raw) return;
                    const shape = JSON.parse(raw) as ShapeDef;
                    persistScratchpad([
                      { ...shape, id: `scratch-${crypto.randomUUID()}` },
                      ...scratchpad.filter(
                        (s) => s.shape !== shape.shape || s.label !== shape.label
                      ),
                    ]);
                  } catch {
                    /* ignore */
                  }
                }}
              >
                {!scratchpad.length ? (
                  <p className="px-1 py-2 text-center text-[10px] text-muted-foreground">
                    Drag elements here
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-0.5">
                    {scratchpad.map((shape) =>
                      renderShapeTile(shape, () =>
                        persistScratchpad(scratchpad.filter((s) => s.id !== shape.id))
                      )
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}

        {/* Enabled matching libraries */}
        {enabledMatches.map((cat) => {
          const isOpen = query.trim() ? true : (open[cat.id] ?? Boolean(cat.defaultOpen));
          return (
            <div key={cat.id} className="mb-1">
              <button
                type="button"
                onClick={() => toggleCat(cat.id)}
                className="flex w-full items-center gap-1 rounded px-1.5 py-1 text-left text-[11px] font-semibold uppercase tracking-wide text-[#475569] hover:bg-[#e8eef5]"
              >
                {isOpen ? (
                  <ChevronDown className="size-3 shrink-0" />
                ) : (
                  <ChevronRight className="size-3 shrink-0" />
                )}
                <span className="truncate">{cat.label}</span>
              </button>
              {isOpen && (
                <div className="grid grid-cols-4 gap-0.5 p-1">
                  {cat.shapes.map((shape) => renderShapeTile(shape))}
                </div>
              )}
            </div>
          );
        })}

        {/* Search results from unenabled libraries (draw.io "+ Library" behavior) */}
        {query.trim() && unenabledMatches.length > 0 ? (
          <div className="mt-2 border-t border-[#e2e8f0] pt-2">
            <p className="px-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wide text-[#94a3b8]">
              More Results
            </p>
            {unenabledMatches.map((cat) => {
              const expanded = open[`search-${cat.id}`] ?? false;
              return (
                <div key={cat.id} className="mb-1">
                  <button
                    type="button"
                    onClick={() => toggleCat(`search-${cat.id}`)}
                    className="flex w-full items-center justify-between rounded px-1.5 py-1 text-left text-[11px] font-medium text-[#2563eb] hover:bg-[#eff6ff]"
                  >
                    <span className="truncate">+ {cat.label}</span>
                    <span className="text-[10px] text-[#94a3b8]">{cat.shapes.length}</span>
                  </button>
                  {expanded && (
                    <div className="grid grid-cols-4 gap-0.5 p-1">
                      {cat.shapes.map((shape) => renderShapeTile(shape))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}

        {query.trim() && !enabledMatches.length && !unenabledMatches.length ? (
          <p className="px-2 py-4 text-center text-xs text-[#94a3b8]">No matching shapes</p>
        ) : null}
      </div>

      <div className="border-t border-[#cfd8e3] p-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 w-full justify-between rounded-md bg-white text-xs font-medium text-[#334155]"
          onClick={() => setMoreOpen(true)}
        >
          <span className="flex items-center gap-1.5">
            <Layers className="size-3.5 text-[#64748b]" />
            Libraries
          </span>
          <ChevronRight className="size-3.5 text-[#94a3b8]" />
        </Button>
      </div>

      {hoverPreview ? (
        <div
          className="pointer-events-none fixed z-[140] flex w-36 flex-col items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white p-3 shadow-xl"
          style={{ left: hoverPreview.left, top: hoverPreview.top }}
        >
          <svg viewBox="0 0 36 36" className="size-16">
            <ShapeThumb
              preview={hoverPreview.shape.preview}
              fill={hoverPreview.shape.defaultStyle?.fillColor}
              stroke={hoverPreview.shape.defaultStyle?.strokeColor}
            />
          </svg>
          <p className="text-center text-xs font-medium text-[#0f172a]">
            {hoverPreview.shape.label}
          </p>
          <p className="text-[10px] text-[#94a3b8]">
            {hoverPreview.shape.w ?? 120} × {hoverPreview.shape.h ?? 60} pt
          </p>
        </div>
      ) : null}

      <LibrariesModal
        open={moreOpen}
        enabled={enabled}
        showNames={showNames}
        onToggleShowNames={setShowNames}
        onApply={persistEnabled}
        onClose={() => setMoreOpen(false)}
      />
    </aside>
  );
}
