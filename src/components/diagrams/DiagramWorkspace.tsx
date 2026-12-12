import type { RefObject, ReactNode } from "react";
import type { CellStyle } from "@maxgraph/core";
import {
  DiagramCanvas,
  type DiagramCanvasHandle,
  type SelectionInfo,
} from "@/components/diagrams/DiagramCanvas";
import { ShapePanel } from "@/components/diagrams/ShapePanel";
import { FormatPanel, type FormatTab } from "@/components/diagrams/FormatPanel";
import { ToolRail } from "@/components/diagrams/ToolRail";
import { PageTabs } from "@/components/diagrams/PageTabs";
import { SelectionToolbar } from "@/components/diagrams/SelectionToolbar";
import { PresentBar } from "@/components/diagrams/PresentBar";
import { OutlinePanel } from "@/components/diagrams/OutlinePanel";
import { FusionRightToolRail } from "@/components/diagrams/FusionTopBar";
import { useDiagramToolsOptional } from "@/components/diagrams/DiagramToolsContext";
import type { DiagramPage, DiagramSettings } from "@/lib/diagram/model";
import { allShapes, type ShapeDef } from "@/lib/diagram/shapes";
import type { ContextAction } from "@/components/diagrams/CanvasContextMenu";
import type { ComponentProps } from "react";

export type DiagramWorkspaceProps = {
  canvasRef: RefObject<DiagramCanvasHandle | null>;
  settings: DiagramSettings;
  readOnly?: boolean;
  onDirty: () => void;
  onGraphReady?: () => void;
  pages: DiagramPage[];
  activePageId: string;
  onSelectPage: (id: string) => void;
  onInsertPage?: (afterId?: string) => void;
  onRenamePage?: (id: string, name: string) => void;
  onRemovePage?: (id: string) => void;
  onDuplicatePage?: (id: string) => void;
  onDeleteAllPages?: () => void;
  onSortPages?: () => void;
  onMovePage?: (id: string, dir: "left" | "right") => void;
  onOpenInNewWindow?: (id: string) => void;
  shapesPanelOpen: boolean;
  formatPanelOpen: boolean;
  formatTab?: FormatTab;
  onFormatTabChange?: (tab: FormatTab) => void;
  onToggleShapesPanel: () => void;
  onToggleFormatPanel: () => void;
  selection: SelectionInfo | null;
  selBounds: { x: number; y: number; w: number; h: number } | null;
  onSelectionChange: (info: SelectionInfo | null) => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  onApplySettings: (patch: Partial<DiagramSettings>) => void;
  onApplyStyle: (patch: Partial<CellStyle>) => void;
  onThemeChange: (themeId: string, opts?: { keepColors?: boolean }) => void;
  onApplyPalette?: (paletteId: string) => void;
  onPageSetup?: () => void;
  onOpenEditStyle?: () => void;
  onCanvasAction?: (action: ContextAction) => void;
  onOpenFind?: () => void;
  onOpenShortcuts?: () => void;
  toolRail: Omit<
    ComponentProps<typeof ToolRail>,
    "zoom" | "onZoomChange" | "onZoomIn" | "onZoomOut" | "onToggleLeftPanel" | "onToggleFormatPanel" | "onToggleShapesPanel"
  >;
  onDropShape: (e: React.DragEvent) => void;
  presentOpen?: boolean;
  presentPlaying?: boolean;
  presentSpeed?: number;
  onPresentPlay?: () => void;
  onPresentPause?: () => void;
  onPresentRestart?: () => void;
  onPresentStep?: () => void;
  onPresentStepBack?: () => void;
  onPresentSpeed?: (s: number) => void;
  onPresentExit?: () => void;
  onSelectionAiEdit?: (action: string, text?: string) => void;
  elementsPage?: DiagramPage;
  onSelectElement?: (nodeId: string) => void;
  onToggleElementLock?: (nodeId: string) => void;
  onToggleElementHidden?: (nodeId: string) => void;
  onAddLayer?: () => void;
  onRemoveLayer?: (layerId: string) => void;
  onRenameLayer?: (layerId: string, name: string) => void;
  onToggleLayerVisible?: (layerId: string) => void;
  onToggleLayerLocked?: (layerId: string) => void;
  onSelectLayer?: (layerId: string) => void;
  outlineOpen?: boolean;
  sidePanels?: ReactNode;
  showAdvancedPageTabs?: boolean;
};

export function DiagramWorkspace({
  canvasRef,
  settings,
  readOnly = false,
  onDirty,
  onGraphReady,
  pages,
  activePageId,
  onSelectPage,
  onInsertPage,
  onRenamePage,
  onRemovePage,
  onDuplicatePage,
  onDeleteAllPages,
  onSortPages,
  onMovePage,
  onOpenInNewWindow,
  shapesPanelOpen,
  formatPanelOpen,
  formatTab,
  onFormatTabChange,
  onToggleShapesPanel,
  onToggleFormatPanel,
  selection,
  selBounds,
  onSelectionChange,
  zoom,
  onZoomChange,
  onApplySettings,
  onApplyStyle,
  onThemeChange,
  onApplyPalette,
  onPageSetup,
  onOpenEditStyle,
  onCanvasAction,
  onOpenFind,
  onOpenShortcuts,
  toolRail,
  onDropShape,
  presentOpen = false,
  presentPlaying = false,
  presentSpeed = 1,
  onPresentPlay,
  onPresentPause,
  onPresentRestart,
  onPresentStep,
  onPresentStepBack,
  onPresentSpeed,
  onPresentExit,
  onSelectionAiEdit,
  elementsPage,
  onSelectElement,
  onToggleElementLock,
  onToggleElementHidden,
  onAddLayer,
  onRemoveLayer,
  onRenameLayer,
  onToggleLayerVisible,
  onToggleLayerLocked,
  onSelectLayer,
  outlineOpen = false,
  sidePanels,
  showAdvancedPageTabs: _showAdvancedPageTabs = true,
}: DiagramWorkspaceProps) {
  const tools = useDiagramToolsOptional();
  const isClassic = settings.uiMode === "classic";

  // Draw.io behavior: clicking a shape in the sidebar inserts it immediately onto the canvas
  const pickShape = (shape: ShapeDef) => {
    tools?.setDrawingTool("select");
    canvasRef.current?.insertShapeCentered(shape);
    onDirty();
  };

  const addSelectedToScratchpad = (): ShapeDef | null => {
    const cell = selection?.cells.find((c) => c.isVertex());
    if (!cell) return null;
    const shapeName = String(cell.getStyle()?.shape ?? "rectangle");
    const found = allShapes().find((s) => s.shape === shapeName);
    const geo = cell.getGeometry();
    return {
      id: `scratch-${crypto.randomUUID()}`,
      label: found?.label ?? shapeName,
      shape: shapeName,
      w: geo?.width ?? found?.w ?? 120,
      h: geo?.height ?? found?.h ?? 60,
      category: "scratchpad",
      preview: found?.preview ?? "rect",
    };
  };

  const selStyle = (selection?.style ?? {}) as Record<string, unknown>;

  return (
    <>
      {isClassic || tools?.showPenStrip ? (
        <ToolRail
          {...toolRail}
          zoom={zoom}
          onZoomChange={(z) => {
            canvasRef.current?.setZoom(z);
            onZoomChange(z);
          }}
          onZoomIn={() => canvasRef.current?.zoomIn()}
          onZoomOut={() => canvasRef.current?.zoomOut()}
          onToggleLeftPanel={onToggleShapesPanel}
          onToggleFormatPanel={onToggleFormatPanel}
          onToggleShapesPanel={onToggleShapesPanel}
        />
      ) : null}

      <div className="relative flex min-h-0 flex-1">
        {shapesPanelOpen && !readOnly ? (
          <ShapePanel
            onPickShape={pickShape}
            onAddSelectedToScratchpad={addSelectedToScratchpad}
            onClose={onToggleShapesPanel}
          />
        ) : null}

        <div
          className="relative min-w-0 flex-1"
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDropShape}
        >
          <DiagramCanvas
            ref={canvasRef}
            settings={settings}
            readOnly={readOnly}
            onDirty={onDirty}
            onGraphReady={onGraphReady}
            onSelectionChange={onSelectionChange}
            onZoomChange={onZoomChange}
            onCanvasAction={onCanvasAction}
            onShapePlaced={() => {
              tools?.setDrawingTool("select");
              tools?.setPendingShape(null);
              onDirty();
            }}
          />

          {!readOnly ? (
            <SelectionToolbar
              visible={Boolean(selection?.cells.length && selBounds && !presentOpen)}
              x={(selBounds?.x ?? 0) + (selBounds?.w ?? 0) / 2}
              y={selBounds?.y ?? 0}
              isEdge={Boolean(selection?.isEdge && !selection?.isVertex)}
              fillColor={String(selStyle.fillColor ?? "#dae8fc")}
              strokeColor={String(selStyle.strokeColor ?? "#6c8ebf")}
              onFillColor={(c) => onApplyStyle({ fillColor: c })}
              onStrokeColor={(c) => onApplyStyle({ strokeColor: c })}
              onEditText={() => canvasRef.current?.startInlineEdit()}
              onToFront={() => canvasRef.current?.bringToFront()}
              onToBack={() => canvasRef.current?.sendToBack()}
              onCopyStyle={() => canvasRef.current?.copyStyle()}
              onPasteStyle={() => canvasRef.current?.pasteStyle()}
              onToggleShadow={() => onApplyStyle({ shadow: !selStyle.shadow })}
              onToggleSketch={() =>
                onApplyStyle({
                  diagramSketch: selStyle.diagramSketch === "1" ? "0" : "1",
                } as Partial<CellStyle>)
              }
              onRoutingChange={(routing) =>
                onApplyStyle({
                  edgeStyle:
                    routing === "orthogonal"
                      ? "orthogonalEdgeStyle"
                      : routing === "elbow"
                        ? "elbowEdgeStyle"
                        : "none",
                  curved: routing === "curved",
                })
              }
              onConnect={() => {
                tools?.setDrawingTool("connector");
                canvasRef.current?.setToolMode("connector");
              }}
              onDuplicate={() => canvasRef.current?.duplicate()}
              onStyle={onToggleFormatPanel}
              onAiAction={(action, text) => onSelectionAiEdit?.(action, text)}
              onDelete={() => canvasRef.current?.deleteSelection()}
              locked={String(selStyle.diagramLocked) === "1"}
              onLock={() => {
                const locked = String(selStyle.diagramLocked) === "1";
                canvasRef.current?.lockSelection(!locked);
              }}
              onGroup={() => canvasRef.current?.groupSelection()}
            />
          ) : null}

          {presentOpen ? (
            <PresentBar
              playing={presentPlaying}
              speed={presentSpeed}
              onPlay={() => onPresentPlay?.()}
              onPause={() => onPresentPause?.()}
              onRestart={() => onPresentRestart?.()}
              onStep={() => onPresentStep?.()}
              onStepBack={() => onPresentStepBack?.()}
              onSpeed={(s) => onPresentSpeed?.(s)}
              onExit={() => onPresentExit?.()}
            />
          ) : null}

          <OutlinePanel canvasRef={canvasRef} open={outlineOpen} />
        </div>

        {formatPanelOpen && !readOnly ? (
          <FormatPanel
            settings={settings}
            onSettingsChange={onApplySettings}
            selection={selection}
            onApplyStyle={onApplyStyle}
            onOpenPageSetup={onPageSetup}
            onThemeChange={onThemeChange}
            onApplyPalette={onApplyPalette}
            elementsPage={elementsPage}
            onSelectElement={onSelectElement}
            onToggleElementLock={onToggleElementLock}
            onToggleElementHidden={onToggleElementHidden}
            onAlign={(dir) => canvasRef.current?.align(dir)}
            onDistribute={(axis) => canvasRef.current?.distribute(axis)}
            onBringToFront={() => canvasRef.current?.bringToFront()}
            onSendToBack={() => canvasRef.current?.sendToBack()}
            onBringForward={() => canvasRef.current?.bringForward()}
            onSendBackward={() => canvasRef.current?.sendBackward()}
            onRotate90={() => canvasRef.current?.rotate90()}
            onFlipH={() => canvasRef.current?.flipHorizontal()}
            onFlipV={() => canvasRef.current?.flipVertical()}
            onAutosize={() => canvasRef.current?.autosizeSelection()}
            onAutoRoute={() => canvasRef.current?.autoRouteEdges()}
            onClearWaypoints={() => canvasRef.current?.clearWaypoints()}
            onReverseEdge={() => canvasRef.current?.reverseEdge()}
            onSetEdgeFloating={(f) => canvasRef.current?.setEdgeFloating(f)}
            onGroup={() => canvasRef.current?.groupSelection()}
            onUngroup={() => canvasRef.current?.ungroupSelection()}
            onRemoveFromGroup={() => canvasRef.current?.removeFromGroup()}
            onToggleLock={() => {
              const locked = String(selStyle.diagramLocked) === "1";
              canvasRef.current?.lockSelection(!locked);
            }}
            onClearDefaultStyle={() => canvasRef.current?.clearDefaultStyle()}
            onOpenEditStyle={onOpenEditStyle}
            onLayout={(k) => toolRail.onLayout?.(k)}
            onMagicCleanup={() => canvasRef.current?.magicCleanup()}
            selectionGeo={canvasRef.current?.getSelectionGeometry() ?? null}
            onSetGeometry={(x, y, w, h, r) => canvasRef.current?.setCellGeometry(x, y, w, h, r)}
            selectionMeta={canvasRef.current?.getSelectedMetadata() ?? null}
            onUpdateMeta={(patch) => canvasRef.current?.updateSelectedMetadata(patch)}
            onSelectByTag={(tag) => canvasRef.current?.selectByTag(tag)}
            onToggleTagVisibility={(tag, vis) => canvasRef.current?.setTagVisibility(tag, vis)}
            onAddLayer={onAddLayer}
            onRemoveLayer={onRemoveLayer}
            onRenameLayer={onRenameLayer}
            onToggleLayerVisible={onToggleLayerVisible}
            onToggleLayerLocked={onToggleLayerLocked}
            onSelectLayer={onSelectLayer}
            onClose={onToggleFormatPanel}
            tab={formatTab}
            onTabChange={onFormatTabChange}
          />
        ) : null}

        {settings.showToolRail && !readOnly ? (
          <FusionRightToolRail
            onSelectPanel={(t) => {
              onFormatTabChange?.(t);
              if (!formatPanelOpen) onToggleFormatPanel();
            }}
            onOpenFind={() => onOpenFind?.()}
            onOpenAi={() => toolRail.onAiGenerate?.()}
            onOpenShortcuts={() => onOpenShortcuts?.()}
            onToggleAppearance={() =>
              onApplySettings({
                appearance: settings.appearance === "dark" ? "light" : "dark",
              })
            }
          />
        ) : null}

        {sidePanels}
      </div>

      {settings.pageTabs !== false ? (
        <PageTabs
          pages={pages}
          activePageId={activePageId}
          onSelect={onSelectPage}
          onInsert={(after) => onInsertPage?.(after)}
          onRename={(id, name) => onRenamePage?.(id, name)}
          onRemove={(id) => onRemovePage?.(id)}
          onDuplicate={(id) => onDuplicatePage?.(id)}
          onDeleteAll={() => onDeleteAllPages?.()}
          onSort={() => onSortPages?.()}
          onMove={(id, dir) => onMovePage?.(id, dir)}
          onOpenInNewWindow={(id) => onOpenInNewWindow?.(id)}
          zoom={zoom}
          onZoomChange={(z) => {
            canvasRef.current?.setZoom(z);
            onZoomChange(z);
          }}
          onZoomIn={() => canvasRef.current?.zoomIn()}
          onZoomOut={() => canvasRef.current?.zoomOut()}
          onFitWindow={() => canvasRef.current?.fitToContent()}
          onResetView={() => canvasRef.current?.resetView()}
        />
      ) : null}
    </>
  );
}
