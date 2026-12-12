import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type {
  DiagramCanvasHandle,
  LayoutKindCanvas,
  SelectionInfo,
} from "@/components/diagrams/DiagramCanvas";
import {
  DiagramToolsProvider,
  isTypingTarget,
} from "@/components/diagrams/DiagramToolsContext";
import { MenuBar } from "@/components/diagrams/MenuBar";
import { FusionTopBar, type MenuItemDef } from "@/components/diagrams/FusionTopBar";
import type { FormatTab } from "@/components/diagrams/FormatPanel";
import type { ContextAction } from "@/components/diagrams/CanvasContextMenu";
import { ExportDialog } from "@/components/diagrams/ExportDialog";
import { TemplateGalleryModal } from "@/components/diagrams/TemplateGalleryModal";
import {
  CommandPaletteDialog,
  EditGeometryDialog,
  EditStyleDialog,
  type CommandAction,
} from "@/components/diagrams/EditPropertyDialogs";
import { AiChatPanel } from "@/components/diagrams/AiChatPanel";
import { AnalyzePanel } from "@/components/diagrams/AnalyzePanel";
import { VersionHistoryPanel } from "@/components/diagrams/VersionHistoryPanel";
import { ShareDialog } from "@/components/diagrams/ShareDialog";
import { PageSetupDialog } from "@/components/diagrams/PageSetupDialog";
import { DiagramWorkspace } from "@/components/diagrams/DiagramWorkspace";
import { KeyboardShortcutsDialog } from "@/components/diagrams/KeyboardShortcutsDialog";
import { TextPromptDialog } from "@/components/diagrams/TextPromptDialog";
import {
  emptyDocument,
  emptyPage,
  PAPER_SIZES,
  upgradeDocument,
  type DiagramDocument,
  type DiagramPage,
  type DiagramSettings,
  type ThemeId,
} from "@/lib/diagram/model";
import { allShapes, type ShapeDef } from "@/lib/diagram/shapes";
import {
  downloadBlob,
  exportPdf,
  exportPdfMultiPage,
  exportPng,
  exportSvg,
  printSvg,
  waitForGraphPaint,
} from "@/lib/diagram/export";
import {
  applyPaletteToPage,
  applyThemeToPage,
  DIAGRAM_STYLE_THEMES,
  getTheme,
  THEMES,
} from "@/lib/diagram/themes";
import { analyzePageLocal } from "@/lib/diagram/analyzeLocal";
import {
  fromCsvRows,
  fromDrawioXmlAsync,
  fromTextOutline,
  isDrawioFile,
} from "@/lib/diagram/fromDrawio";
import { downloadDrawio } from "@/lib/diagram/toDrawio";
import { FindReplaceDialog } from "@/components/diagrams/FindReplaceDialog";
import { PresenceCursors } from "@/components/diagrams/PresenceCursors";
import { defaultLayers } from "@/lib/diagram/model";
import {
  fromMermaid,
  toKubernetes,
  toMermaid,
  toOpenApi,
  toSql,
  toTerraform,
} from "@/lib/diagram/codegen";
import { apiService } from "@/services/api";
import { useAuth } from "@/features/auth/useAuth";
import {
  diagramsApi,
  useDiagramDocument,
  useSyncDiagramTools,
  withOrgRetry,
  type DiagramIssue,
  type ExplainStep,
} from "@/features/diagrams";
import type { CellStyle } from "@maxgraph/core";

type SidePanel = "none" | "analyze" | "versions" | "explain";

function DiagramEditorInner() {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const canvasRef = useRef<DiagramCanvasHandle>(null);
  const tools = useSyncDiagramTools(canvasRef);
  const docState = useDiagramDocument({ routeId, userId: user?.id });
  const {
    orgId,
    setOrgId,
    diagramId,
    title,
    setTitle,
    doc,
    setDoc,
    activePageId,
    setActivePageId,
    dirty,
    setDirty,
    markDirty,
    currentVersion,
    setCurrentVersion,
    loading,
    error,
    setError,
    membershipHint,
    setMembershipHint,
    retryLoad,
  } = docState;

  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [selection, setSelection] = useState<SelectionInfo | null>(null);
  const [selBounds, setSelBounds] = useState<{ x: number; y: number; w: number; h: number } | null>(
    null
  );
  const [shareOpen, setShareOpen] = useState(false);
  const [pageSetupOpen, setPageSetupOpen] = useState(false);
  const [shapesPanelOpen, setShapesPanelOpen] = useState(true);
  const [formatPanelOpen, setFormatPanelOpen] = useState(true);
  const [formatTab, setFormatTab] = useState<FormatTab>("diagram");
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [editStyleOpen, setEditStyleOpen] = useState(false);
  const [editGeoOpen, setEditGeoOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [outlinePromptOpen, setOutlinePromptOpen] = useState(false);
  const [csvPromptOpen, setCsvPromptOpen] = useState(false);
  const [tooltipPromptOpen, setTooltipPromptOpen] = useState(false);
  const [linkPromptOpen, setLinkPromptOpen] = useState(false);
  const [tooltipDraft, setTooltipDraft] = useState("");
  const [linkDraft, setLinkDraft] = useState("");
  const [sidePanel, setSidePanel] = useState<SidePanel>("none");
  const [analyzeIssues, setAnalyzeIssues] = useState<DiagramIssue[]>([]);
  const [explainSteps, setExplainSteps] = useState<ExplainStep[]>([]);
  const [explainSummary, setExplainSummary] = useState<string | null>(null);
  const [presentOpen, setPresentOpen] = useState(false);
  const [presentPlaying, setPresentPlaying] = useState(false);
  const [presentSpeed, setPresentSpeed] = useState(1);
  const [lastLayout, setLastLayout] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [fillColor, setFillColor] = useState("#dae8fc");
  const [strokeColor, setStrokeColor] = useState("#6c8ebf");
  const loadedRef = useRef(false);
  const pageQueryApplied = useRef(false);
  const graphReadyRef = useRef(false);
  const pendingLoadRef = useRef(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mermaidOpen, setMermaidOpen] = useState(false);
  const drawioInputRef = useRef<HTMLInputElement>(null);

  const settings: DiagramSettings = doc.settings ?? {};
  const activePage = useMemo(
    () => doc.pages.find((p) => p.id === activePageId) ?? doc.pages[0]!,
    [doc.pages, activePageId]
  );

  // Reload canvas on page change / explicit restore — not on every save version bump
  // (that thrash polluted undo and felt like the editor was "jumping").
  const [canvasEpoch, setCanvasEpoch] = useState(0);
  const contentRevision = useMemo(() => {
    return `${canvasEpoch}|${activePageId}`;
  }, [canvasEpoch, activePageId]);

  const aiOpen = tools.aiOpen;
  const setAiOpen = tools.setAiOpen;

  const openSidePanel = useCallback(
    (panel: SidePanel) => {
      setAiOpen(false);
      setSidePanel(panel);
    },
    [setAiOpen]
  );

  const openAiPanel = useCallback(() => {
    setSidePanel("none");
    setAiOpen(true);
  }, [setAiOpen]);

  useEffect(() => {
    const insertByName = (shapeName: string) => {
      const def: ShapeDef = allShapes().find(
        (s) => s.shape === shapeName || s.id === shapeName
      ) ?? {
        id: shapeName,
        label: shapeName === "text" ? "Text" : shapeName,
        shape: shapeName,
        w: 120,
        h: shapeName === "text" ? 40 : 60,
        category: "general",
        preview: "rect",
      };
      canvasRef.current?.insertShapeCentered(def);
      setDirty(true);
    };
    const onInsertText = () => insertByName("text");
    const onInsertShape = (ev: Event) => {
      const shapeName = (ev as CustomEvent<string>).detail;
      if (shapeName) insertByName(shapeName);
    };
    window.addEventListener("diagram-tool-insert-text", onInsertText);
    window.addEventListener("diagram-tool-insert-shape", onInsertShape);
    return () => {
      window.removeEventListener("diagram-tool-insert-text", onInsertText);
      window.removeEventListener("diagram-tool-insert-shape", onInsertShape);
    };
  }, [setDirty]);

  const flushCanvasLoad = useCallback(
    (fit: boolean) => {
      const page = doc.pages.find((p) => p.id === activePageId);
      if (!page) return;
      canvasRef.current?.loadPage(page, { fit });
      if (fit) loadedRef.current = true;
    },
    [doc.pages, activePageId]
  );

  const handleGraphReady = useCallback(() => {
    graphReadyRef.current = true;
    if (pendingLoadRef.current) {
      pendingLoadRef.current = false;
      flushCanvasLoad(!loadedRef.current);
    }
  }, [flushCanvasLoad]);

  // Load page into canvas when ready or when document revision changes
  useEffect(() => {
    if (loading) return;
    if (graphReadyRef.current) {
      flushCanvasLoad(!loadedRef.current);
    } else {
      pendingLoadRef.current = true;
    }
  }, [loading, activePageId, diagramId, contentRevision, flushCanvasLoad]);

  const syncActivePageFromCanvas = useCallback((): DiagramDocument => {
    const serialized = canvasRef.current?.serializePage({
      id: activePage.id,
      name: activePage.name,
    });
    if (!serialized) return doc;
    return {
      ...doc,
      pages: doc.pages.map((p) => (p.id === activePage.id ? serialized : p)),
    };
  }, [activePage, doc]);

  const getLivePage = useCallback((): DiagramPage => {
    const next = syncActivePageFromCanvas();
    return next.pages.find((p) => p.id === activePageId) ?? activePage;
  }, [syncActivePageFromCanvas, activePageId, activePage]);

  const applyPageToCanvas = useCallback(
    (page: DiagramPage) => {
      const merged = { ...page, id: activePageId, name: activePage.name };
      setDoc((d) => ({
        ...d,
        pages: d.pages.map((p) => (p.id === activePageId ? merged : p)),
      }));
      setDirty(true);
      canvasRef.current?.loadPage(merged, { fit: false });
    },
    [activePageId, activePage.name]
  );

  const save = useCallback(async () => {
    if (!orgId || !diagramId || saving) return;
    setSaving(true);
    setError(null);
    try {
      const nextDoc = syncActivePageFromCanvas();
      setDoc(nextDoc);
      const { result } = await withOrgRetry(user?.id, (id) =>
        diagramsApi.update(id, diagramId, { title, content: nextDoc })
      );
      setOrgId(result.diagram.organizationId || orgId);
      setCurrentVersion(result.diagram.currentVersion ?? null);
      setDirty(false);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1800);

      // Best-effort thumbnail for list previews (does not block save UX).
      void (async () => {
        try {
          const graph = canvasRef.current?.getGraph();
          if (!graph) return;
          const png = await exportPng(graph, 1);
          const file = new File(
            [png],
            `diagram-thumb-${diagramId}.png`,
            { type: "image/png" }
          );
          const fileKey = await apiService.uploadFileDirect(file);
          await withOrgRetry(user?.id, (oid) =>
            diagramsApi.update(oid, diagramId, { thumbnailPngKey: fileKey })
          );
        } catch {
          /* thumbnail is optional */
        }
      })();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Save failed";
      setError(msg);
      if (/not a member of this organization|do not have access to this organization/i.test(msg)) setMembershipHint(true);
    } finally {
      setSaving(false);
    }
  }, [orgId, diagramId, saving, syncActivePageFromCanvas, title, user?.id]);

  const saveExportToAssets = async (kind: "png" | "pdf") => {
    const graph = canvasRef.current?.getGraph();
    if (!graph) {
      toast.error("Canvas not ready");
      return;
    }
    try {
      const blob =
        kind === "png" ? await exportPng(graph, 2) : await exportPdf(graph);
      const ext = kind === "png" ? "png" : "pdf";
      const mime = kind === "png" ? "image/png" : "application/pdf";
      const file = new File(
        [blob],
        `${(title || "diagram").replace(/[^\w\-]+/g, "_")}.${ext}`,
        { type: mime }
      );
      const fileKey = await apiService.uploadFileDirect(file);
      await apiService.createAsset({
        title: file.name,
        sourceModule: "diagrams",
        sourceId: diagramId || undefined,
        mimeType: mime,
        storageKey: fileKey,
        sizeBytes: file.size,
        organizationId: orgId || undefined,
      });
      toast.success("Saved to Asset Library");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save to assets");
    }
  };

  // Autosave dirty diagrams every 30s (manual Ctrl+S still available).
  useEffect(() => {
    if (!dirty || !orgId || !diagramId) return;
    const timer = window.setTimeout(() => {
      void save();
    }, 30_000);
    return () => window.clearTimeout(timer);
  }, [dirty, orgId, diagramId, save]);

  // Ctrl+S and shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const canvas = canvasRef.current;
      if (!canvas) return;

      if (!mod && !e.altKey && e.key === "/") {
        e.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (mod && key === "s") {
        e.preventDefault();
        void save();
        return;
      }
      if (mod && e.key === "/") {
        e.preventDefault();
        openAiPanel();
        return;
      }
      if (e.key === "F5") {
        e.preventDefault();
        setPresentOpen(true);
        return;
      }
      if (e.key === "F2") {
        e.preventDefault();
        canvas.startInlineEdit();
        return;
      }
      if (e.key === "Home") {
        e.preventDefault();
        canvas.resetView();
        return;
      }
      if (mod && e.shiftKey && key === "k") {
        e.preventDefault();
        setShapesPanelOpen((v) => !v);
        return;
      }
      if (mod && e.shiftKey && key === "o") {
        e.preventDefault();
        setOutlineOpen((v) => !v);
        return;
      }
      if (mod && e.shiftKey && key === "m") {
        e.preventDefault();
        setEditGeoOpen(true);
        return;
      }
      if (mod && e.shiftKey && key === "i") {
        e.preventDefault();
        canvas.selectVertices();
        return;
      }
      if (mod && e.shiftKey && key === "e") {
        e.preventDefault();
        canvas.selectEdges();
        return;
      }
      if (mod && e.shiftKey && key === "a") {
        e.preventDefault();
        canvas.selectNone();
        return;
      }
      if (mod && e.shiftKey && key === "f") {
        e.preventDefault();
        canvas.bringToFront();
        return;
      }
      if (mod && e.shiftKey && key === "b") {
        e.preventDefault();
        canvas.sendToBack();
        return;
      }
      if (mod && e.shiftKey && key === "u") {
        e.preventDefault();
        canvas.ungroupSelection();
        return;
      }
      if (mod && e.shiftKey && key === "y") {
        e.preventDefault();
        canvas.autosizeSelection();
        return;
      }
      if (mod && e.shiftKey && key === "h") {
        e.preventDefault();
        canvas.fitToContent();
        return;
      }
      if (mod && key === "k") {
        e.preventDefault();
        setFormatPanelOpen(true);
        setFormatTab("tags");
        return;
      }
      if (mod && key === "e") {
        e.preventDefault();
        setEditStyleOpen(true);
        return;
      }
      if (mod && key === "m") {
        e.preventDefault();
        setFormatPanelOpen(true);
        setFormatTab("data");
        return;
      }
      if (mod && key === "r") {
        e.preventDefault();
        canvas.rotate90();
        return;
      }
      if (mod && key === "l") {
        e.preventDefault();
        const locked =
          String((selection?.style as Record<string, unknown> | undefined)?.diagramLocked) === "1";
        canvas.lockSelection(!locked);
        return;
      }
      if (mod && key === "i") {
        e.preventDefault();
        canvas.applyStyle({ fontStyle: ((selection?.style?.fontStyle as number) || 0) ^ 2 });
        return;
      }
      if (mod && key === "u") {
        e.preventDefault();
        canvas.applyStyle({ fontStyle: ((selection?.style?.fontStyle as number) || 0) ^ 4 });
        return;
      }
      if (e.altKey && e.shiftKey && key === "q") {
        e.preventDefault();
        canvas.copyStyle();
        return;
      }
      if (e.altKey && e.shiftKey && key === "w") {
        e.preventDefault();
        canvas.pasteStyle();
        return;
      }
      if (e.altKey && e.shiftKey && key === "r") {
        e.preventDefault();
        canvas.clearWaypoints();
        return;
      }
      if (e.altKey && e.shiftKey && key === "t") {
        e.preventDefault();
        setTooltipDraft(canvas.getSelectedMetadata()?.tooltip ?? "");
        setTooltipPromptOpen(true);
        return;
      }
      if (e.altKey && e.shiftKey && key === "l") {
        e.preventDefault();
        setLinkDraft(canvas.getSelectedMetadata()?.link ?? "");
        setLinkPromptOpen(true);
        return;
      }
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) canvas.redo();
        else canvas.undo();
        return;
      }
      if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        canvas.redo();
        return;
      }
      if (mod && e.key.toLowerCase() === "a") {
        e.preventDefault();
        canvas.selectAll();
        return;
      }
      if (mod && e.key.toLowerCase() === "c") {
        canvas.copy();
        return;
      }
      if (mod && e.key.toLowerCase() === "x") {
        e.preventDefault();
        canvas.cut();
        return;
      }
      if (mod && e.key.toLowerCase() === "v") {
        canvas.paste();
        return;
      }
      if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        canvas.duplicate();
        return;
      }
      if (mod && e.key.toLowerCase() === "g") {
        e.preventDefault();
        if (e.shiftKey) canvas.ungroupSelection();
        else canvas.groupSelection();
        return;
      }
      if (mod && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFindOpen(true);
        return;
      }
      if (mod && e.key.toLowerCase() === "b") {
        e.preventDefault();
        canvas.applyStyle({ fontStyle: ((selection?.style?.fontStyle as number) || 0) ^ 1 });
        return;
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        setFormatPanelOpen(true);
        setFormatTab("elements");
        return;
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        setFormatPanelOpen((v) => !v);
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        canvas.deleteSelection();
      }
      if (e.key === "Escape") {
        // Tool state Esc is handled by DiagramToolsProvider; only clear selection here
        // when already in select mode (provider will have switched first on same event)
        if (tools.activeTool === "select" && !tools.openMenu) {
          canvas.clearSelection();
        }
        if (presentOpen) {
          canvas.pauseFlow();
          setPresentOpen(false);
          setPresentPlaying(false);
        }
      }
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        if (presentOpen) {
          if (e.key === "ArrowLeft") {
            canvas.stepFlowBack();
            setPresentPlaying(false);
          } else if (e.key === "ArrowRight") {
            canvas.stepFlow();
            setPresentPlaying(false);
          }
          return;
        }
        const step = e.shiftKey ? 10 : 1;
        const map: Record<string, [number, number]> = {
          ArrowUp: [0, -step],
          ArrowDown: [0, step],
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
        };
        const [dx, dy] = map[e.key]!;
        canvas.nudge(dx, dy);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save, openAiPanel, presentOpen, tools.activeTool, tools.openMenu, selection]);

  useEffect(() => {
    const onBefore = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBefore);
    return () => window.removeEventListener("beforeunload", onBefore);
  }, [dirty]);

  const confirmLeave = useCallback(() => {
    if (!dirty) return true;
    return window.confirm("You have unsaved changes. Leave without saving?");
  }, [dirty]);

  const leaveTo = useCallback(
    (path: string) => {
      if (!confirmLeave()) return;
      navigate(path);
    },
    [confirmLeave, navigate]
  );

  const switchPage = (id: string) => {
    if (id === activePageId) return;
    const nextDoc = syncActivePageFromCanvas();
    setDoc(nextDoc);
    setActivePageId(id);
    // Tab switch alone is not an edit — keep existing dirty flag.
  };

  const insertPage = (afterId?: string) => {
    const nextDoc = syncActivePageFromCanvas();
    const page = emptyPage(`Page-${nextDoc.pages.length + 1}`);
    const idx = afterId
      ? nextDoc.pages.findIndex((p) => p.id === afterId)
      : nextDoc.pages.length - 1;
    const pages = [...nextDoc.pages];
    pages.splice(idx + 1, 0, page);
    setDoc({ ...nextDoc, pages });
    setActivePageId(page.id);
    setDirty(true);
  };

  const renamePage = (id: string, name: string) => {
    setDoc((d) => ({
      ...d,
      pages: d.pages.map((p) => (p.id === id ? { ...p, name } : p)),
    }));
    setDirty(true);
  };

  const removePage = (id: string) => {
    if (doc.pages.length <= 1) return;
    const nextDoc = syncActivePageFromCanvas();
    const pages = nextDoc.pages.filter((p) => p.id !== id);
    setDoc({ ...nextDoc, pages });
    if (activePageId === id) setActivePageId(pages[0]!.id);
    setDirty(true);
  };

  const duplicatePage = (id: string) => {
    const nextDoc = syncActivePageFromCanvas();
    const src = nextDoc.pages.find((p) => p.id === id);
    if (!src) return;
    const copy: DiagramPage = {
      ...structuredClone(src),
      id: crypto.randomUUID(),
      name: `${src.name} copy`,
    };
    const idx = nextDoc.pages.findIndex((p) => p.id === id);
    const pages = [...nextDoc.pages];
    pages.splice(idx + 1, 0, copy);
    setDoc({ ...nextDoc, pages });
    setActivePageId(copy.id);
    setDirty(true);
  };

  const deleteAllPages = () => {
    if (doc.pages.length <= 1) return;
    if (!confirm("Delete all pages except the first?")) return;
    const nextDoc = syncActivePageFromCanvas();
    const first = nextDoc.pages[0]!;
    setDoc({ ...nextDoc, pages: [first] });
    setActivePageId(first.id);
    setDirty(true);
  };

  const sortPages = () => {
    const nextDoc = syncActivePageFromCanvas();
    const pages = [...nextDoc.pages].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
    );
    setDoc({ ...nextDoc, pages });
    setDirty(true);
  };

  const movePage = (id: string, dir: "left" | "right") => {
    const nextDoc = syncActivePageFromCanvas();
    const idx = nextDoc.pages.findIndex((p) => p.id === id);
    if (idx < 0) return;
    const swap = dir === "left" ? idx - 1 : idx + 1;
    if (swap < 0 || swap >= nextDoc.pages.length) return;
    const pages = [...nextDoc.pages];
    [pages[idx], pages[swap]] = [pages[swap]!, pages[idx]!];
    setDoc({ ...nextDoc, pages });
    setDirty(true);
  };

  const openPageInNewWindow = (id: string) => {
    if (!diagramId) {
      toast.error("Save the diagram first");
      return;
    }
    const url = `${window.location.origin}/diagrams/${diagramId}?page=${encodeURIComponent(id)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  useEffect(() => {
    if (loading || pageQueryApplied.current) return;
    const pageId = searchParams.get("page");
    if (!pageId) {
      pageQueryApplied.current = true;
      return;
    }
    if (doc.pages.some((p) => p.id === pageId)) {
      setActivePageId(pageId);
    }
    pageQueryApplied.current = true;
  }, [loading, searchParams, doc.pages]);

  const onDropShape = (e: React.DragEvent) => {
    const file = e.dataTransfer.files?.[0];
    if (file && /\.(drawio|dio|xml)$/i.test(file.name)) {
      e.preventDefault();
      void importDrawioFile(file);
      return;
    }
    e.preventDefault();
    const raw = e.dataTransfer.getData("application/x-diagram-shape");
    if (!raw) return;
    try {
      const shape = JSON.parse(raw) as ShapeDef;
      canvasRef.current?.addShapeAtClient(shape, e.clientX, e.clientY);
      setDirty(true);
    } catch {
      /* ignore */
    }
  };

  const applySettings = (patch: Partial<DiagramSettings>) => {
    setDoc((d) => {
      const next = { ...d.settings, ...patch };
      if (patch.paper && patch.paper !== "custom") {
        const size = PAPER_SIZES[patch.paper as keyof typeof PAPER_SIZES];
        if (size) {
          next.pageWidth = size.w;
          next.pageHeight = size.h;
        }
      }
      return { ...d, settings: next };
    });
    setDirty(true);
  };

  const applyStyle = (patch: Partial<CellStyle>) => {
    canvasRef.current?.applyStyle(patch);
  };

  const onSelectionChange = useCallback((info: SelectionInfo | null) => {
    setSelection(info);
    setSelBounds(canvasRef.current?.getSelectionBounds() ?? null);
    // draw.io-like: open Format → Style when something is selected
    if (info?.cells?.length) {
      setFormatPanelOpen(true);
      setFormatTab("style");
    }
  }, []);

  const doExport = async (kind: "png" | "png-transparent" | "svg" | "pdf") => {
    const graph = canvasRef.current?.getGraph();
    if (!graph) return;
    const base = title.replace(/[^\w\-]+/g, "_") || "diagram";
    if (kind === "svg") {
      const svg = exportSvg(graph);
      downloadBlob(new Blob([svg], { type: "image/svg+xml" }), `${base}.svg`);
    } else if (kind === "png" || kind === "png-transparent") {
      downloadBlob(
        await exportPng(graph, 2, { transparent: kind === "png-transparent" }),
        `${base}.png`
      );
    } else {
      downloadBlob(await exportPdf(graph), `${base}.pdf`);
    }
  };

  const doExportMultiPagePdf = async () => {
    const canvas = canvasRef.current;
    const graph = canvas?.getGraph();
    if (!canvas || !graph) return;
    const base = title.replace(/[^\w\-]+/g, "_") || "diagram";
    try {
      const nextDoc = syncActivePageFromCanvas();
      const blobs: Blob[] = [];
      for (const page of nextDoc.pages) {
        canvas.loadPage(page, { fit: false });
        await waitForGraphPaint(graph);
        blobs.push(await exportPng(graph, 2));
      }
      const restore = nextDoc.pages.find((p) => p.id === activePageId) ?? nextDoc.pages[0]!;
      canvas.loadPage(restore, { fit: false });
      downloadBlob(await exportPdfMultiPage(blobs), `${base}.pdf`);
      toast.success(`Exported ${blobs.length}-page image PDF`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Multi-page PDF export failed");
    }
  };

  const downloadText = (filename: string, text: string, mime = "text/plain") => {
    downloadBlob(new Blob([text], { type: mime }), filename);
  };

  const exportCode = (kind: "mermaid" | "sql" | "terraform" | "k8s" | "openapi") => {
    const page = getLivePage();
    const base = title.replace(/[^\w\-]+/g, "_") || "diagram";
    if (kind === "mermaid") downloadText(`${base}.mmd`, toMermaid(page), "text/plain");
    else if (kind === "sql") downloadText(`${base}.sql`, toSql(page), "text/sql");
    else if (kind === "terraform") downloadText(`${base}.tf`, toTerraform(page), "text/plain");
    else if (kind === "k8s") downloadText(`${base}.yaml`, toKubernetes(page), "text/yaml");
    else downloadText(`${base}.openapi.yaml`, toOpenApi(page), "text/yaml");
  };

  const importMermaidFromText = (text: string) => {
    if (!text.trim()) return;
    try {
      const imported = fromMermaid(text);
      const live = getLivePage();
      const idMap = new Map<string, string>();
      const nodes = imported.nodes.map((n) => {
        const id = crypto.randomUUID();
        idMap.set(n.id, id);
        return {
          ...n,
          id,
          x: n.x + 40,
          y: n.y + 40,
        };
      });
      const edges = imported.edges.map((e) => ({
        ...e,
        id: crypto.randomUUID(),
        source: idMap.get(e.source) || e.source,
        target: idMap.get(e.target) || e.target,
      }));
      const merged: DiagramPage = {
        ...live,
        nodes: [...live.nodes, ...nodes],
        edges: [...live.edges, ...edges],
      };
      applyPageToCanvas(merged);
      toast.success(`Imported ${nodes.length} nodes from Mermaid`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Mermaid import failed");
    }
  };

  const importTextOutlineFromText = (text: string) => {
    if (!text.trim()) return;
    const imported = fromTextOutline(text);
    const live = getLivePage();
    applyPageToCanvas({
      ...live,
      nodes: [...live.nodes, ...imported.nodes],
      edges: [...live.edges, ...imported.edges],
    });
    toast.success(`Inserted ${imported.nodes.length} nodes from text outline`);
  };

  const importCsvFromText = (text: string) => {
    if (!text.trim()) return;
    const imported = fromCsvRows(text);
    const live = getLivePage();
    applyPageToCanvas({
      ...live,
      nodes: [...live.nodes, ...imported.nodes],
      edges: [...live.edges, ...imported.edges],
    });
    toast.success(`Imported ${imported.nodes.length} rows from CSV`);
  };

  const importDrawioFile = async (file: File) => {
    try {
      const xml = await file.text();
      if (!isDrawioFile(file.name, xml)) {
        toast.error("Not a draw.io / mxfile XML document");
        return;
      }
      if (dirty && !confirm("Replace the current diagram with this draw.io import?")) {
        return;
      }
      const imported = await fromDrawioXmlAsync(xml);
      setDoc(imported);
      setActivePageId(imported.pages[0]!.id);
      setDirty(true);
      setCanvasEpoch((n) => n + 1);
      const shapes = imported.pages.reduce((sum, p) => sum + p.nodes.length, 0);
      toast.success(
        `Imported ${imported.pages.length} page(s), ${shapes} shapes from draw.io`
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Draw.io import failed");
    }
  };

  const exportPdfViaToolkit = async () => {
    const graph = canvasRef.current?.getGraph();
    if (!graph) {
      toast.error("Canvas not ready");
      return;
    }
    try {
      toast.message("Building PDF via toolkit…");
      const png = await exportPng(graph, 2);
      const file = new File([png], `${(title || "diagram").replace(/\s+/g, "_")}.png`, {
        type: "image/png",
      });
      const fileKey = await apiService.uploadFileDirect(file);
      await apiService.createJob("jpgToPdf", [fileKey], {});
      toast.success("PDF job queued — check History when ready");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Toolkit PDF export failed");
    }
  };

  const applyTheme = (themeId: string, opts?: { keepColors?: boolean }) => {
    const live = getLivePage();
    const themed = applyThemeToPage(live, themeId, opts);
    const theme = getTheme(themeId);
    setDoc((d) => ({
      ...d,
      settings: {
        ...d.settings,
        theme: themeId as ThemeId,
        background: theme.background,
        gridColor: theme.gridColor,
        rounded: theme.rounded,
        shadow: theme.shadow,
        sketch: theme.sketch ?? d.settings?.sketch,
      },
      pages: d.pages.map((p) =>
        p.id === activePageId ? { ...themed, id: activePageId, name: p.name } : p
      ),
    }));
    setDirty(true);
    canvasRef.current?.loadPage({ ...themed, id: activePageId, name: activePage.name }, { fit: false });
  };

  const applyPalette = (paletteId: string) => {
    const live = getLivePage();
    const recolored = applyPaletteToPage(live, paletteId);
    applyPageToCanvas(recolored);
  };

  const copyCanvasImage = async () => {
    const graph = canvasRef.current?.getGraph();
    if (!graph) return;
    try {
      const png = await exportPng(graph, 2);
      if (navigator.clipboard && typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
        toast.success("Copied PNG image to clipboard");
      } else {
        downloadBlob(png, `${title.replace(/[^\w\-]+/g, "_") || "diagram"}.png`);
      }
    } catch {
      toast.error("Could not copy image to clipboard");
    }
  };

  const copyCanvasSvg = async () => {
    const graph = canvasRef.current?.getGraph();
    if (!graph) return;
    const svg = exportSvg(graph, { flattenHtml: true });
    try {
      await navigator.clipboard.writeText(svg);
      toast.success("Copied SVG markup to clipboard");
    } catch {
      downloadBlob(
        new Blob([svg], { type: "image/svg+xml" }),
        `${title.replace(/[^\w\-]+/g, "_") || "diagram"}.svg`
      );
    }
  };

  const handleCanvasAction = (action: ContextAction) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    switch (action) {
      case "copy-image":
        void copyCanvasImage();
        break;
      case "copy-svg":
        void copyCanvasSvg();
        break;
      case "edit-style":
        setEditStyleOpen(true);
        break;
      case "edit-data":
        setFormatPanelOpen(true);
        setFormatTab("data");
        break;
      case "edit-tooltip":
        setTooltipDraft(canvas.getSelectedMetadata()?.tooltip ?? "");
        setTooltipPromptOpen(true);
        break;
      case "edit-link":
        setLinkDraft(canvas.getSelectedMetadata()?.link ?? "");
        setLinkPromptOpen(true);
        break;
      case "edit-geometry":
        setEditGeoOpen(true);
        break;
      case "add-scratchpad":
        window.dispatchEvent(new CustomEvent("diagram-add-selection-to-scratchpad"));
        toast.success("Added selection to Scratchpad");
        break;
      case "arrange-diagram":
        setFormatPanelOpen(true);
        setFormatTab("arrange-diagram");
        break;
      case "toggle-grid":
        applySettings({ grid: settings.grid === false });
        break;
      case "toggle-guides":
        applySettings({ guides: settings.guides === false });
        break;
      case "toggle-ruler":
        applySettings({ ruler: settings.ruler === false });
        break;
      case "toggle-page-view":
        applySettings({ pageView: settings.pageView === false });
        break;
      default:
        break;
    }
  };

  const runLayoutKind = (kind: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (kind === "last") {
      if (lastLayout) runLayoutKind(lastLayout);
      return;
    }
    if (kind.startsWith("align-")) {
      const dir = kind.replace("align-", "") as "left" | "center" | "right" | "top" | "middle" | "bottom";
      canvas.align(dir);
      setDirty(true);
      return;
    }
    if (kind === "distribute-h") {
      canvas.distribute("h");
      setDirty(true);
      return;
    }
    if (kind === "distribute-v") {
      canvas.distribute("v");
      setDirty(true);
      return;
    }
    const map: Record<string, LayoutKindCanvas> = {
      "vertical-flow": "vertical-flow",
      "horizontal-flow": "horizontal-flow",
      "vertical-tree": "vertical-tree",
      "horizontal-tree": "horizontal-tree",
      "radial-tree": "radial",
      radial: "radial",
      organic: "organic",
      circle: "circle",
      orthogonal: "orthogonal",
    };
    const mapped = map[kind];
    if (mapped) {
      canvas.runLayout(mapped);
      setLastLayout(kind);
      setDirty(true);
    }
  };

  const runAnalyze = async () => {
    const page = getLivePage();
    const local = analyzePageLocal(page);
    setAnalyzeIssues(local);
    openSidePanel("analyze");
    if (!orgId || !diagramId) return;
    try {
      const { issues } = await diagramsApi.aiAnalyze(orgId, diagramId, page);
      const merged = [...local];
      for (const issue of issues ?? []) {
        if (!merged.some((m) => m.message === issue.message && m.kind === issue.kind)) {
          merged.push(issue);
        }
      }
      setAnalyzeIssues(merged);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI analyze failed");
    }
  };

  const runExplain = async () => {
    if (!orgId || !diagramId) {
      toast.error("Save the diagram first");
      return;
    }
    try {
      const page = getLivePage();
      const { steps, summary } = await diagramsApi.aiExplain(orgId, diagramId, page);
      setExplainSteps(steps ?? []);
      setExplainSummary(summary ?? null);
      openSidePanel("explain");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Explain failed");
    }
  };

  const mergeScopedEdit = (full: DiagramPage, edited: DiagramPage): DiagramPage => {
    const nodeMap = new Map(full.nodes.map((n) => [n.id, n]));
    for (const n of edited.nodes) nodeMap.set(n.id, n);
    const edgeMap = new Map(full.edges.map((e) => [e.id, e]));
    for (const e of edited.edges) edgeMap.set(e.id, e);
    return {
      ...full,
      nodes: Array.from(nodeMap.values()),
      edges: Array.from(edgeMap.values()),
    };
  };

  const scopedSelectionPage = (page: DiagramPage, selectedIds: string[]): DiagramPage => {
    const seeds = new Set(selectedIds);
    const neighbors = new Set(seeds);
    for (const e of page.edges) {
      if (seeds.has(e.source) || seeds.has(e.target)) {
        neighbors.add(e.source);
        neighbors.add(e.target);
      }
    }
    return {
      ...page,
      nodes: page.nodes.filter((n) => neighbors.has(n.id)),
      edges: page.edges.filter((e) => neighbors.has(e.source) && neighbors.has(e.target)),
    };
  };

  const runSelectionAiEdit = async (action: string, text?: string) => {
    if (!orgId || !diagramId || !selection?.cells.length) return;
    const instruction =
      text ||
      ({
        "improve-labels": "Improve labels for clarity and consistency",
        simplify: "Simplify this selection while keeping meaning",
        "add-detail": "Add useful detail and annotations",
        restyle: "Restyle for a cleaner professional look",
      }[action] ?? action);
    const full = getLivePage();
    const ids = selection.cells.map((c) => c.getId() || "").filter(Boolean);
    const scoped = scopedSelectionPage(full, ids);
    try {
      const { page } = await diagramsApi.aiEdit(orgId, diagramId, instruction, scoped);
      applyPageToCanvas(mergeScopedEdit(full, page));
      toast.success("AI edit applied to selection");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI edit failed");
    }
  };

  const insertAiDocument = (document: DiagramDocument, mode: "replace" | "append" | "newPage") => {
    const upgraded = upgradeDocument(document);
    if (mode === "replace") {
      const page = upgraded.pages[0]!;
      applyPageToCanvas(page);
      requestAnimationFrame(() => canvasRef.current?.autoLayout());
      return;
    }
    if (mode === "newPage") {
      const nextDoc = syncActivePageFromCanvas();
      const page = {
        ...upgraded.pages[0]!,
        id: crypto.randomUUID(),
        name: `AI-${nextDoc.pages.length + 1}`,
      };
      setDoc({ ...nextDoc, pages: [...nextDoc.pages, page] });
      setActivePageId(page.id);
      setDirty(true);
      return;
    }
    // append
    const live = getLivePage();
    const incoming = upgraded.pages[0]!;
    const idMap = new Map<string, string>();
    const nodes = incoming.nodes.map((n) => {
      const id = crypto.randomUUID();
      idMap.set(n.id, id);
      return { ...n, id, x: n.x + 60, y: n.y + 60 };
    });
    const edges = incoming.edges.map((e) => ({
      ...e,
      id: crypto.randomUUID(),
      source: idMap.get(e.source) || e.source,
      target: idMap.get(e.target) || e.target,
    }));
    applyPageToCanvas({
      ...live,
      nodes: [...live.nodes, ...nodes],
      edges: [...live.edges, ...edges],
    });
  };

  const restoreVersion = async (version: number) => {
    if (!orgId || !diagramId) return;
    if (!confirm(`Restore version ${version}? Unsaved changes will be lost.`)) return;
    try {
      const { diagram } = await diagramsApi.restoreVersion(orgId, diagramId, version);
      const content = upgradeDocument(diagram.content ?? emptyDocument());
      setDoc(content);
      setActivePageId(content.pages[0]!.id);
      setTitle(diagram.title);
      setCurrentVersion(diagram.currentVersion ?? version);
      setDirty(false);
      loadedRef.current = false;
      setCanvasEpoch((n) => n + 1);
      toast.success(`Restored v${version}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Restore failed");
    }
  };

  const fileItems: MenuItemDef[] = [
    { type: "item", label: "New…", onClick: () => setTemplatesOpen(true) },
    { type: "item", label: "New Page in Studio", onClick: () => leaveTo("/diagrams/new") },
    { type: "item", label: "Open…", onClick: () => leaveTo("/diagrams/studio") },
    { type: "sep" },
    { type: "item", label: "Save", shortcut: "Ctrl+S", onClick: () => void save() },
    {
      type: "item",
      label: "Save As…",
      disabled: !diagramId || !orgId,
      onClick: async () => {
        if (!orgId || !diagramId) return;
        try {
          const nextDoc = syncActivePageFromCanvas();
          setDoc(nextDoc);
          await withOrgRetry(user?.id, (id) =>
            diagramsApi.update(id, diagramId, { title, content: nextDoc })
          );
          setDirty(false);
          const { result } = await withOrgRetry(user?.id, (id) =>
            diagramsApi.duplicate(id, diagramId)
          );
          navigate(`/diagrams/${result.diagram.id}`);
          toast.success("Diagram duplicated");
        } catch (e: unknown) {
          toast.error(e instanceof Error ? e.message : "Save As failed");
        }
      },
    },
    { type: "sep" },
    {
      type: "submenu",
      label: "Import from",
      items: [
        { type: "item", label: "Draw.io / .xml…", onClick: () => drawioInputRef.current?.click() },
        { type: "item", label: "Mermaid…", onClick: () => setMermaidOpen(true) },
        { type: "item", label: "Text Outline…", onClick: () => setOutlinePromptOpen(true) },
        { type: "item", label: "CSV…", onClick: () => setCsvPromptOpen(true) },
      ],
    },
    {
      type: "submenu",
      label: "Export as",
      items: [
        { type: "item", label: "Advanced Export Dialog…", onClick: () => setExportOpen(true) },
        { type: "sep" },
        { type: "item", label: "PNG…", onClick: () => void doExport("png") },
        { type: "item", label: "PNG (transparent)…", onClick: () => void doExport("png-transparent") },
        { type: "item", label: "SVG…", onClick: () => void doExport("svg") },
        { type: "item", label: "PDF (image)…", onClick: () => void doExport("pdf") },
        { type: "item", label: "PDF all pages…", onClick: () => void doExportMultiPagePdf() },
        { type: "item", label: "PDF via Toolkit…", onClick: () => void exportPdfViaToolkit() },
        {
          type: "item",
          label: ".drawio XML…",
          onClick: () => {
            const nextDoc = syncActivePageFromCanvas();
            downloadDrawio(nextDoc, `${title.replace(/[^\w\-]+/g, "_") || "diagram"}.drawio`);
          },
        },
        { type: "sep" },
        { type: "item", label: "Mermaid…", onClick: () => exportCode("mermaid") },
        { type: "item", label: "SQL…", onClick: () => exportCode("sql") },
        { type: "item", label: "Terraform…", onClick: () => exportCode("terraform") },
        { type: "item", label: "Kubernetes…", onClick: () => exportCode("k8s") },
        { type: "item", label: "OpenAPI…", onClick: () => exportCode("openapi") },
      ],
    },
    {
      type: "submenu",
      label: "Asset Library",
      items: [
        { type: "item", label: "Save PNG to Asset Library…", onClick: () => void saveExportToAssets("png") },
        { type: "item", label: "Save PDF to Asset Library…", onClick: () => void saveExportToAssets("pdf") },
      ],
    },
    { type: "sep" },
    { type: "item", label: "Page Setup…", onClick: () => setPageSetupOpen(true) },
    {
      type: "item",
      label: "Print…",
      shortcut: "Ctrl+P",
      onClick: () => {
        const g = canvasRef.current?.getGraph();
        if (g) printSvg(g);
      },
    },
  ];

  const editItems: MenuItemDef[] = [
    { type: "item", label: "Undo", shortcut: "Ctrl+Z", onClick: () => canvasRef.current?.undo() },
    { type: "item", label: "Redo", shortcut: "Ctrl+Y", onClick: () => canvasRef.current?.redo() },
    { type: "sep" },
    { type: "item", label: "Cut", shortcut: "Ctrl+X", onClick: () => canvasRef.current?.cut() },
    { type: "item", label: "Copy", shortcut: "Ctrl+C", onClick: () => canvasRef.current?.copy() },
    { type: "item", label: "Copy as Image", onClick: () => void copyCanvasImage() },
    { type: "item", label: "Copy as SVG", onClick: () => void copyCanvasSvg() },
    { type: "item", label: "Paste", shortcut: "Ctrl+V", onClick: () => canvasRef.current?.paste() },
    { type: "item", label: "Delete", shortcut: "Del", onClick: () => canvasRef.current?.deleteSelection() },
    { type: "sep" },
    { type: "item", label: "Duplicate", shortcut: "Ctrl+D", onClick: () => canvasRef.current?.duplicate() },
    { type: "item", label: "Find / Replace…", shortcut: "Ctrl+F", onClick: () => setFindOpen(true) },
    { type: "sep" },
    { type: "item", label: "Edit Style…", shortcut: "Ctrl+E", onClick: () => setEditStyleOpen(true) },
    {
      type: "item",
      label: "Edit Data…",
      shortcut: "Ctrl+M",
      onClick: () => {
        setFormatPanelOpen(true);
        setFormatTab("data");
      },
    },
    {
      type: "item",
      label: "Edit Tooltip…",
      shortcut: "Alt+Shift+T",
      onClick: () => {
        setTooltipDraft(canvasRef.current?.getSelectedMetadata()?.tooltip ?? "");
        setTooltipPromptOpen(true);
      },
    },
    {
      type: "item",
      label: "Edit Link…",
      shortcut: "Alt+Shift+L",
      onClick: () => {
        setLinkDraft(canvasRef.current?.getSelectedMetadata()?.link ?? "");
        setLinkPromptOpen(true);
      },
    },
    { type: "item", label: "Edit Geometry…", shortcut: "Ctrl+Shift+M", onClick: () => setEditGeoOpen(true) },
    { type: "sep" },
    { type: "item", label: "Select All", shortcut: "Ctrl+A", onClick: () => canvasRef.current?.selectAll() },
    { type: "item", label: "Select Vertices", shortcut: "Ctrl+Shift+I", onClick: () => canvasRef.current?.selectVertices() },
    { type: "item", label: "Select Edges", shortcut: "Ctrl+Shift+E", onClick: () => canvasRef.current?.selectEdges() },
    { type: "item", label: "Select None", shortcut: "Ctrl+Shift+A", onClick: () => canvasRef.current?.selectNone() },
    {
      type: "item",
      label: "Lock / Unlock",
      shortcut: "Ctrl+L",
      onClick: () => {
        const locked =
          String((selection?.style as Record<string, unknown> | undefined)?.diagramLocked) === "1";
        canvasRef.current?.lockSelection(!locked);
      },
    },
  ];

  const viewItems: MenuItemDef[] = [
    {
      type: "item",
      label: "Shapes",
      shortcut: "Ctrl+Shift+K",
      checked: shapesPanelOpen,
      onClick: () => setShapesPanelOpen((v) => !v),
    },
    {
      type: "item",
      label: "Format",
      shortcut: "Ctrl+Shift+P",
      checked: formatPanelOpen,
      onClick: () => setFormatPanelOpen((v) => !v),
    },
    {
      type: "item",
      label: "Outline",
      shortcut: "Ctrl+Shift+O",
      checked: outlineOpen,
      onClick: () => setOutlineOpen((v) => !v),
    },
    {
      type: "item",
      label: "Layers",
      shortcut: "Ctrl+Shift+L",
      onClick: () => {
        setFormatPanelOpen(true);
        setFormatTab("elements");
      },
    },
    {
      type: "item",
      label: "Tags",
      shortcut: "Ctrl+K",
      onClick: () => {
        setFormatPanelOpen(true);
        setFormatTab("tags");
      },
    },
    {
      type: "item",
      label: "Tool Rail",
      checked: Boolean(settings.showToolRail),
      onClick: () => applySettings({ showToolRail: !settings.showToolRail }),
    },
    { type: "sep" },
    {
      type: "item",
      label: "Grid",
      shortcut: "Ctrl+Shift+G",
      checked: settings.grid !== false,
      onClick: () => applySettings({ grid: settings.grid === false }),
    },
    {
      type: "item",
      label: "Guides",
      checked: settings.guides !== false,
      onClick: () => applySettings({ guides: settings.guides === false }),
    },
    {
      type: "item",
      label: "Ruler",
      checked: settings.ruler === true,
      onClick: () => applySettings({ ruler: !settings.ruler }),
    },
    {
      type: "item",
      label: "Page View",
      checked: settings.pageView !== false,
      onClick: () => applySettings({ pageView: settings.pageView === false }),
    },
    {
      type: "item",
      label: "Page Tabs",
      checked: settings.pageTabs !== false,
      onClick: () => applySettings({ pageTabs: settings.pageTabs === false }),
    },
    {
      type: "item",
      label: "Connection Points",
      checked: settings.connectionPoints !== false,
      onClick: () => applySettings({ connectionPoints: settings.connectionPoints === false }),
    },
    {
      type: "item",
      label: "Flow Animations",
      checked: settings.flowAnimations !== false,
      onClick: () => applySettings({ flowAnimations: settings.flowAnimations === false }),
    },
    { type: "sep" },
    {
      type: "submenu",
      label: "Appearance",
      items: [
        { type: "item", label: "Light", checked: settings.appearance !== "dark", onClick: () => applySettings({ appearance: "light" }) },
        { type: "item", label: "Dark", checked: settings.appearance === "dark", onClick: () => applySettings({ appearance: "dark" }) },
      ],
    },
    {
      type: "submenu",
      label: "Units",
      items: (["pt", "in", "mm", "cm", "m"] as const).map((u) => ({
        type: "item" as const,
        label: u.toUpperCase(),
        checked: (settings.units ?? "pt") === u,
        onClick: () => applySettings({ units: u }),
      })),
    },
    { type: "sep" },
    { type: "item", label: "Zoom In", onClick: () => canvasRef.current?.zoomIn() },
    { type: "item", label: "Zoom Out", onClick: () => canvasRef.current?.zoomOut() },
    { type: "item", label: "Reset View", shortcut: "Home", onClick: () => canvasRef.current?.resetView() },
    { type: "item", label: "Fit Content", shortcut: "Ctrl+Shift+H", onClick: () => canvasRef.current?.fitToContent() },
    { type: "item", label: "Fit Page Width", onClick: () => canvasRef.current?.fitPageWidth() },
    {
      type: "item",
      label: focusMode ? "Exit Focus Mode" : "Focus Mode",
      onClick: () => {
        const next = !focusMode;
        setFocusMode(next);
        canvasRef.current?.setFocusMode(next);
      },
    },
    {
      type: "item",
      label: presentOpen ? "Exit Present" : "Present / Animation…",
      shortcut: "F5",
      onClick: () => {
        if (presentOpen) {
          canvasRef.current?.pauseFlow();
          setPresentPlaying(false);
        }
        setPresentOpen((v) => !v);
      },
    },
  ];

  const arrangeItems: MenuItemDef[] = [
    { type: "item", label: "To Front", shortcut: "Ctrl+Shift+F", onClick: () => canvasRef.current?.bringToFront() },
    { type: "item", label: "To Back", shortcut: "Ctrl+Shift+B", onClick: () => canvasRef.current?.sendToBack() },
    { type: "item", label: "Bring Forward", onClick: () => canvasRef.current?.bringForward() },
    { type: "item", label: "Send Backward", onClick: () => canvasRef.current?.sendBackward() },
    { type: "sep" },
    {
      type: "submenu",
      label: "Direction",
      items: [
        { type: "item", label: "Flip Horizontal", onClick: () => canvasRef.current?.flipHorizontal() },
        { type: "item", label: "Flip Vertical", onClick: () => canvasRef.current?.flipVertical() },
        { type: "item", label: "Rotate 90°", shortcut: "Ctrl+R", onClick: () => canvasRef.current?.rotate90() },
      ],
    },
    {
      type: "submenu",
      label: "Align",
      items: [
        { type: "item", label: "Left", onClick: () => canvasRef.current?.align("left") },
        { type: "item", label: "Center", onClick: () => canvasRef.current?.align("center") },
        { type: "item", label: "Right", onClick: () => canvasRef.current?.align("right") },
        { type: "item", label: "Top", onClick: () => canvasRef.current?.align("top") },
        { type: "item", label: "Middle", onClick: () => canvasRef.current?.align("middle") },
        { type: "item", label: "Bottom", onClick: () => canvasRef.current?.align("bottom") },
      ],
    },
    {
      type: "submenu",
      label: "Distribute",
      items: [
        { type: "item", label: "Horizontal", onClick: () => canvasRef.current?.distribute("h") },
        { type: "item", label: "Vertical", onClick: () => canvasRef.current?.distribute("v") },
      ],
    },
    {
      type: "submenu",
      label: "Layout",
      items: [
        { type: "item", label: "Vertical Flow", onClick: () => runLayoutKind("vertical-flow") },
        { type: "item", label: "Horizontal Flow", onClick: () => runLayoutKind("horizontal-flow") },
        { type: "item", label: "Vertical Tree", onClick: () => runLayoutKind("vertical-tree") },
        { type: "item", label: "Horizontal Tree", onClick: () => runLayoutKind("horizontal-tree") },
        { type: "item", label: "Radial Tree", onClick: () => runLayoutKind("radial-tree") },
        { type: "item", label: "Organic", onClick: () => runLayoutKind("organic") },
        { type: "item", label: "Circle", onClick: () => runLayoutKind("circle") },
        { type: "item", label: "Arrange my diagram panel…", onClick: () => { setFormatPanelOpen(true); setFormatTab("arrange-diagram"); } },
      ],
    },
    { type: "sep" },
    { type: "item", label: "Group", shortcut: "Ctrl+G", onClick: () => canvasRef.current?.groupSelection() },
    { type: "item", label: "Ungroup", shortcut: "Ctrl+Shift+U", onClick: () => canvasRef.current?.ungroupSelection() },
    { type: "item", label: "Remove from Group", onClick: () => canvasRef.current?.removeFromGroup() },
    { type: "item", label: "Autosize", shortcut: "Ctrl+Shift+Y", onClick: () => canvasRef.current?.autosizeSelection() },
    { type: "item", label: "Clear Waypoints", shortcut: "Alt+Shift+R", onClick: () => canvasRef.current?.clearWaypoints() },
    { type: "item", label: "Reverse Edge", onClick: () => canvasRef.current?.reverseEdge() },
    { type: "item", label: "Magic Cleanup", onClick: () => canvasRef.current?.magicCleanup() },
  ];

  const pageItems: MenuItemDef[] = [
    { type: "item", label: "Insert Page", onClick: () => insertPage(activePageId) },
    { type: "item", label: "Duplicate Page", onClick: () => duplicatePage(activePageId) },
    {
      type: "item",
      label: "Delete Page",
      disabled: doc.pages.length <= 1,
      onClick: () => removePage(activePageId),
    },
    { type: "sep" },
    { type: "item", label: "Sort Pages A–Z", onClick: () => sortPages() },
    { type: "item", label: "Page Setup…", onClick: () => setPageSetupOpen(true) },
  ];

  const extrasItems: MenuItemDef[] = [
    {
      type: "submenu",
      label: "Theme",
      items: DIAGRAM_STYLE_THEMES.map((id) => {
        const t = THEMES[id];
        return {
          type: "item" as const,
          label: t.label,
          checked: (settings.theme ?? "fusion") === t.id,
          onClick: () => applyTheme(t.id),
        };
      }),
    },
    {
      type: "item",
      label: "Copy Style",
      shortcut: "Alt+Shift+Q",
      onClick: () => canvasRef.current?.copyStyle(),
    },
    {
      type: "item",
      label: "Paste Style",
      shortcut: "Alt+Shift+W",
      onClick: () => canvasRef.current?.pasteStyle(),
    },
    {
      type: "item",
      label: "Set as Default Style",
      onClick: () => canvasRef.current?.setAsDefaultStyle(),
    },
    {
      type: "item",
      label: "Clear Default Style",
      onClick: () => canvasRef.current?.clearDefaultStyle(),
    },
    { type: "sep" },
    { type: "item", label: "Tags…", shortcut: "Ctrl+K", onClick: () => { setFormatPanelOpen(true); setFormatTab("tags"); } },
    { type: "item", label: "Edit Data…", shortcut: "Ctrl+M", onClick: () => { setFormatPanelOpen(true); setFormatTab("data"); } },
    { type: "sep" },
    { type: "item", label: "AI Generate / Edit…", onClick: () => openAiPanel() },
    { type: "item", label: "Analyze Diagram…", onClick: () => void runAnalyze() },
    { type: "item", label: "Explain Diagram…", onClick: () => void runExplain() },
    { type: "item", label: "Version History…", onClick: () => openSidePanel("versions") },
    { type: "sep" },
    {
      type: "item",
      label: settings.uiMode === "classic" ? "Switch to Fusion UI" : "Switch to Classic UI",
      onClick: () =>
        applySettings({ uiMode: settings.uiMode === "classic" ? "fusion" : "classic" }),
    },
  ];

  const helpItems: MenuItemDef[] = [
    { type: "item", label: "Search Actions…", shortcut: "/", onClick: () => setCommandOpen(true) },
    { type: "item", label: "Keyboard Shortcuts", onClick: () => setShortcutsOpen(true) },
  ];

  const menus = [
    { id: "file", label: "File", items: fileItems },
    { id: "edit", label: "Edit", items: editItems },
    { id: "view", label: "View", items: viewItems },
    { id: "arrange", label: "Arrange", items: arrangeItems },
    { id: "extras", label: "Extras", items: extrasItems },
    { id: "help", label: "Help", items: helpItems },
  ];

  const commandActions: CommandAction[] = [
    { id: "save", category: "File", label: "Save diagram", shortcut: "Ctrl+S", run: () => void save() },
    { id: "new-template", category: "File", label: "New Diagram / Templates…", run: () => setTemplatesOpen(true) },
    { id: "export", category: "File", label: "Export (PNG / PDF / SVG / HTML / Code)…", run: () => setExportOpen(true) },
    { id: "import-drawio", category: "File", label: "Import .drawio XML…", run: () => drawioInputRef.current?.click() },
    { id: "import-mermaid", category: "Insert", label: "Insert from Mermaid…", run: () => setMermaidOpen(true) },
    { id: "import-outline", category: "Insert", label: "Insert from Text Outline…", run: () => setOutlinePromptOpen(true) },
    { id: "import-csv", category: "Insert", label: "Insert from CSV…", run: () => setCsvPromptOpen(true) },
    { id: "find", category: "Edit", label: "Find / Replace", shortcut: "Ctrl+F", run: () => setFindOpen(true) },
    { id: "edit-style", category: "Edit", label: "Edit Raw Style", shortcut: "Ctrl+E", run: () => setEditStyleOpen(true) },
    { id: "edit-geo", category: "Edit", label: "Edit Geometry", shortcut: "Ctrl+Shift+M", run: () => setEditGeoOpen(true) },
    { id: "toggle-shapes", category: "View", label: "Toggle Shapes Panel", shortcut: "Ctrl+Shift+K", run: () => setShapesPanelOpen((v) => !v) },
    { id: "toggle-format", category: "View", label: "Toggle Format Panel", shortcut: "Ctrl+Shift+P", run: () => setFormatPanelOpen((v) => !v) },
    { id: "toggle-outline", category: "View", label: "Toggle Outline Minimap", shortcut: "Ctrl+Shift+O", run: () => setOutlineOpen((v) => !v) },
    { id: "toggle-grid", category: "View", label: "Toggle Grid", shortcut: "Ctrl+Shift+G", run: () => applySettings({ grid: settings.grid === false }) },
    { id: "toggle-ruler", category: "View", label: "Toggle Ruler", run: () => applySettings({ ruler: !settings.ruler }) },
    { id: "toggle-ui", category: "View", label: "Switch Fusion / Classic UI", run: () => applySettings({ uiMode: settings.uiMode === "classic" ? "fusion" : "classic" }) },
    { id: "toggle-dark", category: "View", label: "Toggle Light / Dark Appearance", run: () => applySettings({ appearance: settings.appearance === "dark" ? "light" : "dark" }) },
    { id: "reset-view", category: "View", label: "Reset View", shortcut: "Home", run: () => canvasRef.current?.resetView() },
    { id: "fit-content", category: "View", label: "Fit Diagram to Viewport", shortcut: "Ctrl+Shift+H", run: () => canvasRef.current?.fitToContent() },
    { id: "auto-layout", category: "Arrange", label: "Auto Layout (Vertical Flow)", run: () => runLayoutKind("vertical-flow") },
    { id: "layout-tree", category: "Arrange", label: "Vertical Tree Layout", run: () => runLayoutKind("vertical-tree") },
    { id: "layout-radial", category: "Arrange", label: "Radial Tree Layout", run: () => runLayoutKind("radial-tree") },
    { id: "magic-cleanup", category: "Arrange", label: "Magic Cleanup", run: () => canvasRef.current?.magicCleanup() },
    { id: "present", category: "View", label: "Present / Flow Animation", shortcut: "F5", run: () => setPresentOpen(true) },
    { id: "ai", category: "AI", label: "AI Generate / Edit", shortcut: "Ctrl+/", run: () => openAiPanel() },
    { id: "shortcuts", category: "Help", label: "Keyboard Shortcuts", run: () => setShortcutsOpen(true) },
  ];

  if (loading) {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden bg-white text-[#0f172a]">
              <div className="relative z-[60] flex h-11 shrink-0 items-center gap-3 border-b border-[#cfd8e3] bg-[#f8fafc] px-3">
          <div className="flex size-7 items-center justify-center rounded-md bg-[#f97316] text-xs font-bold text-white">
            D
          </div>
          <div className="h-4 w-40 animate-pulse rounded bg-[#e2e8f0]" />
          <div className="ml-auto h-6 w-16 animate-pulse rounded bg-[#e2e8f0]" />
        </div>
        <div className="flex min-h-0 flex-1">
          <div className="hidden w-[200px] shrink-0 border-r border-[#e2e8f0] bg-[#f8fafc] md:block" />
          <div className="flex min-h-0 flex-1 items-center justify-center bg-[#e5e7eb]">
            <div className="flex flex-col items-center gap-3">
              <Spinner className="size-6 text-[#64748b]" />
              <p className="text-xs text-[#64748b]">Opening diagram…</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const saveLabel = saving ? "Saving…" : dirty ? "Unsaved" : savedFlash ? "Saved" : "Saved";

  return (
    <div
      className={
        settings.appearance === "dark"
          ? "diagram-dark-ui flex h-full min-h-0 flex-col overflow-hidden bg-[#0f172a] text-[#e2e8f0]"
          : "flex h-full min-h-0 flex-col overflow-hidden bg-white text-[#0f172a]"
      }
    >
      {settings.uiMode !== "classic" ? (
        <FusionTopBar
          title={title}
          onTitleChange={(next) => {
            setTitle(next);
            setDirty(true);
          }}
          onConfirmLeave={confirmLeave}
          dirty={dirty}
          saving={saving}
          savedFlash={savedFlash}
          onSave={() => void save()}
          diagramId={diagramId}
          fileItems={fileItems}
          editItems={editItems}
          viewItems={viewItems}
          arrangeItems={arrangeItems}
          pageItems={pageItems}
          helpItems={helpItems}
          settings={settings}
          onSettingsChange={applySettings}
          shapesOpen={shapesPanelOpen}
          formatOpen={formatPanelOpen}
          onToggleShapes={() => setShapesPanelOpen((v) => !v)}
          onToggleFormat={() => setFormatPanelOpen((v) => !v)}
          onUndo={() => canvasRef.current?.undo()}
          onRedo={() => canvasRef.current?.redo()}
          canUndo={canvasRef.current?.canUndo()}
          canRedo={canvasRef.current?.canRedo()}
          onInsertQuickShape={(shape) => {
            const found = allShapes().find((s) => s.shape === shape || s.id === shape) ?? {
              id: shape,
              label: shape === "text" ? "Text" : shape,
              shape,
              w: shape === "text" ? 120 : 120,
              h: shape === "text" ? 40 : 60,
              category: "general" as const,
              preview: "rect" as const,
            };
            canvasRef.current?.insertShapeCentered(found);
            setDirty(true);
          }}
          onInsertTable={(rows, cols) => {
            canvasRef.current?.insertTable(rows, cols, { title: false, container: false });
            setDirty(true);
          }}
          onInsertContainer={() => {
            canvasRef.current?.insertContainer("Container");
            setDirty(true);
          }}
          onInsertTemplate={() => setTemplatesOpen(true)}
          onInsertTextOutline={() => setOutlinePromptOpen(true)}
          onInsertMermaid={() => setMermaidOpen(true)}
          onInsertCsv={() => setCsvPromptOpen(true)}
          onOpenAi={() => openAiPanel()}
          onOpenSearchPalette={() => setCommandOpen(true)}
          onOpenShare={() => setShareOpen(true)}
          onOpenExport={() => setExportOpen(true)}
          onTogglePresent={() => setPresentOpen((v) => !v)}
          zoom={zoom}
          onZoomChange={(z) => {
            canvasRef.current?.setZoom(z);
            setZoom(z);
          }}
          onFitWindow={() => canvasRef.current?.fitToContent()}
          onResetView={() => canvasRef.current?.resetView()}
        />
      ) : (
        <div className="relative z-[60] flex h-11 shrink-0 items-center gap-3 border-b border-[#cfd8e3] bg-[#f8fafc] px-3">
          <Link
            to="/diagrams/studio"
            className="flex size-7 items-center justify-center rounded-md bg-[#f97316] text-xs font-bold text-white"
            title="My diagrams"
            onClick={(e) => {
              if (!confirmLeave()) e.preventDefault();
            }}
          >
            D
          </Link>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
            }}
            className="max-w-[240px] truncate border-0 bg-transparent text-sm font-medium outline-none"
          />
          <MenuBar menus={menus} />
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (dirty && !saving) void save();
              }}
              disabled={saving}
              className={
                dirty
                  ? "rounded-md border border-[#fcd34d] bg-[#fffbeb] px-2.5 py-1 text-[11px] font-medium text-[#92400e] hover:bg-[#fef3c7]"
                  : "rounded-md border border-[#bbf7d0] bg-[#f0fdf4] px-2.5 py-1 text-[11px] font-medium text-[#166534]"
              }
              title={dirty ? "Click to save" : "All changes saved"}
            >
              {saveLabel}
            </button>
            <Button
              size="sm"
              className="h-7 rounded-md bg-[#2563eb] text-xs hover:bg-[#1d4ed8]"
              onClick={() => setShareOpen(true)}
              disabled={!diagramId}
            >
              <UserPlus className="size-3.5" />
              Share
            </Button>
          </div>
        </div>
      )}

      {(error || membershipHint) && (
        <div className="border-b border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
          {error}
          {membershipHint ? (
            <button
              type="button"
              className="ml-2 underline"
              onClick={() => void retryLoad()}
            >
              Retry with your organization
            </button>
          ) : null}
        </div>
      )}

      <DiagramWorkspace
        canvasRef={canvasRef}
        settings={settings}
        onDirty={markDirty}
        onGraphReady={handleGraphReady}
        pages={doc.pages}
        activePageId={activePageId}
        onSelectPage={switchPage}
        onInsertPage={insertPage}
        onRenamePage={renamePage}
        onRemovePage={removePage}
        onDuplicatePage={duplicatePage}
        onDeleteAllPages={deleteAllPages}
        onSortPages={sortPages}
        onMovePage={movePage}
        onOpenInNewWindow={openPageInNewWindow}
        shapesPanelOpen={shapesPanelOpen}
        formatPanelOpen={formatPanelOpen}
        formatTab={formatTab}
        onFormatTabChange={setFormatTab}
        onToggleShapesPanel={() => setShapesPanelOpen((v) => !v)}
        onToggleFormatPanel={() => setFormatPanelOpen((v) => !v)}
        selection={selection}
        selBounds={selBounds}
        onSelectionChange={onSelectionChange}
        zoom={zoom}
        onZoomChange={setZoom}
        onApplySettings={applySettings}
        onApplyStyle={applyStyle}
        onThemeChange={applyTheme}
        onApplyPalette={applyPalette}
        onPageSetup={() => setPageSetupOpen(true)}
        onOpenEditStyle={() => setEditStyleOpen(true)}
        onCanvasAction={handleCanvasAction}
        onOpenFind={() => setFindOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onDropShape={onDropShape}
        elementsPage={getLivePage()}
        onSelectElement={(id) => canvasRef.current?.selectById(id)}
        onToggleElementLock={(id) => {
          const page = getLivePage();
          const node = page.nodes.find((n) => n.id === id);
          canvasRef.current?.setCellLockedById(id, !node?.locked);
          setDirty(true);
        }}
        onToggleElementHidden={(id) => {
          const page = getLivePage();
          const node = page.nodes.find((n) => n.id === id);
          canvasRef.current?.setCellHidden(id, !node?.hidden);
          setDirty(true);
        }}
        outlineOpen={outlineOpen}
        onAddLayer={() => {
          const nextDoc = syncActivePageFromCanvas();
          const layers = [...(nextDoc.pages.find((p) => p.id === activePageId)?.layers ?? defaultLayers())];
          const layer = {
            id: crypto.randomUUID(),
            name: `Layer ${layers.length + 1}`,
            visible: true,
            locked: false,
          };
          layers.push(layer);
          setDoc({
            ...nextDoc,
            pages: nextDoc.pages.map((p) =>
              p.id === activePageId ? { ...p, layers, activeLayerId: layer.id } : p
            ),
          });
          setDirty(true);
          setCanvasEpoch((e) => e + 1);
        }}
        onRemoveLayer={(layerId) => {
          const nextDoc = syncActivePageFromCanvas();
          const page = nextDoc.pages.find((p) => p.id === activePageId);
          if (!page?.layers || page.layers.length <= 1) return;
          const fallback = page.layers.find((l) => l.id !== layerId)?.id ?? page.layers[0]!.id;
          const layers = page.layers.filter((l) => l.id !== layerId);
          setDoc({
            ...nextDoc,
            pages: nextDoc.pages.map((p) =>
              p.id === activePageId
                ? {
                    ...p,
                    layers,
                    activeLayerId: p.activeLayerId === layerId ? fallback : p.activeLayerId,
                    nodes: p.nodes.map((n) =>
                      n.layerId === layerId ? { ...n, layerId: fallback } : n
                    ),
                  }
                : p
            ),
          });
          setDirty(true);
          setCanvasEpoch((e) => e + 1);
        }}
        onRenameLayer={(layerId, name) => {
          const nextDoc = syncActivePageFromCanvas();
          setDoc({
            ...nextDoc,
            pages: nextDoc.pages.map((p) =>
              p.id === activePageId
                ? {
                    ...p,
                    layers: (p.layers ?? defaultLayers()).map((l) =>
                      l.id === layerId ? { ...l, name } : l
                    ),
                  }
                : p
            ),
          });
          setDirty(true);
        }}
        onToggleLayerVisible={(layerId) => {
          const nextDoc = syncActivePageFromCanvas();
          setDoc({
            ...nextDoc,
            pages: nextDoc.pages.map((p) =>
              p.id === activePageId
                ? {
                    ...p,
                    layers: (p.layers ?? defaultLayers()).map((l) =>
                      l.id === layerId ? { ...l, visible: l.visible === false } : l
                    ),
                  }
                : p
            ),
          });
          setDirty(true);
          setCanvasEpoch((e) => e + 1);
        }}
        onToggleLayerLocked={(layerId) => {
          const nextDoc = syncActivePageFromCanvas();
          setDoc({
            ...nextDoc,
            pages: nextDoc.pages.map((p) =>
              p.id === activePageId
                ? {
                    ...p,
                    layers: (p.layers ?? defaultLayers()).map((l) =>
                      l.id === layerId ? { ...l, locked: !l.locked } : l
                    ),
                  }
                : p
            ),
          });
          setDirty(true);
        }}
        onSelectLayer={(layerId) => {
          const nextDoc = syncActivePageFromCanvas();
          setDoc({
            ...nextDoc,
            pages: nextDoc.pages.map((p) =>
              p.id === activePageId ? { ...p, activeLayerId: layerId } : p
            ),
          });
        }}
        presentOpen={presentOpen}
        presentPlaying={presentPlaying}
        presentSpeed={presentSpeed}
        onPresentPlay={() => {
          canvasRef.current?.playFlow();
          setPresentPlaying(true);
        }}
        onPresentPause={() => {
          canvasRef.current?.pauseFlow();
          setPresentPlaying(false);
        }}
        onPresentRestart={() => {
          canvasRef.current?.restartFlow();
          setPresentPlaying(true);
        }}
        onPresentStep={() => {
          canvasRef.current?.stepFlow();
          setPresentPlaying(false);
        }}
        onPresentStepBack={() => {
          canvasRef.current?.stepFlowBack();
          setPresentPlaying(false);
        }}
        onPresentSpeed={(s) => {
          setPresentSpeed(s);
          canvasRef.current?.setFlowSpeed(s);
        }}
        onPresentExit={() => {
          canvasRef.current?.pauseFlow();
          setPresentPlaying(false);
          setPresentOpen(false);
        }}
        onSelectionAiEdit={(action, text) => void runSelectionAiEdit(action, text)}
        toolRail={{
          onUndo: () => canvasRef.current?.undo(),
          onRedo: () => canvasRef.current?.redo(),
          onDelete: () => canvasRef.current?.deleteSelection(),
          onAutoLayout: () => {
            canvasRef.current?.autoLayout();
            setLastLayout("vertical-flow");
          },
          onMagicCleanup: () => canvasRef.current?.magicCleanup(),
          onAiGenerate: () => openAiPanel(),
          onExportPng: () => void doExport("png"),
          onExportSvg: () => void doExport("svg"),
          onExportPdf: () => void doExport("pdf"),
          onInsertTable: (rows, cols, opts) => {
            canvasRef.current?.insertTable(rows, cols, {
              title: opts.withTitle,
              container: opts.withContainer,
            });
            setDirty(true);
          },
          onInsertText: () => {
            canvasRef.current?.addShape({
              id: "text",
              label: "Text",
              shape: "text",
              w: 120,
              h: 40,
              category: "general",
              preview: "rect",
            });
            setDirty(true);
          },
          onInsertContainer: () => {
            canvasRef.current?.insertContainer("Container");
            setDirty(true);
          },
          onApplyTheme: applyTheme,
          onPresent: () => setPresentOpen(true),
          onAnalyze: () => void runAnalyze(),
          onExplain: () => void runExplain(),
          onVersions: () => openSidePanel("versions"),
          onFillColor: (c) => {
            setFillColor(c);
            canvasRef.current?.applyStyle({ fillColor: c });
          },
          onStrokeColor: (c) => {
            setStrokeColor(c);
            canvasRef.current?.applyStyle({ strokeColor: c });
          },
          onLayout: runLayoutKind,
          fillColor,
          strokeColor,
          currentTheme: settings.theme ?? "automatic",
          lastLayout,
        }}
        sidePanels={
          sidePanel === "analyze" ? (
            <AnalyzePanel
              open
              issues={analyzeIssues}
              onClose={() => setSidePanel("none")}
              onFocus={(ids) => canvasRef.current?.focusNodes(ids)}
              onRerun={() => void runAnalyze()}
            />
          ) : sidePanel === "versions" && orgId && diagramId ? (
            <VersionHistoryPanel
              open
              organizationId={orgId}
              diagramId={diagramId}
              currentVersion={currentVersion}
              onClose={() => setSidePanel("none")}
              onRestore={(v) => void restoreVersion(v)}
            />
          ) : sidePanel === "explain" ? (
            <aside className="flex h-full w-full max-w-[400px] flex-col border-l border-[#cfd8e3] bg-[#f8fafc]">
              <header className="flex h-11 items-center justify-between border-b border-[#e2e8f0] px-3">
                <h2 className="text-sm font-semibold">Explain</h2>
                <Button type="button" variant="ghost" size="icon-xs" onClick={() => setSidePanel("none")}>
                  ×
                </Button>
              </header>
              {explainSummary ? (
                <p className="border-b border-[#e2e8f0] px-3 py-2 text-xs text-[#475569]">{explainSummary}</p>
              ) : null}
              <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
                {explainSteps.map((step) => (
                  <button
                    key={step.index}
                    type="button"
                    className="w-full rounded-md border border-[#e2e8f0] bg-white p-2.5 text-left hover:border-[#93c5fd]"
                    onClick={() => canvasRef.current?.focusNodes(step.nodeIds ?? [])}
                  >
                    <p className="text-xs font-semibold text-[#0f172a]">
                      {step.index}. {step.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#64748b]">{step.detail}</p>
                  </button>
                ))}
                {!explainSteps.length ? (
                  <p className="p-2 text-xs text-[#94a3b8]">No steps yet</p>
                ) : null}
              </div>
            </aside>
          ) : orgId && aiOpen ? (
            <AiChatPanel
              open={aiOpen}
              onClose={() => setAiOpen(false)}
              organizationId={orgId}
              diagramId={diagramId}
              currentPage={getLivePage()}
              onInsertDocument={insertAiDocument}
              onInsertPage={(page) => applyPageToCanvas(page)}
              onEditedPage={(page) => applyPageToCanvas(page)}
            />
          ) : null
        }
      />

      <PageSetupDialog
        open={pageSetupOpen}
        settings={settings}
        onClose={() => setPageSetupOpen(false)}
        onApply={(patch) => {
          applySettings(patch);
          setPageSetupOpen(false);
        }}
      />

      {orgId && diagramId && (
        <ShareDialog
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          organizationId={orgId}
          diagramId={diagramId}
        />
      )}

      <KeyboardShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <FindReplaceDialog
        open={findOpen}
        onClose={() => setFindOpen(false)}
        onFind={(q) => canvasRef.current?.findByLabel(q) ?? []}
        onReplace={(find, replace, all) =>
          canvasRef.current?.replaceLabels(find, replace, all) ?? 0
        }
        onSelectIds={(ids) => {
          const graph = canvasRef.current?.getGraph();
          if (!graph || !ids.length) return;
          canvasRef.current?.clearSelection();
          for (const id of ids) {
            const cell = graph.getDataModel().getCell(id);
            if (cell) graph.addSelectionCell(cell);
          }
        }}
      />
      <TextPromptDialog
        open={mermaidOpen}
        title="Import Mermaid flowchart"
        placeholder="Paste Mermaid flowchart (TD/LR)…"
        onClose={() => setMermaidOpen(false)}
        onSubmit={importMermaidFromText}
      />
      <TextPromptDialog
        open={outlinePromptOpen}
        title="Insert from Text Outline"
        placeholder={"Root\n  Child 1\n    Leaf A\n  Child 2"}
        onClose={() => setOutlinePromptOpen(false)}
        onSubmit={importTextOutlineFromText}
      />
      <TextPromptDialog
        open={csvPromptOpen}
        title="Insert from CSV"
        placeholder={"name,parent\nAPI Gateway,\nAuth Service,API Gateway\nUser DB,Auth Service"}
        onClose={() => setCsvPromptOpen(false)}
        onSubmit={importCsvFromText}
      />
      <TextPromptDialog
        open={tooltipPromptOpen}
        title="Edit Tooltip"
        placeholder="Hover tooltip text (supports %key% placeholders)…"
        initialValue={tooltipDraft}
        onClose={() => setTooltipPromptOpen(false)}
        onSubmit={(val) => canvasRef.current?.updateSelectedMetadata({ tooltip: val })}
      />
      <TextPromptDialog
        open={linkPromptOpen}
        title="Edit Link"
        placeholder="https://example.com or #page"
        initialValue={linkDraft}
        onClose={() => setLinkPromptOpen(false)}
        onSubmit={(val) => canvasRef.current?.updateSelectedMetadata({ link: val })}
      />
      <ExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title={title}
        getGraph={() => canvasRef.current?.getGraph() ?? null}
        getDoc={syncActivePageFromCanvas}
        getPage={getLivePage}
        onExportMultiPagePdf={doExportMultiPagePdf}
      />
      <TemplateGalleryModal
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onSelectBlank={() => {
          applyPageToCanvas(emptyPage(activePage.name));
          toast.success("Cleared canvas to blank page");
        }}
        onSelectTemplate={(tpl) => {
          const built = tpl.build();
          applyPageToCanvas(built.pages[0]!);
          toast.success(`Loaded template: ${tpl.name}`);
        }}
        onStartFromMermaid={() => setMermaidOpen(true)}
        onStartFromOutline={() => setOutlinePromptOpen(true)}
        onStartFromCsv={() => setCsvPromptOpen(true)}
        onStartFromAi={() => openAiPanel()}
      />
      <EditStyleDialog
        open={editStyleOpen}
        style={selection?.style ?? null}
        onClose={() => setEditStyleOpen(false)}
        onApply={(patch) => canvasRef.current?.applyStyle(patch)}
      />
      <EditGeometryDialog
        open={editGeoOpen}
        initial={canvasRef.current?.getSelectionGeometry() ?? null}
        onClose={() => setEditGeoOpen(false)}
        onApply={(x, y, w, h, rot) => canvasRef.current?.setCellGeometry(x, y, w, h, rot)}
      />
      <CommandPaletteDialog
        open={commandOpen}
        actions={commandActions}
        onClose={() => setCommandOpen(false)}
      />
      <input
        ref={drawioInputRef}
        type="file"
        accept=".drawio,.xml,application/xml,text/xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void importDrawioFile(file);
        }}
      />
    </div>
  );
}

export default function DiagramEditorPage() {
  return (
    <DiagramToolsProvider>
      <DiagramEditorInner />
    </DiagramToolsProvider>
  );
}
