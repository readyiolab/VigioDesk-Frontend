import { useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpToLine,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FlipHorizontal2,
  FlipVertical2,
  Lock,
  LockOpen,
  RotateCw,
  X,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PAPER_SIZES, type DiagramPage, type DiagramSettings, type PaperKey } from "@/lib/diagram/model";
import {
  CLASSIC_COLOR_PALETTES,
  DIAGRAM_STYLE_THEMES,
  QUICK_STYLE_PAGES,
  THEMES,
} from "@/lib/diagram/themes";
import type { SelectionInfo } from "./DiagramCanvas";
import { LayersPanel } from "./LayersPanel";
import { TagsPanel } from "./TagsPanel";
import { DataPanel } from "./DataPanel";
import { ArrangeDiagramPanel } from "./ArrangeDiagramPanel";
import { cn } from "@/lib/utils";
import type { CellStyle } from "@maxgraph/core";

export type FormatTab =
  | "diagram"
  | "style"
  | "arrange"
  | "elements"
  | "text"
  | "tags"
  | "data"
  | "arrange-diagram";

type Props = {
  settings: DiagramSettings;
  onSettingsChange: (patch: Partial<DiagramSettings>) => void;
  selection: SelectionInfo | null;
  onApplyStyle: (patch: Partial<CellStyle>) => void;
  onOpenPageSetup?: () => void;
  onThemeChange?: (themeId: string, opts?: { keepColors?: boolean }) => void;
  onApplyPalette?: (paletteId: string) => void;
  elementsPage?: DiagramPage;
  onSelectElement?: (nodeId: string) => void;
  onToggleElementLock?: (nodeId: string) => void;
  onToggleElementHidden?: (nodeId: string) => void;
  onAlign?: (dir: "left" | "center" | "right" | "top" | "middle" | "bottom") => void;
  onDistribute?: (axis: "h" | "v") => void;
  onBringToFront?: () => void;
  onSendToBack?: () => void;
  onBringForward?: () => void;
  onSendBackward?: () => void;
  onRotate90?: () => void;
  onFlipH?: () => void;
  onFlipV?: () => void;
  onAutosize?: () => void;
  onAutoRoute?: () => void;
  onClearWaypoints?: () => void;
  onReverseEdge?: () => void;
  onSetEdgeFloating?: (floating: boolean) => void;
  onGroup?: () => void;
  onUngroup?: () => void;
  onRemoveFromGroup?: () => void;
  onToggleLock?: () => void;
  onClearDefaultStyle?: () => void;
  onOpenEditStyle?: () => void;
  onLayout?: (kind: string) => void;
  onMagicCleanup?: () => void;
  selectionGeo?: { x: number; y: number; w: number; h: number; rotation: number } | null;
  onSetGeometry?: (x: number, y: number, w: number, h: number, rotation?: number) => void;
  selectionMeta?: {
    data: Record<string, string>;
    tooltip: string;
    link: string;
    tags: string[];
    label: string;
  } | null;
  onUpdateMeta?: (patch: {
    data?: Record<string, string>;
    tooltip?: string;
    link?: string;
    tags?: string[];
  }) => void;
  onSelectByTag?: (tag: string) => void;
  onToggleTagVisibility?: (tag: string, visible: boolean) => void;
  onAddLayer?: () => void;
  onRemoveLayer?: (layerId: string) => void;
  onRenameLayer?: (layerId: string, name: string) => void;
  onToggleLayerVisible?: (layerId: string) => void;
  onToggleLayerLocked?: (layerId: string) => void;
  onSelectLayer?: (layerId: string) => void;
  onClose?: () => void;
  tab?: FormatTab;
  onTabChange?: (tab: FormatTab) => void;
  className?: string;
};

type ConnectorRouting = "orthogonal" | "straight" | "elbow" | "curved" | "entityRelation";

function connectorRouting(style: Partial<CellStyle>): ConnectorRouting {
  if (style.curved) return "curved";
  const kind = String(style.edgeStyle ?? "");
  if (kind === "none") return "straight";
  if (kind.includes("elbow")) return "elbow";
  if (kind.includes("entityRelation")) return "entityRelation";
  return "orthogonal";
}

const FONT_FAMILIES = [
  "Helvetica",
  "Arial",
  "Inter",
  "Verdana",
  "Georgia",
  "Times New Roman",
  "Courier New",
  "Comic Sans MS",
];

export function FormatPanel({
  settings,
  onSettingsChange,
  selection,
  onApplyStyle,
  onOpenPageSetup,
  onThemeChange,
  onApplyPalette,
  elementsPage,
  onSelectElement,
  onToggleElementLock,
  onToggleElementHidden,
  onAlign,
  onDistribute,
  onBringToFront,
  onSendToBack,
  onBringForward,
  onSendBackward,
  onRotate90,
  onFlipH,
  onFlipV,
  onAutosize,
  onAutoRoute,
  onClearWaypoints,
  onReverseEdge,
  onSetEdgeFloating,
  onGroup,
  onUngroup,
  onRemoveFromGroup,
  onToggleLock,
  onClearDefaultStyle,
  onOpenEditStyle,
  onLayout,
  onMagicCleanup,
  selectionGeo,
  onSetGeometry,
  selectionMeta,
  onUpdateMeta,
  onSelectByTag,
  onToggleTagVisibility,
  onAddLayer,
  onRemoveLayer,
  onRenameLayer,
  onToggleLayerVisible,
  onToggleLayerLocked,
  onSelectLayer,
  onClose,
  tab,
  onTabChange,
  className,
}: Props) {
  const [quickPage, setQuickPage] = useState(0);
  const [emptySubTab, setEmptySubTab] = useState<"page" | "diagram">("page");
  const [keepColors, setKeepColors] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [constrainRatio, setConstrainRatio] = useState(false);

  const style = selection?.style ?? {};
  const styleRec = style as Record<string, unknown>;
  const selectedIds = (selection?.cells ?? [])
    .map((c) => c.getId())
    .filter(Boolean) as string[];
  const isFloating = styleRec.diagramFloating !== "0";
  const fontStyle = typeof style.fontStyle === "number" ? style.fontStyle : 0;
  const isBold = Boolean(fontStyle & 1);
  const isItalic = Boolean(fontStyle & 2);
  const isUnderline = Boolean(fontStyle & 4);
  const dashPattern: "solid" | "dashed" | "dotted" =
    styleRec.diagramDashPattern === "dotted"
      ? "dotted"
      : style.dashed
        ? "dashed"
        : "solid";

  const isSpecialMode =
    tab === "elements" || tab === "tags" || tab === "data" || tab === "arrange-diagram";

  const modeTitle =
    tab === "elements"
      ? "Layers"
      : tab === "tags"
        ? "Tags"
        : tab === "data"
          ? "Data"
          : tab === "arrange-diagram"
            ? "Arrange my diagram"
            : selection
              ? selection.isEdge
                ? "Connector"
                : "Shape"
              : "Page";

  const activeFormatTab: "diagram" | "style" | "text" | "arrange" =
    tab === "text" || tab === "style" || tab === "arrange"
      ? tab
      : selection
        ? "style"
        : "diagram";

  const hasFill = style.fillColor !== "none";
  const hasLine = style.strokeColor !== "none";

  return (
    <aside
      className={cn(
        "relative flex h-full w-[280px] shrink-0 flex-col border-l border-[#cfd8e3] bg-[#f5f7fa]",
        className
      )}
    >
      {/* Panel Header with draw.io mode switcher */}
      <div className="relative flex h-9 shrink-0 items-center justify-between border-b border-[#e2e8f0] bg-white px-2.5">
        <div className="relative">
          <button
            type="button"
            className="flex items-center gap-1 rounded px-1.5 py-1 text-xs font-semibold text-[#0f172a] hover:bg-[#f1f5f9]"
            onClick={() => setModeMenuOpen((v) => !v)}
          >
            {modeTitle}
            <ChevronDown className="size-3.5 text-[#64748b]" />
          </button>
          {modeMenuOpen ? (
            <div
              className="absolute left-0 top-full z-[90] mt-1 w-48 rounded-lg border border-[#cfd8e3] bg-white py-1 shadow-xl"
              onMouseLeave={() => setModeMenuOpen(false)}
            >
              {(
                [
                  { id: selection ? "style" : "diagram", label: "Format" },
                  { id: "arrange-diagram", label: "Arrange my diagram" },
                  { id: "elements", label: "Layers" },
                  { id: "tags", label: "Tags" },
                  { id: "data", label: "Data" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="flex w-full items-center px-3 py-1.5 text-left text-xs text-[#1e293b] hover:bg-[#eff6ff]"
                  onClick={() => {
                    onTabChange?.(m.id);
                    setModeMenuOpen(false);
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          {isSpecialMode ? (
            <button
              type="button"
              className="rounded px-1.5 py-0.5 text-[10px] font-medium text-[#2563eb] hover:bg-[#eff6ff]"
              onClick={() => onTabChange?.(selection ? "style" : "diagram")}
            >
              Back
            </button>
          ) : null}
          {onClose ? (
            <button
              type="button"
              className="rounded p-1 text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a]"
              onClick={onClose}
              title="Close Format (Ctrl+Shift+P)"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Special auxiliary panel modes */}
      {tab === "elements" ? (
        <div className="min-h-0 flex-1 overflow-hidden p-1">
          {elementsPage ? (
            <LayersPanel
              page={elementsPage}
              selectedIds={selectedIds}
              onSelect={(id) => onSelectElement?.(id)}
              onToggleLock={(id) => onToggleElementLock?.(id)}
              onToggleHidden={(id) => onToggleElementHidden?.(id)}
              onAddLayer={onAddLayer}
              onRemoveLayer={onRemoveLayer}
              onRenameLayer={onRenameLayer}
              onToggleLayerVisible={onToggleLayerVisible}
              onToggleLayerLocked={onToggleLayerLocked}
              onSelectLayer={onSelectLayer}
            />
          ) : (
            <p className="px-3 py-4 text-xs text-muted-foreground">No page loaded.</p>
          )}
        </div>
      ) : tab === "tags" ? (
        <div className="min-h-0 flex-1 overflow-hidden">
          {elementsPage ? (
            <TagsPanel
              page={elementsPage}
              selectedTags={selectionMeta?.tags ?? []}
              hasSelection={Boolean(selection?.cells.length)}
              onAddTagToSelection={(tag) => {
                const cur = selectionMeta?.tags ?? [];
                if (!cur.includes(tag)) onUpdateMeta?.({ tags: [...cur, tag] });
              }}
              onRemoveTagFromSelection={(tag) => {
                const cur = selectionMeta?.tags ?? [];
                onUpdateMeta?.({ tags: cur.filter((t) => t !== tag) });
              }}
              onSelectByTag={(tag) => onSelectByTag?.(tag)}
              onToggleTagVisibility={(tag, vis) => onToggleTagVisibility?.(tag, vis)}
            />
          ) : null}
        </div>
      ) : tab === "data" ? (
        <div className="min-h-0 flex-1 overflow-hidden">
          <DataPanel
            hasSelection={Boolean(selection?.cells.length)}
            label={selectionMeta?.label}
            data={selectionMeta?.data ?? {}}
            tooltip={selectionMeta?.tooltip}
            link={selectionMeta?.link}
            onUpdate={(patch) => onUpdateMeta?.(patch)}
            pageId={elementsPage?.id ?? "page-1"}
            pageName={elementsPage?.name ?? "Page-1"}
          />
        </div>
      ) : tab === "arrange-diagram" ? (
        <div className="min-h-0 flex-1 overflow-hidden">
          <ArrangeDiagramPanel
            onLayout={(k) => onLayout?.(k)}
            onMagicCleanup={() => onMagicCleanup?.()}
            onAutoRoute={() => onAutoRoute?.()}
          />
        </div>
      ) : !selection ? (
        /* Nothing Selected: Page & Diagram Tabs (draw.io exact layout) */
        <Tabs
          value={emptySubTab}
          onValueChange={(v) => setEmptySubTab(v as "page" | "diagram")}
          className="flex min-h-0 flex-1 flex-col"
        >
          <TabsList className="mx-2 mt-2 grid h-8 grid-cols-2 rounded-md bg-[#e2e8f0]">
            <TabsTrigger value="page" className="text-[11px]">
              Page
            </TabsTrigger>
            <TabsTrigger value="diagram" className="text-[11px]">
              Diagram
            </TabsTrigger>
          </TabsList>

          <TabsContent value="page" className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
            <section className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Style
              </h3>
              <ToggleRow
                label="Automatic default style"
                checked={settings.automaticDefaultStyle !== false}
                onChange={(v) => onSettingsChange({ automaticDefaultStyle: v })}
              />
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">Background</Label>
                <div className="flex items-center gap-1.5">
                  <Input
                    type="color"
                    value={settings.background ?? "#ffffff"}
                    onChange={(e) => onSettingsChange({ background: e.target.value })}
                    className="h-7 w-10 rounded p-0.5"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-2 border-t border-[#e2e8f0] pt-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                View
              </h3>
              <ToggleRow
                label="Grid"
                checked={settings.grid !== false}
                onChange={(v) => onSettingsChange({ grid: v })}
              />
              {settings.grid !== false ? (
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={5}
                    max={50}
                    value={settings.gridSize ?? 10}
                    onChange={(e) => onSettingsChange({ gridSize: Number(e.target.value) || 10 })}
                    className="h-7 w-16 text-xs"
                  />
                  <span className="text-[11px] text-[#64748b]">pt</span>
                  <Input
                    type="color"
                    value={settings.gridColor ?? "#e2e8f0"}
                    onChange={(e) => onSettingsChange({ gridColor: e.target.value })}
                    className="ml-auto h-7 w-9 rounded p-0.5"
                    title="Grid color"
                  />
                </div>
              ) : null}
              <ToggleRow
                label="Page View"
                checked={settings.pageView !== false}
                onChange={(v) => onSettingsChange({ pageView: v })}
              />
              <ToggleRow
                label="Ruler"
                checked={Boolean(settings.ruler)}
                onChange={(v) => onSettingsChange({ ruler: v })}
              />
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">Units</Label>
                <Select
                  value={settings.units ?? "pt"}
                  onValueChange={(v) =>
                    onSettingsChange({ units: v as DiagramSettings["units"] })
                  }
                >
                  <SelectTrigger className="h-7 w-28 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pt">Points</SelectItem>
                    <SelectItem value="in">Inches</SelectItem>
                    <SelectItem value="mm">Millimeters</SelectItem>
                    <SelectItem value="cm">Centimeters</SelectItem>
                    <SelectItem value="m">Meters</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </section>

            <section className="space-y-2 border-t border-[#e2e8f0] pt-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Options
              </h3>
              <ToggleRow
                label="Connection arrows"
                checked={settings.connectionArrows !== false}
                onChange={(v) => onSettingsChange({ connectionArrows: v })}
              />
              <ToggleRow
                label="Connection points"
                checked={settings.connectionPoints !== false}
                onChange={(v) => onSettingsChange({ connectionPoints: v })}
              />
              <ToggleRow
                label="Guides"
                checked={settings.guides !== false}
                onChange={(v) => onSettingsChange({ guides: v })}
              />
              <ToggleRow
                label="Snap to point"
                checked={settings.snapToPoint === true}
                onChange={(v) => onSettingsChange({ snapToPoint: v })}
              />
              <ToggleRow
                label="Flow animations"
                checked={settings.flowAnimations !== false}
                onChange={(v) => onSettingsChange({ flowAnimations: v })}
              />
              <ToggleRow
                label="Tooltips"
                checked={settings.tooltips !== false}
                onChange={(v) => onSettingsChange({ tooltips: v })}
              />
            </section>

            <section className="space-y-2 border-t border-[#e2e8f0] pt-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Paper Size
              </h3>
              <Select
                value={settings.paper ?? "a4-portrait"}
                onValueChange={(v) => onSettingsChange({ paper: v as DiagramSettings["paper"] })}
              >
                <SelectTrigger className="h-8 rounded-md text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(PAPER_SIZES) as PaperKey[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {PAPER_SIZES[key].label}
                    </SelectItem>
                  ))}
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={(settings.orientation ?? "portrait") === "portrait" ? "default" : "outline"}
                  className="h-7 text-[11px]"
                  onClick={() => onSettingsChange({ orientation: "portrait" })}
                >
                  Portrait
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={settings.orientation === "landscape" ? "default" : "outline"}
                  className="h-7 text-[11px]"
                  onClick={() => onSettingsChange({ orientation: "landscape" })}
                >
                  Landscape
                </Button>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 w-full rounded-md text-xs"
                onClick={() => onOpenPageSetup?.()}
              >
                Page Setup…
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 w-full rounded-md text-xs"
                onClick={() => {
                  onClearDefaultStyle?.();
                  onSettingsChange({
                    grid: true,
                    gridSize: 10,
                    gridColor: "#e2e8f0",
                    pageView: true,
                    background: "#ffffff",
                    connectionArrows: true,
                    connectionPoints: true,
                    guides: true,
                    paper: "a4-portrait",
                    orientation: "portrait",
                    sketch: false,
                    rounded: false,
                    shadow: false,
                  });
                }}
              >
                Clear Default Style
              </Button>
            </section>
          </TabsContent>

          <TabsContent value="diagram" className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
            <section className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Style
              </h3>
              <ToggleRow
                label="Rounded"
                checked={Boolean(settings.rounded)}
                onChange={(v) => onSettingsChange({ rounded: v })}
              />
              <ToggleRow
                label="Sketch"
                checked={Boolean(settings.sketch)}
                onChange={(v) => onSettingsChange({ sketch: v })}
              />
              <ToggleRow
                label="Shadow"
                checked={Boolean(settings.shadow)}
                onChange={(v) => onSettingsChange({ shadow: v })}
              />
            </section>

            <section className="space-y-2 border-t border-[#e2e8f0] pt-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                  Theme
                </h3>
                <label className="flex items-center gap-1.5 text-[10px] text-[#64748b]">
                  <input
                    type="checkbox"
                    checked={keepColors}
                    onChange={(e) => setKeepColors(e.target.checked)}
                  />
                  Keep colors
                </label>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {DIAGRAM_STYLE_THEMES.map((tid) => {
                  const t = THEMES[tid];
                  const active = settings.theme === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => onThemeChange?.(tid, { keepColors })}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-md border p-1.5 text-[10px] transition",
                        active
                          ? "border-[#2563eb] bg-[#eff6ff] font-semibold text-[#1d4ed8]"
                          : "border-[#e2e8f0] bg-white text-[#334155] hover:border-[#93c5fd]"
                      )}
                    >
                      <div className="flex h-4 w-full overflow-hidden rounded border border-[#cbd5e1]">
                        {t.preview.fills.slice(0, 4).map((c, idx) => (
                          <span key={idx} className="flex-1" style={{ background: c }} />
                        ))}
                      </div>
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2 border-t border-[#e2e8f0] pt-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Classic colors
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {CLASSIC_COLOR_PALETTES.map((pal) => (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => onApplyPalette?.(pal.id)}
                    className={cn(
                      "flex items-center gap-2 rounded-md border px-2 py-1.5 text-[11px] transition",
                      settings.colorPalette === pal.id
                        ? "border-[#2563eb] bg-[#eff6ff] font-medium"
                        : "border-[#e2e8f0] bg-white hover:border-[#93c5fd]"
                    )}
                  >
                    <span className="flex h-3.5 w-8 shrink-0 overflow-hidden rounded border border-[#cbd5e1]">
                      {pal.fills.map((c, i) => (
                        <span key={i} className="flex-1" style={{ background: c }} />
                      ))}
                    </span>
                    <span className="truncate text-[#334155]">{pal.label}</span>
                  </button>
                ))}
              </div>
            </section>
          </TabsContent>
        </Tabs>
      ) : (
        /* Shape or Connector Selected: Style, Text, Arrange Tabs */
        <Tabs
          value={activeFormatTab}
          onValueChange={(v) => onTabChange?.(v as FormatTab)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <TabsList className="mx-2 mt-2 grid h-8 grid-cols-3 rounded-md bg-[#e2e8f0]">
            <TabsTrigger value="style" className="text-[11px]">
              Style
            </TabsTrigger>
            <TabsTrigger value="text" className="text-[11px]">
              Text
            </TabsTrigger>
            <TabsTrigger value="arrange" className="text-[11px]">
              Arrange
            </TabsTrigger>
          </TabsList>

          {/* STYLE TAB */}
          <TabsContent value="style" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
            {/* Quick styles (1 of 6) */}
            <section className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                  Quick styles
                </h3>
                <div className="flex items-center gap-1 text-[10px] text-[#64748b]">
                  <button
                    type="button"
                    className="rounded p-0.5 hover:bg-[#e2e8f0]"
                    onClick={() =>
                      setQuickPage((p) => (p - 1 + QUICK_STYLE_PAGES.length) % QUICK_STYLE_PAGES.length)
                    }
                  >
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <span>
                    {quickPage + 1} of {QUICK_STYLE_PAGES.length}
                  </span>
                  <button
                    type="button"
                    className="rounded p-0.5 hover:bg-[#e2e8f0]"
                    onClick={() => setQuickPage((p) => (p + 1) % QUICK_STYLE_PAGES.length)}
                  >
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {QUICK_STYLE_PAGES[quickPage]!.map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() =>
                      onApplyStyle({
                        fillColor: sw.fill,
                        strokeColor: sw.stroke,
                        fontColor: sw.fontColor,
                        gradientColor: sw.gradient,
                        dashed: Boolean(sw.dashed),
                      } as Partial<CellStyle>)
                    }
                    className="flex h-7 items-center justify-center rounded border border-[#cbd5e1] text-[10px] font-semibold transition hover:scale-105"
                    style={{
                      background: sw.gradient
                        ? `linear-gradient(180deg, ${sw.fill}, ${sw.gradient})`
                        : sw.fill === "none"
                          ? "#ffffff"
                          : sw.fill,
                      borderColor: sw.stroke === "none" ? "#e2e8f0" : sw.stroke,
                      borderStyle: sw.dashed ? "dashed" : "solid",
                      color: sw.fontColor,
                    }}
                  >
                    Aa
                  </button>
                ))}
              </div>
            </section>

            {/* Fill (vertices) */}
            {selection.isVertex ? (
              <section className="space-y-2 border-t border-[#e2e8f0] pt-2.5">
                <ToggleRow
                  label="Fill"
                  checked={hasFill}
                  onChange={(v) => onApplyStyle({ fillColor: v ? "#dae8fc" : "none" })}
                />
                {hasFill ? (
                  <div className="flex items-center gap-2">
                    <Input
                      type="color"
                      value={
                        typeof style.fillColor === "string" && style.fillColor.startsWith("#")
                          ? style.fillColor
                          : "#dae8fc"
                      }
                      onChange={(e) => onApplyStyle({ fillColor: e.target.value })}
                      className="h-7 w-10 rounded p-0.5"
                    />
                    <Input
                      value={String(style.fillColor ?? "#dae8fc")}
                      onChange={(e) => onApplyStyle({ fillColor: e.target.value })}
                      className="h-7 flex-1 font-mono text-[11px]"
                    />
                  </div>
                ) : null}
              </section>
            ) : null}

            {/* Line */}
            <section className="space-y-2 border-t border-[#e2e8f0] pt-2.5">
              <ToggleRow
                label="Line"
                checked={hasLine}
                onChange={(v) => onApplyStyle({ strokeColor: v ? "#6c8ebf" : "none" })}
              />
              {hasLine ? (
                <>
                  <div className="flex items-center gap-2">
                    <Input
                      type="color"
                      value={
                        typeof style.strokeColor === "string" && style.strokeColor.startsWith("#")
                          ? style.strokeColor
                          : "#6c8ebf"
                      }
                      onChange={(e) => onApplyStyle({ strokeColor: e.target.value })}
                      className="h-7 w-10 rounded p-0.5"
                    />
                    <Input
                      type="number"
                      min={0.5}
                      max={16}
                      step={0.5}
                      value={(style.strokeWidth as number) || 1.5}
                      onChange={(e) =>
                        onApplyStyle({ strokeWidth: Number(e.target.value) || 1 })
                      }
                      className="h-7 w-16 text-xs"
                    />
                    <span className="text-[11px] text-[#64748b]">pt</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(["solid", "dashed", "dotted"] as const).map((pat) => (
                      <Button
                        key={pat}
                        type="button"
                        size="sm"
                        variant={dashPattern === pat ? "default" : "outline"}
                        className="h-6 text-[10px] capitalize"
                        onClick={() =>
                          onApplyStyle({
                            dashed: pat !== "solid",
                            dashPattern: pat === "dotted" ? "1 3" : undefined,
                            diagramDashPattern: pat,
                          } as Partial<CellStyle>)
                        }
                      >
                        {pat}
                      </Button>
                    ))}
                  </div>
                </>
              ) : null}

              {selection.isVertex ? (
                <div className="grid grid-cols-2 gap-1 pt-0.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={!style.rounded ? "default" : "outline"}
                    className="h-6 text-[10px]"
                    onClick={() => onApplyStyle({ rounded: false })}
                  >
                    Sharp
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={style.rounded ? "default" : "outline"}
                    className="h-6 text-[10px]"
                    onClick={() => onApplyStyle({ rounded: true, arcSize: 16 })}
                  >
                    Rounded
                  </Button>
                </div>
              ) : null}
            </section>

            {/* Edge-specific routing & arrows */}
            {selection.isEdge ? (
              <section className="space-y-2 border-t border-[#e2e8f0] pt-2.5">
                <Field label="Connection">
                  <Select
                    value={connectorRouting(style)}
                    onValueChange={(v) =>
                      onApplyStyle({
                        edgeStyle:
                          v === "orthogonal"
                            ? "orthogonalEdgeStyle"
                            : v === "elbow"
                              ? "elbowEdgeStyle"
                              : v === "entityRelation"
                                ? "entityRelationEdgeStyle"
                                : "none",
                        curved: v === "curved",
                      })
                    }
                  >
                    <SelectTrigger className="h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="orthogonal">Orthogonal</SelectItem>
                      <SelectItem value="straight">Straight</SelectItem>
                      <SelectItem value="elbow">Elbow</SelectItem>
                      <SelectItem value="curved">Curved</SelectItem>
                      <SelectItem value="entityRelation">Entity Relation</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                <div className="grid grid-cols-2 gap-2">
                  <Field label="Start arrow">
                    <Select
                      value={(style.startArrow as string) || "none"}
                      onValueChange={(v) =>
                        onApplyStyle({ startArrow: v === "none" ? undefined : v })
                      }
                    >
                      <SelectTrigger className="h-7 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["none", "classic", "block", "open", "oval", "diamond"].map((a) => (
                          <SelectItem key={a} value={a}>
                            {a}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="End arrow">
                    <Select
                      value={(style.endArrow as string) || "classic"}
                      onValueChange={(v) =>
                        onApplyStyle({ endArrow: v === "none" ? undefined : v })
                      }
                    >
                      <SelectTrigger className="h-7 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["classic", "block", "open", "oval", "diamond", "none"].map((a) => (
                          <SelectItem key={a} value={a}>
                            {a}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px]"
                    onClick={() => onReverseEdge?.()}
                  >
                    <ArrowLeftRight className="mr-1 size-3" />
                    Reverse
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px]"
                    onClick={() => onClearWaypoints?.()}
                  >
                    Clear waypoints
                  </Button>
                </div>

                <ToggleRow
                  label="Floating terminals"
                  checked={isFloating}
                  onChange={(v) => onSetEdgeFloating?.(v)}
                />

                <Field label="Line jump">
                  <Select
                    value={String(styleRec.jumpStyle ?? "none")}
                    onValueChange={(v) =>
                      onApplyStyle({
                        jumpStyle: v === "none" ? undefined : v,
                        jumpSize: v === "none" ? undefined : 6,
                      } as Partial<CellStyle>)
                    }
                  >
                    <SelectTrigger className="h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="arc">Arc</SelectItem>
                      <SelectItem value="gap">Gap</SelectItem>
                      <SelectItem value="sharp">Sharp</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </section>
            ) : null}

            {/* Effects */}
            <section className="space-y-1.5 border-t border-[#e2e8f0] pt-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Effects
              </h3>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={styleRec.diagramSketch === "1" || styleRec.diagramSketch === true}
                    onChange={(e) =>
                      onApplyStyle({
                        diagramSketch: e.target.checked ? "1" : "0",
                      } as Partial<CellStyle>)
                    }
                  />
                  Sketch
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(style.shadow)}
                    onChange={(e) => onApplyStyle({ shadow: e.target.checked })}
                  />
                  Shadow
                </label>
                {selection.isVertex ? (
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(styleRec.glass)}
                      onChange={(e) =>
                        onApplyStyle({ glass: e.target.checked } as Partial<CellStyle>)
                      }
                    />
                    Glass
                  </label>
                ) : (
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={
                        styleRec.diagramFlowAnimation === "1" ||
                        styleRec.diagramFlowAnimation === true
                      }
                      onChange={(e) =>
                        onApplyStyle({
                          diagramFlowAnimation: e.target.checked ? "1" : "0",
                        } as Partial<CellStyle>)
                      }
                    />
                    Flow animation
                  </label>
                )}
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between text-[11px] text-[#64748b]">
                  <span>Opacity</span>
                  <span>{(style.opacity as number) ?? 100}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={(style.opacity as number) ?? 100}
                  onChange={(e) => onApplyStyle({ opacity: Number(e.target.value) })}
                  className="w-full"
                />
              </div>

              {onOpenEditStyle ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 w-full text-[11px]"
                  onClick={onOpenEditStyle}
                >
                  Edit Style… (Ctrl+E)
                </Button>
              ) : null}
            </section>
          </TabsContent>

          {/* TEXT TAB */}
          <TabsContent value="text" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
            <Field label="Font">
              <Select
                value={(style.fontFamily as string) || "Helvetica"}
                onValueChange={(v) => onApplyStyle({ fontFamily: v })}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FONT_FAMILIES.map((f) => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant={isBold ? "default" : "outline"}
                className="h-7 w-8 font-bold"
                onClick={() => onApplyStyle({ fontStyle: fontStyle ^ 1 })}
              >
                B
              </Button>
              <Button
                type="button"
                size="sm"
                variant={isItalic ? "default" : "outline"}
                className="h-7 w-8 italic"
                onClick={() => onApplyStyle({ fontStyle: fontStyle ^ 2 })}
              >
                I
              </Button>
              <Button
                type="button"
                size="sm"
                variant={isUnderline ? "default" : "outline"}
                className="h-7 w-8 underline"
                onClick={() => onApplyStyle({ fontStyle: fontStyle ^ 4 })}
              >
                U
              </Button>
              <Input
                type="number"
                min={8}
                max={72}
                value={(style.fontSize as number) || 12}
                onChange={(e) => onApplyStyle({ fontSize: Number(e.target.value) || 12 })}
                className="ml-auto h-7 w-16 text-xs"
              />
              <span className="text-[11px] text-[#64748b]">px</span>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ["left", AlignLeft],
                  ["center", AlignCenter],
                  ["right", AlignRight],
                ] as const
              ).map(([align, Icon]) => (
                <Button
                  key={align}
                  type="button"
                  size="sm"
                  variant={(style.align ?? "center") === align ? "default" : "outline"}
                  className="h-7"
                  onClick={() => onApplyStyle({ align })}
                >
                  <Icon className="size-3.5" />
                </Button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ["top", ArrowUpToLine],
                  ["middle", AlignJustify],
                  ["bottom", ArrowDownToLine],
                ] as const
              ).map(([valign, Icon]) => (
                <Button
                  key={valign}
                  type="button"
                  size="sm"
                  variant={(style.verticalAlign ?? "middle") === valign ? "default" : "outline"}
                  className="h-7"
                  onClick={() => onApplyStyle({ verticalAlign: valign })}
                >
                  <Icon className="size-3.5" />
                </Button>
              ))}
            </div>

            <Field label="Font color">
              <div className="flex items-center gap-2">
                <Input
                  type="color"
                  value={
                    typeof style.fontColor === "string" && style.fontColor.startsWith("#")
                      ? style.fontColor
                      : "#333333"
                  }
                  onChange={(e) => onApplyStyle({ fontColor: e.target.value })}
                  className="h-7 w-10 rounded p-0.5"
                />
                <Input
                  value={String(style.fontColor ?? "#333333")}
                  onChange={(e) => onApplyStyle({ fontColor: e.target.value })}
                  className="h-7 flex-1 font-mono text-[11px]"
                />
              </div>
            </Field>

            <Field label="Label background">
              <div className="flex items-center gap-2">
                <Input
                  type="color"
                  value={
                    typeof styleRec.labelBackgroundColor === "string" &&
                    styleRec.labelBackgroundColor.startsWith("#")
                      ? styleRec.labelBackgroundColor
                      : "#ffffff"
                  }
                  onChange={(e) =>
                    onApplyStyle({ labelBackgroundColor: e.target.value } as Partial<CellStyle>)
                  }
                  className="h-7 w-10 rounded p-0.5"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 flex-1 text-[11px]"
                  onClick={() =>
                    onApplyStyle({ labelBackgroundColor: undefined } as Partial<CellStyle>)
                  }
                >
                  Clear
                </Button>
              </div>
            </Field>
          </TabsContent>

          {/* ARRANGE TAB */}
          <TabsContent value="arrange" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
            <section className="space-y-1.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Order
              </h3>
              <div className="grid grid-cols-2 gap-1">
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={onBringToFront}>
                  To front
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={onSendToBack}>
                  To back
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={onBringForward}>
                  Bring forward
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={onSendBackward}>
                  Send backward
                </Button>
              </div>
            </section>

            {selection.isVertex && selectionGeo ? (
              <section className="space-y-2 border-t border-[#e2e8f0] pt-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                    Size & Position
                  </h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-6 px-2 text-[10px]"
                    onClick={onAutosize}
                  >
                    Autosize
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Width (pt)">
                    <Input
                      type="number"
                      value={selectionGeo.w}
                      onChange={(e) => {
                        const nw = Math.max(8, Number(e.target.value) || 8);
                        const nh =
                          constrainRatio && selectionGeo.w > 0
                            ? Math.round((nw * selectionGeo.h) / selectionGeo.w)
                            : selectionGeo.h;
                        onSetGeometry?.(selectionGeo.x, selectionGeo.y, nw, nh, selectionGeo.rotation);
                      }}
                      className="h-7 text-xs"
                    />
                  </Field>
                  <Field label="Height (pt)">
                    <Input
                      type="number"
                      value={selectionGeo.h}
                      onChange={(e) => {
                        const nh = Math.max(8, Number(e.target.value) || 8);
                        const nw =
                          constrainRatio && selectionGeo.h > 0
                            ? Math.round((nh * selectionGeo.w) / selectionGeo.h)
                            : selectionGeo.w;
                        onSetGeometry?.(selectionGeo.x, selectionGeo.y, nw, nh, selectionGeo.rotation);
                      }}
                      className="h-7 text-xs"
                    />
                  </Field>
                </div>
                <ToggleRow
                  label="Constrain proportions"
                  checked={constrainRatio}
                  onChange={setConstrainRatio}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Left (pt)">
                    <Input
                      type="number"
                      value={selectionGeo.x}
                      onChange={(e) =>
                        onSetGeometry?.(
                          Number(e.target.value) || 0,
                          selectionGeo.y,
                          selectionGeo.w,
                          selectionGeo.h,
                          selectionGeo.rotation
                        )
                      }
                      className="h-7 text-xs"
                    />
                  </Field>
                  <Field label="Top (pt)">
                    <Input
                      type="number"
                      value={selectionGeo.y}
                      onChange={(e) =>
                        onSetGeometry?.(
                          selectionGeo.x,
                          Number(e.target.value) || 0,
                          selectionGeo.w,
                          selectionGeo.h,
                          selectionGeo.rotation
                        )
                      }
                      className="h-7 text-xs"
                    />
                  </Field>
                </div>

                <div className="flex items-end gap-1.5">
                  <div className="flex-1">
                    <Field label="Angle (°)">
                      <Input
                        type="number"
                        value={selectionGeo.rotation}
                        onChange={(e) =>
                          onSetGeometry?.(
                            selectionGeo.x,
                            selectionGeo.y,
                            selectionGeo.w,
                            selectionGeo.h,
                            Number(e.target.value) || 0
                          )
                        }
                        className="h-7 text-xs"
                      />
                    </Field>
                  </div>
                  <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={onRotate90} title="Rotate 90°">
                    <RotateCw className="size-3.5" />
                  </Button>
                  <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={onFlipH} title="Flip Horizontal">
                    <FlipHorizontal2 className="size-3.5" />
                  </Button>
                  <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={onFlipV} title="Flip Vertical">
                    <FlipVertical2 className="size-3.5" />
                  </Button>
                </div>
              </section>
            ) : null}

            <section className="space-y-1.5 border-t border-[#e2e8f0] pt-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Align & Distribute
              </h3>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ["left", "Left"],
                    ["center", "Center"],
                    ["right", "Right"],
                    ["top", "Top"],
                    ["middle", "Middle"],
                    ["bottom", "Bottom"],
                  ] as const
                ).map(([dir, label]) => (
                  <Button
                    key={dir}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 rounded-md text-[10px]"
                    onClick={() => onAlign?.(dir)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1">
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={() => onDistribute?.("h")}>
                  Distribute H
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={() => onDistribute?.("v")}>
                  Distribute V
                </Button>
              </div>
            </section>

            <section className="space-y-1.5 border-t border-[#e2e8f0] pt-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                Group & Lock
              </h3>
              <div className="grid grid-cols-2 gap-1">
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={onGroup}>
                  Group
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={onUngroup}>
                  Ungroup
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={onRemoveFromGroup}>
                  Unnest
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={onToggleLock}>
                  {String(styleRec.diagramLocked) === "1" ? (
                    <>
                      <LockOpen className="mr-1 size-3" /> Unlock
                    </>
                  ) : (
                    <>
                      <Lock className="mr-1 size-3" /> Lock
                    </>
                  )}
                </Button>
              </div>
            </section>
          </TabsContent>
        </Tabs>
      )}
    </aside>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label className="text-xs font-normal text-[#334155]">{label}</Label>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-[11px] text-[#475569]">{label}</Label>
      {children}
    </div>
  );
}
