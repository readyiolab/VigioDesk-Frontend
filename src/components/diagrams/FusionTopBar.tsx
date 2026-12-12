import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronRight,
  Command,
  Hand,
  Layers,
  LayoutGrid,
  MoreHorizontal,
  MousePointer2,
  PanelLeft,
  PanelRight,
  PenTool,
  Plus,
  Redo2,
  Search,
  Share2,
  Sparkles,
  Square,
  StickyNote,
  Table2,
  Tag,
  Database,
  Type,
  Undo2,
  Waypoints,
  Moon,
  Sun,
  Monitor,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DiagramSettings } from "@/lib/diagram/model";
import { useDiagramToolsOptional } from "./DiagramToolsContext";
import { TablePicker } from "./TablePicker";
import type { FormatTab } from "./FormatPanel";

export type MenuItemDef =
  | {
      type: "item";
      label: string;
      shortcut?: string;
      disabled?: boolean;
      checked?: boolean;
      onClick?: () => void;
    }
  | { type: "submenu"; label: string; items: MenuItemDef[] }
  | { type: "sep" };

type Props = {
  title: string;
  onTitleChange: (next: string) => void;
  onConfirmLeave: () => boolean;
  dirty: boolean;
  saving: boolean;
  savedFlash: boolean;
  onSave: () => void;
  diagramId: string | null;
  fileItems: MenuItemDef[];
  editItems: MenuItemDef[];
  viewItems: MenuItemDef[];
  arrangeItems: MenuItemDef[];
  pageItems: MenuItemDef[];
  helpItems: MenuItemDef[];
  settings: DiagramSettings;
  onSettingsChange: (patch: Partial<DiagramSettings>) => void;
  shapesOpen: boolean;
  formatOpen: boolean;
  onToggleShapes: () => void;
  onToggleFormat: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onInsertQuickShape: (shape: string) => void;
  onInsertTable: (rows: number, cols: number) => void;
  onInsertContainer: () => void;
  onInsertTemplate: () => void;
  onInsertTextOutline: () => void;
  onInsertMermaid: () => void;
  onInsertCsv: () => void;
  onOpenAi: () => void;
  onOpenSearchPalette: () => void;
  onOpenShare: () => void;
  onOpenExport: () => void;
  onTogglePresent: () => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  onFitWindow: () => void;
  onResetView: () => void;
};

export function FusionTopBar({
  title,
  onTitleChange,
  onConfirmLeave,
  dirty,
  saving,
  savedFlash,
  onSave,
  diagramId,
  fileItems,
  editItems,
  viewItems,
  arrangeItems,
  pageItems,
  helpItems,
  settings,
  onSettingsChange,
  shapesOpen,
  formatOpen,
  onToggleShapes,
  onToggleFormat,
  onUndo,
  onRedo,
  onInsertQuickShape,
  onInsertTable,
  onInsertContainer,
  onInsertTemplate,
  onInsertTextOutline,
  onInsertMermaid,
  onInsertCsv,
  onOpenAi,
  onOpenSearchPalette,
  onOpenShare,
  onOpenExport,
  onTogglePresent,
  zoom,
  onZoomChange,
  onFitWindow,
  onResetView,
}: Props) {
  const tools = useDiagramToolsOptional();
  const [openMenu, setOpenMenu] = useState<"file" | "insert" | "more" | "share" | null>(null);
  const [moreSub, setMoreSub] = useState<string | null>(null);
  const [tableSubOpen, setTableSubOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpenMenu(null);
        setMoreSub(null);
        setTableSubOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const activeTool = tools?.activeTool ?? "select";
  const saveLabel = saving ? "Saving…" : dirty ? "Unsaved" : savedFlash ? "Saved" : "Saved";
  const appearance = settings.appearance ?? "light";

  return (
    <header
      ref={rootRef}
      className="relative z-[60] flex h-11 shrink-0 items-center gap-2 border-b border-[#cfd8e3] bg-[#f8fafc] px-2.5"
    >
      {/* Left: Logo + File + Title + Shapes + Undo/Redo */}
      <div className="flex min-w-0 items-center gap-1">
        <Link
          to="/diagrams/studio"
          className="flex size-7 shrink-0 items-center justify-center rounded-md bg-[#f08705] text-xs font-bold text-white shadow-xs"
          title="My diagrams"
          onClick={(e) => {
            if (!onConfirmLeave()) e.preventDefault();
          }}
        >
          D
        </Link>

        <div className="relative">
          <button
            type="button"
            className={cn(
              "rounded-md px-2 py-1 text-xs font-medium text-[#334155] hover:bg-[#e2e8f0]",
              openMenu === "file" && "bg-[#e2e8f0]"
            )}
            onClick={() => setOpenMenu((m) => (m === "file" ? null : "file"))}
          >
            File
          </button>
          {openMenu === "file" ? (
            <DropdownPanel items={fileItems} onClose={() => setOpenMenu(null)} />
          ) : null}
        </div>

        <input
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          aria-label="Rename diagram"
          className="w-32 truncate rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs font-semibold text-[#0f172a] outline-none hover:border-[#cbd5e1] focus:border-[#3b82f6] focus:bg-white sm:w-44"
        />

        <div className="mx-0.5 h-4 w-px bg-[#cbd5e1]" />

        <button
          type="button"
          onClick={onToggleShapes}
          title="Shapes (Ctrl+Shift+K)"
          className={cn(
            "flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition",
            shapesOpen ? "bg-[#e0edff] text-[#1d4ed8]" : "text-[#475569] hover:bg-[#e2e8f0]"
          )}
        >
          <PanelLeft className="size-3.5" />
          <span className="hidden lg:inline">Shapes</span>
        </button>

        <button
          type="button"
          onClick={onUndo}
          title="Undo (Ctrl+Z)"
          className="flex size-7 items-center justify-center rounded-md text-[#475569] hover:bg-[#e2e8f0]"
        >
          <Undo2 className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          title="Redo (Ctrl+Y)"
          className="flex size-7 items-center justify-center rounded-md text-[#475569] hover:bg-[#e2e8f0]"
        >
          <Redo2 className="size-3.5" />
        </button>
      </div>

      {/* Center: Fusion Tools Pill */}
      <div className="mx-auto flex items-center gap-0.5 rounded-lg border border-[#cfd8e3] bg-white px-1 py-0.5 shadow-xs">
        <button
          type="button"
          title="Select (V)"
          onClick={() => tools?.setDrawingTool("select")}
          className={cn(
            "flex size-7 items-center justify-center rounded-md transition",
            activeTool === "select"
              ? "bg-[#e0edff] text-[#1d4ed8]"
              : "text-[#475569] hover:bg-[#f1f5f9]"
          )}
        >
          <MousePointer2 className="size-3.5" />
        </button>
        <button
          type="button"
          title="Interact / Pan (H)"
          onClick={() => tools?.setDrawingTool("pan")}
          className={cn(
            "flex size-7 items-center justify-center rounded-md transition",
            activeTool === "pan"
              ? "bg-[#e0edff] text-[#1d4ed8]"
              : "text-[#475569] hover:bg-[#f1f5f9]"
          )}
        >
          <Hand className="size-3.5" />
        </button>
        <button
          type="button"
          title="Insert Rectangle (R)"
          onClick={() => {
            tools?.setDrawingTool("select");
            onInsertQuickShape("rectangle");
          }}
          className="flex size-7 items-center justify-center rounded-md text-[#475569] hover:bg-[#f1f5f9]"
        >
          <Square className="size-3.5" />
        </button>
        <button
          type="button"
          title="Connector (L)"
          onClick={() => tools?.setDrawingTool(activeTool === "connector" ? "select" : "connector")}
          className={cn(
            "flex size-7 items-center justify-center rounded-md transition",
            activeTool === "connector" || activeTool === "arrow"
              ? "bg-[#e0edff] text-[#1d4ed8]"
              : "text-[#475569] hover:bg-[#f1f5f9]"
          )}
        >
          <Waypoints className="size-3.5" />
        </button>
        <button
          type="button"
          title="Text (A / T)"
          onClick={() => {
            tools?.setDrawingTool("select");
            onInsertQuickShape("text");
          }}
          className="flex size-7 items-center justify-center rounded-md text-[#475569] hover:bg-[#f1f5f9]"
        >
          <Type className="size-3.5" />
        </button>

        <div className="relative">
          <button
            type="button"
            title="Insert"
            onClick={() => {
              setOpenMenu((m) => (m === "insert" ? null : "insert"));
              setTableSubOpen(false);
            }}
            className={cn(
              "flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-[#334155] hover:bg-[#f1f5f9]",
              openMenu === "insert" && "bg-[#e0edff] text-[#1d4ed8]"
            )}
          >
            <Plus className="size-3.5" />
            <span className="hidden md:inline">Insert</span>
          </button>

          {openMenu === "insert" ? (
            <div className="absolute left-0 top-full z-[90] mt-1.5 w-60 rounded-lg border border-[#cfd8e3] bg-white py-1.5 shadow-xl">
              <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#94a3b8]">
                Add
              </p>
              <button
                type="button"
                className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-[#eff6ff]"
                onClick={() => {
                  onInsertQuickShape("stickyNote");
                  setOpenMenu(null);
                }}
              >
                <span className="flex items-center gap-2">
                  <StickyNote className="size-3.5 text-[#eab308]" />
                  Sticky note
                </span>
                <span className="text-[10px] text-[#94a3b8]">S</span>
              </button>
              <button
                type="button"
                className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-[#eff6ff]"
                onClick={() => {
                  tools?.setDrawingTool("pen");
                  setOpenMenu(null);
                }}
              >
                <span className="flex items-center gap-2">
                  <PenTool className="size-3.5 text-[#475569]" />
                  Draw (Freehand)
                </span>
                <span className="text-[10px] text-[#94a3b8]">X</span>
              </button>
              <div
                className="relative"
                onMouseEnter={() => setTableSubOpen(true)}
                onMouseLeave={() => setTableSubOpen(false)}
              >
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-[#eff6ff]"
                >
                  <span className="flex items-center gap-2">
                    <Table2 className="size-3.5 text-[#475569]" />
                    Table
                  </span>
                  <ChevronRight className="size-3.5 text-[#94a3b8]" />
                </button>
                {tableSubOpen ? (
                  <div className="absolute left-full top-0 ml-0.5 rounded-lg border border-[#cfd8e3] bg-white p-1 shadow-xl">
                    <TablePicker
                      onPick={(r, c) => {
                        onInsertTable(r, c);
                        setOpenMenu(null);
                        setTableSubOpen(false);
                      }}
                    />
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs hover:bg-[#eff6ff]"
                onClick={() => {
                  onInsertContainer();
                  setOpenMenu(null);
                }}
              >
                <LayoutGrid className="size-3.5 text-[#475569]" />
                Container / Swimlane
              </button>

              <div className="my-1.5 border-t border-[#e2e8f0]" />
              <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#94a3b8]">
                Create from
              </p>
              <button
                type="button"
                className="flex w-full flex-col px-3 py-1.5 text-left hover:bg-[#eff6ff]"
                onClick={() => {
                  onInsertTemplate();
                  setOpenMenu(null);
                }}
              >
                <span className="text-xs font-medium text-[#0f172a]">Template…</span>
                <span className="text-[10px] text-[#64748b]">Flowcharts, UML, Cloud, Wireframes</span>
              </button>
              <button
                type="button"
                className="flex w-full flex-col px-3 py-1.5 text-left hover:bg-[#eff6ff]"
                onClick={() => {
                  onInsertTextOutline();
                  setOpenMenu(null);
                }}
              >
                <span className="text-xs font-medium text-[#0f172a]">Text or outline…</span>
                <span className="text-[10px] text-[#64748b]">Paste a list, get a tree or flow</span>
              </button>
              <button
                type="button"
                className="flex w-full flex-col px-3 py-1.5 text-left hover:bg-[#eff6ff]"
                onClick={() => {
                  onInsertMermaid();
                  setOpenMenu(null);
                }}
              >
                <span className="text-xs font-medium text-[#0f172a]">Mermaid…</span>
                <span className="text-[10px] text-[#64748b]">Code to diagram</span>
              </button>
              <button
                type="button"
                className="flex w-full flex-col px-3 py-1.5 text-left hover:bg-[#eff6ff]"
                onClick={() => {
                  onInsertCsv();
                  setOpenMenu(null);
                }}
              >
                <span className="text-xs font-medium text-[#0f172a]">Spreadsheet (CSV)…</span>
                <span className="text-[10px] text-[#64748b]">Rows become shapes</span>
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-[#1d4ed8] hover:bg-[#eff6ff]"
                onClick={() => {
                  onOpenAi();
                  setOpenMenu(null);
                }}
              >
                <Sparkles className="size-3.5" />
                Generate with AI…
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Right: Search (/), Format, More, Save, Share */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onOpenSearchPalette}
          title="Search actions and settings (/)"
          className="flex h-7 items-center gap-1.5 rounded-md border border-[#cfd8e3] bg-white px-2 text-xs text-[#64748b] hover:border-[#93c5fd] hover:text-[#0f172a]"
        >
          <Search className="size-3.5" />
          <span className="hidden xl:inline">Search</span>
          <kbd className="hidden rounded bg-[#f1f5f9] px-1 text-[10px] text-[#94a3b8] xl:inline">
            /
          </kbd>
        </button>

        <button
          type="button"
          onClick={onToggleFormat}
          title="Format (Ctrl+Shift+P)"
          className={cn(
            "flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition",
            formatOpen ? "bg-[#e0edff] text-[#1d4ed8]" : "text-[#475569] hover:bg-[#e2e8f0]"
          )}
        >
          <PanelRight className="size-3.5" />
          <span className="hidden lg:inline">Format</span>
        </button>

        {/* More Menu (draw.io Fusion More) */}
        <div className="relative">
          <button
            type="button"
            title="More"
            onClick={() => {
              setOpenMenu((m) => (m === "more" ? null : "more"));
              setMoreSub(null);
            }}
            className={cn(
              "flex size-7 items-center justify-center rounded-md text-[#475569] hover:bg-[#e2e8f0]",
              openMenu === "more" && "bg-[#e2e8f0]"
            )}
          >
            <MoreHorizontal className="size-4" />
          </button>

          {openMenu === "more" ? (
            <div className="absolute right-0 top-full z-[90] mt-1 w-60 rounded-lg border border-[#cfd8e3] bg-white py-1.5 shadow-xl">
              {/* Appearance segmented row */}
              <div className="px-2.5 pb-1.5">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#94a3b8]">
                  Appearance
                </p>
                <div className="grid grid-cols-3 gap-1 rounded-md bg-[#f1f5f9] p-0.5">
                  {(
                    [
                      ["light", "Light", Sun],
                      ["dark", "Dark", Moon],
                      ["automatic", "Auto", Monitor],
                    ] as const
                  ).map(([id, lbl, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSettingsChange({ appearance: id })}
                      className={cn(
                        "flex items-center justify-center gap-1 rounded py-1 text-[11px]",
                        appearance === id
                          ? "bg-white font-semibold text-[#0f172a] shadow-xs"
                          : "text-[#64748b] hover:text-[#0f172a]"
                      )}
                    >
                      <Icon className="size-3" />
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="my-1 border-t border-[#e2e8f0]" />

              <CheckRow
                label="Shapes"
                shortcut="Ctrl+Shift+K"
                checked={shapesOpen}
                onClick={() => {
                  onToggleShapes();
                  setOpenMenu(null);
                }}
              />
              <CheckRow
                label="Format"
                shortcut="Ctrl+Shift+P"
                checked={formatOpen}
                onClick={() => {
                  onToggleFormat();
                  setOpenMenu(null);
                }}
              />
              <CheckRow
                label="Tool rail"
                checked={Boolean(settings.showToolRail)}
                onClick={() => {
                  onSettingsChange({ showToolRail: !settings.showToolRail });
                  setOpenMenu(null);
                }}
              />
              <CheckRow
                label="Ruler"
                checked={Boolean(settings.ruler)}
                onClick={() => {
                  onSettingsChange({ ruler: !settings.ruler });
                  setOpenMenu(null);
                }}
              />

              <div className="my-1 border-t border-[#e2e8f0]" />

              <SubMenuTrigger
                label={`Zoom (${Math.round(zoom * 100)}%)`}
                open={moreSub === "zoom"}
                onHover={() => setMoreSub("zoom")}
              >
                <div className="w-44 rounded-lg border border-[#cfd8e3] bg-white py-1 shadow-xl">
                  <button
                    type="button"
                    className="flex w-full justify-between px-3 py-1.5 text-left text-xs hover:bg-[#eff6ff]"
                    onClick={() => {
                      onResetView();
                      setOpenMenu(null);
                    }}
                  >
                    <span>Reset view</span>
                    <span className="text-[10px] text-[#94a3b8]">Home</span>
                  </button>
                  <button
                    type="button"
                    className="flex w-full justify-between px-3 py-1.5 text-left text-xs hover:bg-[#eff6ff]"
                    onClick={() => {
                      onFitWindow();
                      setOpenMenu(null);
                    }}
                  >
                    <span>Fit window</span>
                    <span className="text-[10px] text-[#94a3b8]">Ctrl+Shift+H</span>
                  </button>
                  <div className="my-1 border-t border-[#e2e8f0]" />
                  {[25, 50, 75, 100, 125, 150, 200, 300].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      className="flex w-full px-3 py-1 text-left text-xs hover:bg-[#eff6ff]"
                      onClick={() => {
                        onZoomChange(pct / 100);
                        setOpenMenu(null);
                      }}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </SubMenuTrigger>

              <SubMenuTrigger
                label="Edit"
                open={moreSub === "edit"}
                onHover={() => setMoreSub("edit")}
              >
                <DropdownPanel items={editItems} inline onClose={() => setOpenMenu(null)} />
              </SubMenuTrigger>

              <SubMenuTrigger
                label="View"
                open={moreSub === "view"}
                onHover={() => setMoreSub("view")}
              >
                <DropdownPanel items={viewItems} inline onClose={() => setOpenMenu(null)} />
              </SubMenuTrigger>

              <SubMenuTrigger
                label="Arrange"
                open={moreSub === "arrange"}
                onHover={() => setMoreSub("arrange")}
              >
                <DropdownPanel items={arrangeItems} inline onClose={() => setOpenMenu(null)} />
              </SubMenuTrigger>

              <SubMenuTrigger
                label="Pages"
                open={moreSub === "pages"}
                onHover={() => setMoreSub("pages")}
              >
                <DropdownPanel items={pageItems} inline onClose={() => setOpenMenu(null)} />
              </SubMenuTrigger>

              <SubMenuTrigger
                label="Help"
                open={moreSub === "help"}
                onHover={() => setMoreSub("help")}
              >
                <DropdownPanel items={helpItems} inline onClose={() => setOpenMenu(null)} />
              </SubMenuTrigger>

              <div className="my-1 border-t border-[#e2e8f0]" />
              <button
                type="button"
                className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs font-medium text-[#1d4ed8] hover:bg-[#eff6ff]"
                onClick={() => {
                  onSettingsChange({ uiMode: "classic" });
                  setOpenMenu(null);
                }}
              >
                <span>Switch to Classic UI</span>
                <Command className="size-3.5" />
              </button>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => {
            if (dirty && !saving) onSave();
          }}
          disabled={saving}
          className={cn(
            "rounded-md border px-2 py-1 text-[11px] font-medium",
            dirty
              ? "border-[#fcd34d] bg-[#fffbeb] text-[#92400e] hover:bg-[#fef3c7]"
              : "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]"
          )}
        >
          {saveLabel}
        </button>

        {/* Share dropdown */}
        <div className="relative">
          <Button
            size="sm"
            className="h-7 gap-1 rounded-md bg-[#2563eb] px-2.5 text-xs hover:bg-[#1d4ed8]"
            onClick={() => setOpenMenu((m) => (m === "share" ? null : "share"))}
          >
            <Share2 className="size-3.5" />
            Share
          </Button>
          {openMenu === "share" ? (
            <div className="absolute right-0 top-full z-[90] mt-1 w-56 rounded-lg border border-[#cfd8e3] bg-white py-1.5 shadow-xl">
              <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#94a3b8]">
                Share
              </p>
              <button
                type="button"
                disabled={!diagramId}
                className="flex w-full flex-col px-3 py-1.5 text-left hover:bg-[#eff6ff] disabled:opacity-40"
                onClick={() => {
                  onOpenShare();
                  setOpenMenu(null);
                }}
              >
                <span className="text-xs font-medium text-[#0f172a]">Share link…</span>
                <span className="text-[10px] text-[#64748b]">Invite people to view or edit</span>
              </button>
              <button
                type="button"
                className="flex w-full flex-col px-3 py-1.5 text-left hover:bg-[#eff6ff]"
                onClick={() => {
                  onOpenExport();
                  setOpenMenu(null);
                }}
              >
                <span className="text-xs font-medium text-[#0f172a]">Export…</span>
                <span className="text-[10px] text-[#64748b]">PNG, PDF, SVG, XML, HTML…</span>
              </button>
              <div className="my-1 border-t border-[#e2e8f0]" />
              <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#94a3b8]">
                Present
              </p>
              <button
                type="button"
                className="flex w-full flex-col px-3 py-1.5 text-left hover:bg-[#eff6ff]"
                onClick={() => {
                  onTogglePresent();
                  setOpenMenu(null);
                }}
              >
                <span className="text-xs font-medium text-[#0f172a]">Presentation mode…</span>
                <span className="text-[10px] text-[#64748b]">Step through flow connections</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}

/** Optional right-edge vertical Tool Rail (draw.io More -> Tool rail). */
export function FusionRightToolRail({
  onSelectPanel,
  onOpenFind,
  onOpenAi,
  onOpenShortcuts,
  onToggleAppearance,
}: {
  onSelectPanel: (tab: FormatTab) => void;
  onOpenFind: () => void;
  onOpenAi: () => void;
  onOpenShortcuts: () => void;
  onToggleAppearance: () => void;
}) {
  const btns: { label: string; icon: React.ComponentType<{ className?: string }>; onClick: () => void }[] = [
    { label: "Format", icon: PanelRight, onClick: () => onSelectPanel("diagram") },
    { label: "Arrange my diagram", icon: LayoutGrid, onClick: () => onSelectPanel("arrange-diagram") },
    { label: "Find / Replace", icon: Search, onClick: onOpenFind },
    { label: "Layers", icon: Layers, onClick: () => onSelectPanel("elements") },
    { label: "Tags", icon: Tag, onClick: () => onSelectPanel("tags") },
    { label: "Data", icon: Database, onClick: () => onSelectPanel("data") },
    { label: "Generate AI", icon: Sparkles, onClick: onOpenAi },
    { label: "Toggle Dark/Light", icon: Moon, onClick: onToggleAppearance },
    { label: "Keyboard Shortcuts", icon: HelpCircle, onClick: onOpenShortcuts },
  ];

  return (
    <div className="flex w-10 shrink-0 flex-col items-center gap-1 border-l border-[#cfd8e3] bg-[#f8fafc] py-2">
      {btns.map((b) => (
        <button
          key={b.label}
          type="button"
          title={b.label}
          onClick={b.onClick}
          className="flex size-8 items-center justify-center rounded-md text-[#475569] hover:bg-[#e2e8f0] hover:text-[#0f172a]"
        >
          <b.icon className="size-4" />
        </button>
      ))}
    </div>
  );
}

function CheckRow({
  label,
  shortcut,
  checked,
  onClick,
}: {
  label: string;
  shortcut?: string;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-[#eff6ff]"
    >
      <span className="flex items-center gap-2">
        <span className="inline-block w-3 text-center font-bold text-[#2563eb]">
          {checked ? "✓" : ""}
        </span>
        {label}
      </span>
      {shortcut ? <span className="text-[10px] text-[#94a3b8]">{shortcut}</span> : null}
    </button>
  );
}

function SubMenuTrigger({
  label,
  open,
  onHover,
  children,
}: {
  label: string;
  open: boolean;
  onHover: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative" onMouseEnter={onHover}>
      <button
        type="button"
        className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-[#eff6ff]"
      >
        <span>{label}</span>
        <ChevronRight className="size-3.5 text-[#94a3b8]" />
      </button>
      {open ? (
        <div className="absolute right-full top-0 z-[100] mr-0.5">{children}</div>
      ) : null}
    </div>
  );
}

function DropdownPanel({
  items,
  onClose,
  inline = false,
}: {
  items: MenuItemDef[];
  onClose: () => void;
  inline?: boolean;
}) {
  const [subIdx, setSubIdx] = useState<number | null>(null);
  return (
    <div
      className={cn(
        "max-h-[75vh] min-w-[230px] overflow-y-auto rounded-lg border border-[#cfd8e3] bg-white py-1 shadow-xl",
        !inline && "absolute left-0 top-full z-[90] mt-1"
      )}
    >
      {items.map((item, i) => {
        if (item.type === "sep") {
          return <div key={`sep-${i}`} className="my-1 border-t border-[#e2e8f0]" />;
        }
        if (item.type === "submenu") {
          return (
            <div
              key={item.label}
              className="relative"
              onMouseEnter={() => setSubIdx(i)}
              onMouseLeave={() => setSubIdx(null)}
            >
              <button
                type="button"
                className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-[#eff6ff]"
              >
                <span>{item.label}</span>
                <ChevronRight className="size-3.5 text-[#94a3b8]" />
              </button>
              {subIdx === i ? (
                <div className="fixed z-[110]" style={{ transform: "translate(226px, -28px)" }}>
                  <DropdownPanel items={item.items} inline onClose={onClose} />
                </div>
              ) : null}
            </div>
          );
        }
        return (
          <button
            key={item.label}
            type="button"
            disabled={item.disabled}
            className="flex w-full items-center justify-between gap-5 px-3 py-1.5 text-left text-xs hover:bg-[#eff6ff] disabled:opacity-40"
            onClick={() => {
              item.onClick?.();
              onClose();
            }}
          >
            <span className="flex items-center gap-2">
              {item.checked !== undefined ? (
                <span className="inline-block w-3 text-center font-bold text-[#2563eb]">
                  {item.checked ? "✓" : ""}
                </span>
              ) : null}
              {item.label}
            </span>
            {item.shortcut ? <span className="text-[10px] text-[#94a3b8]">{item.shortcut}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
