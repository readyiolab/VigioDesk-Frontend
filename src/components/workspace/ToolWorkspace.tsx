import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useJobProcessor } from "@/hooks/useJobProcessor";
import { usePdfPreviews, loadPdfJs } from "@/hooks/usePdfPreviews";
import { useFileThumbnails } from "@/hooks/useFileThumbnails";
import { getToolById, formatFileSize } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import { FileDropzone } from "@/components/ui/file-dropzone";
import { FileCard } from "@/components/ui/file-card";
import { ProcessingStepper } from "@/components/ui/processing-stepper";
import { Progress } from "@/components/ui/progress";
import { SuccessScreen } from "@/components/ui/success-screen";
import { ErrorScreen } from "@/components/ui/error-screen";
import { Spinner } from "@/components/ui/spinner";
import { AuthModal } from "@/components/auth/AuthModal";
import { PageZoomModal } from "@/components/workspace/PageZoomModal";
import { CloudFilePickerModal } from "@/components/ui/CloudFilePickerModal";
import { Button } from "@/components/ui/button";

import { SplitSettings } from "./tools/SplitSettings";
import { CompressSettings } from "./tools/CompressSettings";
import { RotateSettings } from "./tools/RotateSettings";
import { ProtectSettings } from "./tools/ProtectSettings";
import { WatermarkSettings } from "./tools/WatermarkSettings";
import { ConvertSettings } from "./tools/ConvertSettings";
import { OcrSettings } from "./tools/OcrSettings";
import { UnlockSettings } from "./tools/UnlockSettings";
import { PageNumbersSettings } from "./tools/PageNumbersSettings";
import { OrganizeSettings } from "./tools/OrganizeSettings";
import { CropSettings } from "./tools/CropSettings";
import { RedactSettings, type RedactRegionDraft } from "./tools/RedactSettings";
import { EditPdfSettings, type EditStampDraft } from "./tools/EditPdfSettings";
import { FillPdfSettings } from "./tools/FillPdfSettings";
import { HtmlToPdfSettings } from "./tools/HtmlToPdfSettings";
import { WorkflowSettings, type WorkflowStepDraft } from "./tools/WorkflowSettings";
import { apiService } from "@/services/api";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import {
  ChevronRight,
  Plus,
  FileText,
  UploadCloud,
  PanelLeft,
  PanelRight,
  X,
  Lock,
  HardDrive,
} from "lucide-react";

interface ToolWorkspaceProps {
  toolId: string;
}

type MobilePane = "doc" | "controls";

interface SortableFileItemProps {
  id: string;
  file: File;
  index: number;
  preview?: string;
  uploadProgress?: number;
  isUploading?: boolean;
  onRemove: () => void;
  disabled: boolean;
}

const SortableFileItem: React.FC<SortableFileItemProps> = ({
  id,
  file,
  index,
  preview,
  onRemove,
  uploadProgress,
  isUploading,
  disabled,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : 0,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <FileCard
        file={file}
        index={index}
        preview={preview}
        variant="grid"
        onRemove={onRemove}
        uploadProgress={uploadProgress}
        isUploading={isUploading}
        disabled={disabled}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
};

const WATERMARK_POS: Record<string, string> = {
  center: "items-center justify-center",
  top: "items-start justify-center p-6",
  bottom: "items-end justify-center p-6",
  left: "items-center justify-start p-6",
  right: "items-center justify-end p-6",
  "top-left": "items-start justify-start p-6",
  "top-right": "items-start justify-end p-6",
  "bottom-left": "items-end justify-start p-6",
  "bottom-right": "items-end justify-end p-6",
};

/** iLovePDF-style plain-language labels per tool */
function getToolFlowCopy(toolId: string, toolName: string) {
  const map: Record<string, { cta: string; working: string; stepLabel: string; readySuffix: string }> = {
    merge: { cta: "Merge PDF", working: "Merging PDF…", stepLabel: "Merging", readySuffix: "ready to merge" },
    split: { cta: "Split PDF", working: "Splitting PDF…", stepLabel: "Splitting", readySuffix: "ready to split" },
    compress: { cta: "Compress PDF", working: "Compressing PDF…", stepLabel: "Compressing", readySuffix: "ready to compress" },
    rotate: { cta: "Rotate PDF", working: "Rotating PDF…", stepLabel: "Rotating", readySuffix: "ready to rotate" },
    protect: { cta: "Protect PDF", working: "Protecting PDF…", stepLabel: "Protecting", readySuffix: "ready to protect" },
    unlock: { cta: "Unlock PDF", working: "Unlocking PDF…", stepLabel: "Unlocking", readySuffix: "ready to unlock" },
    watermark: { cta: "Watermark PDF", working: "Adding watermark…", stepLabel: "Watermarking", readySuffix: "ready to watermark" },
    pageNumbers: { cta: "Add page numbers", working: "Adding page numbers…", stepLabel: "Numbering", readySuffix: "ready to number" },
    pdfToJpg: { cta: "Convert to JPG", working: "Converting to JPG…", stepLabel: "Converting", readySuffix: "ready to convert" },
    jpgToPdf: { cta: "Convert to PDF", working: "Converting to PDF…", stepLabel: "Converting", readySuffix: "ready to convert" },
    officeConvert: { cta: "Convert", working: "Converting…", stepLabel: "Converting", readySuffix: "ready to convert" },
    ocr: { cta: "Run OCR", working: "Running OCR…", stepLabel: "OCR", readySuffix: "ready for OCR" },
    organize: { cta: "Organize PDF", working: "Organizing PDF…", stepLabel: "Organizing", readySuffix: "ready to organize" },
    crop: { cta: "Crop PDF", working: "Cropping PDF…", stepLabel: "Cropping", readySuffix: "ready to crop" },
    redact: { cta: "Redact PDF", working: "Redacting PDF…", stepLabel: "Redacting", readySuffix: "ready to redact" },
    editPdf: { cta: "Apply edits", working: "Editing PDF…", stepLabel: "Editing", readySuffix: "ready to edit" },
    fillPdf: { cta: "Fill & download", working: "Filling form…", stepLabel: "Filling", readySuffix: "ready to fill" },
    pdfToMarkdown: { cta: "Convert to Markdown", working: "Converting…", stepLabel: "Converting", readySuffix: "ready to convert" },
    compare: { cta: "Compare PDFs", working: "Comparing…", stepLabel: "Comparing", readySuffix: "ready to compare" },
    htmlToPdf: { cta: "Convert to PDF", working: "Rendering PDF…", stepLabel: "Rendering", readySuffix: "ready to convert" },
    pdfa: { cta: "Convert to PDF/A", working: "Converting…", stepLabel: "Converting", readySuffix: "ready to convert" },
    repair: { cta: "Repair PDF", working: "Repairing…", stepLabel: "Repairing", readySuffix: "ready to repair" },
    scanToPdf: { cta: "Create PDF", working: "Building PDF…", stepLabel: "Building", readySuffix: "ready to convert" },
    workflow: { cta: "Run workflow", working: "Running workflow…", stepLabel: "Workflow", readySuffix: "ready to run" },
  };
  return (
    map[toolId] ?? {
      cta: toolName,
      working: "Working on your PDF…",
      stepLabel: "Working",
      readySuffix: "ready",
    }
  );
}

export const ToolWorkspace: React.FC<ToolWorkspaceProps> = ({ toolId }) => {
  const tool = getToolById(toolId);
  const { token, refreshProfile } = useAuth();

  const fileUpload = useFileUpload(tool?.multiple ?? false);
  const jobProcessor = useJobProcessor();
  const firstFile = fileUpload.files.length === 1 ? fileUpload.files[0] : null;
  const pdfPreviews = usePdfPreviews(firstFile);
  const fileThumbnails = useFileThumbnails(fileUpload.files);

  const [splitOptions, setSplitOptions] = useState<Record<string, any>>({ ranges: ["1-2"] });
  const [compressQuality, setCompressQuality] = useState("medium");
  const [rotateAngle, setRotateAngle] = useState("90");
  const [rotatePages, setRotatePages] = useState("");
  const [protectUserPwd, setProtectUserPwd] = useState("");
  const [protectOwnerPwd, setProtectOwnerPwd] = useState("");
  const [protectAllowPrint, setProtectAllowPrint] = useState(true);
  const [protectAllowModify, setProtectAllowModify] = useState(false);
  const [protectAllowCopy, setProtectAllowCopy] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [watermarkMode, setWatermarkMode] = useState<"text" | "image">("text");
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [watermarkFontSize, setWatermarkFontSize] = useState("48");
  const [watermarkOpacity, setWatermarkOpacity] = useState("0.3");
  const [watermarkPosition, setWatermarkPosition] = useState("center");
  const [watermarkImageFile, setWatermarkImageFile] = useState<File | null>(null);
  const [pdfToJpgDpi, setPdfToJpgDpi] = useState("150");
  const [officeDirection, setOfficeDirection] = useState("to-pdf");
  const [officeTargetFormat, setOfficeTargetFormat] = useState("docx");
  const [jpgFit, setJpgFit] = useState("contain");
  const [jpgOrientation, setJpgOrientation] = useState("portrait");
  const [pageNumPosition, setPageNumPosition] = useState("bottom-center");
  const [pageNumStartAt, setPageNumStartAt] = useState("1");
  const [pageNumFontSize, setPageNumFontSize] = useState("12");
  const [pageNumFormat, setPageNumFormat] = useState("number");
  const [ocrLanguages, setOcrLanguages] = useState("eng");
  const [organizePages, setOrganizePages] = useState("1");
  const [cropMarginTop, setCropMarginTop] = useState("36");
  const [cropMarginRight, setCropMarginRight] = useState("36");
  const [cropMarginBottom, setCropMarginBottom] = useState("36");
  const [cropMarginLeft, setCropMarginLeft] = useState("36");
  const [cropPages, setCropPages] = useState("");
  const [redactRegions, setRedactRegions] = useState<RedactRegionDraft[]>([]);
  const [editStamps, setEditStamps] = useState<EditStampDraft[]>([
    { page: "1", x: "0.1", y: "0.1", text: "Approved", fontSize: "14", color: "#111827", type: "text" },
  ]);
  const [editImageFile, setEditImageFile] = useState<File | null>(null);
  const [formFields, setFormFields] = useState<{ name: string; type: string; options?: string[] }[]>(
    []
  );
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [detectingForms, setDetectingForms] = useState(false);
  const [htmlUrl, setHtmlUrl] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [htmlFormat, setHtmlFormat] = useState("A4");
  const [htmlLandscape, setHtmlLandscape] = useState(false);
  const [workflowName, setWorkflowName] = useState("My workflow");
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStepDraft[]>([
    { tool: "compress", options: { quality: "medium" } },
  ]);
  const [savedWorkflows, setSavedWorkflows] = useState<{ id: string; name: string; steps: any[] }[]>(
    []
  );
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | null>(null);
  const [savingWorkflow, setSavingWorkflow] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isAddMoreCloudOpen, setIsAddMoreCloudOpen] = useState(false);
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);
  const [mobilePane, setMobilePane] = useState<MobilePane>("controls");
  const [singlePdfUrl, setSinglePdfUrl] = useState<string | null>(null);

  useEffect(() => {
    fileUpload.clearFiles();
    jobProcessor.reset();
    setWatermarkImageFile(null);
    setUnlockPassword("");
    setOfficeDirection("to-pdf");
    setFormFields([]);
    setFormValues({});
    setSelectedWorkflowId(null);
    if (toolId === "workflow" && token) {
      apiService
        .listWorkflows()
        .then((res) => setSavedWorkflows(res.workflows || []))
        .catch(() => setSavedWorkflows([]));
    }
  }, [toolId, token]);

  const effectiveAccept = useMemo(() => {
    if (!tool) return "";
    if (toolId === "officeConvert") {
      return officeDirection === "from-pdf"
        ? ".pdf"
        : ".docx,.pptx,.xlsx,.doc,.ppt,.xls,.odt,.odp,.ods";
    }
    return tool.accept;
  }, [tool, toolId, officeDirection]);

  useEffect(() => {
    loadPdfJs().catch(() => {});
  }, []);

  // Live iframe preview for a single PDF when the tool isn't rotate/watermark
  // (those keep canvas thumbs so we can overlay transforms / ghost text).
  // Redact / Edit use an interactive pdf.js annotator in the settings pane.
  const useIframePreview =
    fileUpload.files.length === 1 &&
    !!firstFile?.name.toLowerCase().endsWith(".pdf") &&
    toolId !== "rotate" &&
    toolId !== "watermark" &&
    toolId !== "redact" &&
    toolId !== "editPdf";

  useEffect(() => {
    if (!useIframePreview || !firstFile) {
      setSinglePdfUrl(null);
      return;
    }
    const url = URL.createObjectURL(firstFile);
    setSinglePdfUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [useIframePreview, firstFile]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fileIds = useMemo(
    () => fileUpload.files.map((f, i) => `file-${i}-${f.name}`),
    [fileUpload.files]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = fileIds.indexOf(active.id as string);
      const newIndex = fileIds.indexOf(over.id as string);
      fileUpload.reorderFiles(arrayMove([...fileUpload.files], oldIndex, newIndex));
    }
  };

  const buildOptions = (): Record<string, any> => {
    switch (toolId) {
      case "split":
        return splitOptions;
      case "merge":
        return { order: fileUpload.files.map((_, i) => i) };
      case "compress":
        return { quality: compressQuality };
      case "rotate":
        return {
          angle: parseInt(rotateAngle, 10),
          pages: rotatePages
            ? rotatePages.split(",").map((p) => parseInt(p.trim(), 10)).filter((n) => !isNaN(n))
            : [],
        };
      case "protect":
        return {
          userPassword: protectUserPwd || undefined,
          ownerPassword: protectOwnerPwd || undefined,
          permissions: {
            print: protectAllowPrint,
            modify: protectAllowModify,
            copy: protectAllowCopy,
          },
        };
      case "unlock":
        return { password: unlockPassword };
      case "watermark":
        return {
          text: watermarkMode === "text" ? watermarkText : undefined,
          useImage: watermarkMode === "image",
          fontSize: parseInt(watermarkFontSize, 10),
          opacity: parseFloat(watermarkOpacity),
          position: watermarkPosition,
        };
      case "pageNumbers":
        return {
          position: pageNumPosition,
          startAt: parseInt(pageNumStartAt, 10) || 1,
          fontSize: parseInt(pageNumFontSize, 10) || 12,
          format: pageNumFormat,
        };
      case "pdfToJpg":
        return { dpi: parseInt(pdfToJpgDpi, 10) };
      case "jpgToPdf":
        return { fit: jpgFit, orientation: jpgOrientation };
      case "officeConvert":
        return officeDirection === "from-pdf"
          ? { direction: "from-pdf", targetFormat: officeTargetFormat }
          : { direction: "to-pdf" };
      case "ocr":
        return { languages: ocrLanguages.split(",").map((l) => l.trim()) };
      case "organize":
        return {
          pages: organizePages
            .split(",")
            .map((p) => parseInt(p.trim(), 10))
            .filter((n) => !Number.isNaN(n) && n > 0),
        };
      case "crop":
        return {
          marginTop: parseFloat(cropMarginTop) || 0,
          marginRight: parseFloat(cropMarginRight) || 0,
          marginBottom: parseFloat(cropMarginBottom) || 0,
          marginLeft: parseFloat(cropMarginLeft) || 0,
          pages: cropPages
            ? cropPages
                .split(",")
                .map((p) => parseInt(p.trim(), 10))
                .filter((n) => !Number.isNaN(n) && n > 0)
            : undefined,
        };
      case "redact":
        return {
          regions: redactRegions.map((r) => ({
            page: parseInt(r.page, 10) || 1,
            x: parseFloat(r.x) || 0,
            y: parseFloat(r.y) || 0,
            width: parseFloat(r.width) || 0.1,
            height: parseFloat(r.height) || 0.05,
          })),
        };
      case "editPdf":
        return {
          stamps: editStamps.map((s) => ({
            type: (s.type === "image" ? "image" : "text") as "text" | "image",
            page: parseInt(s.page, 10) || 1,
            x: parseFloat(s.x) || 0,
            y: parseFloat(s.y) || 0,
            text: s.text,
            fontSize: parseInt(s.fontSize, 10) || 14,
            color: s.color || "#111827",
            width: s.width ? parseFloat(s.width) : undefined,
            height: s.height ? parseFloat(s.height) : undefined,
          })),
        };
      case "fillPdf": {
        const values: Record<string, string | boolean> = {};
        for (const field of formFields) {
          const raw = formValues[field.name];
          values[field.name] =
            field.type === "checkbox" ? raw === "true" : (raw ?? "");
        }
        return { values, flatten: true };
      }
      case "pdfToMarkdown":
        return { structured: true };
      case "compare":
        return { ignoreWhitespace: true };
      case "htmlToPdf":
        return {
          url: htmlUrl.trim() || undefined,
          html: htmlContent.trim() || undefined,
          format: htmlFormat,
          landscape: htmlLandscape,
        };
      case "pdfa":
        return { level: "2b" };
      case "repair":
        return { force: false };
      case "scanToPdf":
        return { fit: jpgFit, orientation: jpgOrientation };
      case "workflow":
        return { steps: workflowSteps };
      default:
        return {};
    }
  };

  const runProcessing = async () => {
    try {
      if (toolId === "unlock" && !unlockPassword.trim()) {
        toast.error("Enter the PDF password to unlock.");
        return;
      }
      if (toolId === "watermark" && watermarkMode === "image" && !watermarkImageFile) {
        toast.error("Choose a watermark image.");
        return;
      }
      if (toolId === "watermark" && watermarkMode === "text" && !watermarkText.trim()) {
        toast.error("Enter watermark text.");
        return;
      }
      if (toolId === "officeConvert" && officeDirection === "from-pdf") {
        const name = fileUpload.files[0]?.name.toLowerCase() || "";
        if (!name.endsWith(".pdf")) {
          toast.error("PDF → Office requires a PDF file.");
          return;
        }
      }
      if (toolId === "officeConvert" && officeDirection === "to-pdf") {
        const name = fileUpload.files[0]?.name.toLowerCase() || "";
        if (!/\.(docx|pptx|xlsx|doc|ppt|xls|odt|odp|ods)$/.test(name)) {
          toast.error(
            "Office → PDF requires a Word, Excel, or PowerPoint file (.docx, .xlsx, .pptx, or legacy .doc / .xls / .ppt)."
          );
          return;
        }
      }
      if (toolId === "organize") {
        const pages = organizePages
          .split(",")
          .map((p) => parseInt(p.trim(), 10))
          .filter((n) => !Number.isNaN(n) && n > 0);
        if (!pages.length) {
          toast.error("Enter at least one page number to keep.");
          return;
        }
      }
      if (toolId === "fillPdf" && formFields.length === 0) {
        toast.error("Detect form fields first.");
        return;
      }
      if (toolId === "redact" && redactRegions.length === 0) {
        toast.error("Search for text or draw at least one redaction box.");
        return;
      }
      if (toolId === "editPdf") {
        const hasImageStamp = editStamps.some((s) => s.type === "image");
        if (hasImageStamp && !editImageFile) {
          toast.error("Choose an image for the image stamp.");
          return;
        }
        if (!editStamps.some((s) => (s.type === "image" ? true : s.text.trim()))) {
          toast.error("Add stamp text or an image before running.");
          return;
        }
      }

      jobProcessor.reset();
      let uploadedKeys: string[] = [];
      if (toolId !== "htmlToPdf") {
        uploadedKeys = await fileUpload.uploadAll();
      }
      if (toolId === "watermark" && watermarkMode === "image" && watermarkImageFile) {
        const imageKey = await apiService.uploadFileDirect(watermarkImageFile);
        uploadedKeys.push(imageKey);
      }
      if (toolId === "editPdf" && editImageFile && editStamps.some((s) => s.type === "image")) {
        const imageKey = await apiService.uploadFileDirect(editImageFile);
        uploadedKeys.push(imageKey);
      }

      await jobProcessor.processFiles(toolId, uploadedKeys, buildOptions());
      await refreshProfile();
      toast.success("Your file is ready and downloading.");
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    }
  };

  const handleSaveWorkflow = async () => {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    if (!workflowName.trim() || !workflowSteps.length) {
      toast.error("Add a name and at least one step.");
      return;
    }
    try {
      setSavingWorkflow(true);
      const created = await apiService.createWorkflow(workflowName.trim(), workflowSteps);
      setSavedWorkflows((prev) => [{ id: created.id, name: created.name, steps: created.steps }, ...prev]);
      setSelectedWorkflowId(created.id);
      toast.success("Workflow saved.");
    } catch (err: any) {
      toast.error(err.message || "Could not save workflow.");
    } finally {
      setSavingWorkflow(false);
    }
  };

  const handleDetectFormFields = async () => {
    if (fileUpload.files.length === 0) {
      toast.error("Upload a PDF first.");
      return;
    }
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    try {
      setDetectingForms(true);
      const keys = await fileUpload.uploadAll();
      const result = await apiService.detectFormFields(keys[0]);
      setFormFields(result.fields);
      const next: Record<string, string> = {};
      for (const f of result.fields) {
        next[f.name] = f.type === "checkbox" ? "false" : "";
      }
      setFormValues(next);
      if (!result.fields.length) {
        toast.error(
          "No fillable form fields found. This PDF is flat or scanned — use OCR or a fillable AcroForm PDF."
        );
      } else {
        toast.success(`Found ${result.fields.length} form field(s).`);
      }
    } catch (err: any) {
      toast.error(err.message || "Could not detect form fields.");
    } finally {
      setDetectingForms(false);
    }
  };

  const handleProcess = async () => {
    if (toolId === "htmlToPdf") {
      if (!htmlUrl.trim() && !htmlContent.trim()) {
        toast.error("Enter a URL or paste HTML.");
        return;
      }
    } else if (fileUpload.files.length === 0) {
      toast.error("Please select at least one file.");
      return;
    }
    if (toolId === "compare" && fileUpload.files.length < 2) {
      toast.error("Upload exactly two PDFs to compare.");
      return;
    }
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    await runProcessing();
  };

  const handleAuthSuccess = async () => {
    setAuthModalOpen(false);
    await runProcessing();
  };

  const handleReset = () => {
    fileUpload.clearFiles();
    jobProcessor.reset();
  };

  const isProcessing = fileUpload.isUploading || jobProcessor.isProcessing;
  const currentStep = fileUpload.isUploading ? ("upload" as const) : jobProcessor.step;

  if (!tool) {
    return (
      <div className="mx-auto w-full max-w-lg p-6">
        <ErrorScreen
          title="Tool Not Found"
          message="The requested tool does not exist. Please select a valid tool from the workspace."
          onGoBack={() => (window.location.href = "/workspace")}
        />
      </div>
    );
  }

  const Icon = tool.icon;
  const flowCopy = getToolFlowCopy(toolId, tool.name);

  if (jobProcessor.step === "done") {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-1 items-center p-6">
        <SuccessScreen
          fileName={jobProcessor.job?.outputFile?.split("/").pop()}
          onDownload={() => jobProcessor.downloadResult()}
          onProcessAnother={handleReset}
        />
      </div>
    );
  }

  if (jobProcessor.step === "failed") {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-1 items-center p-6">
        <ErrorScreen
          message={jobProcessor.error || "An unknown error occurred."}
          onRetry={() => runProcessing()}
          onGoBack={handleReset}
        />
      </div>
    );
  }

  // HTML → PDF is URL/HTML based — never gate behind a file dropzone.
  // (done/failed already returned above; step is narrowed to in-progress states.)
  if (toolId === "htmlToPdf") {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 animate-fade-in-up">
        <div className="mb-6 text-center sm:text-left">
          <div className="mb-3 flex flex-col items-center gap-3 sm:flex-row sm:items-start">
            <div className={cn("inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl", tool.accent)}>
              <Icon className={cn("h-6 w-6", tool.accentText)} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{tool.name}</h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{tool.desc}</p>
            </div>
          </div>
        </div>

        <div className="w-full rounded-2xl border border-border bg-card p-5 shadow-sm">
          <HtmlToPdfSettings
            url={htmlUrl}
            html={htmlContent}
            format={htmlFormat}
            landscape={htmlLandscape}
            onUrlChange={setHtmlUrl}
            onHtmlChange={setHtmlContent}
            onFormatChange={setHtmlFormat}
            onLandscapeChange={setHtmlLandscape}
            disabled={isProcessing}
          />

          {isProcessing && (
            <div className="mt-4 space-y-2">
              <ProcessingStepper currentStep={currentStep} toolLabel={flowCopy.stepLabel} />
              {jobProcessor.progress > 0 && (
                <div className="flex flex-col gap-1">
                  <Progress value={jobProcessor.progress} />
                  <span className="text-right text-[11px] font-medium tabular-nums text-muted-foreground">
                    {jobProcessor.progress}%
                  </span>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleProcess}
            disabled={isProcessing || (!htmlUrl.trim() && !htmlContent.trim())}
            className={cn(
              "mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-bold shadow-sm transition-all active:scale-[0.98]",
              "bg-emerald-600 text-white hover:bg-emerald-700",
              "disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
            )}
          >
            {isProcessing ? (
              flowCopy.working
            ) : (
              <>
                {flowCopy.cta}
                <ChevronRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
        />
      </div>
    );
  }

  if (fileUpload.files.length === 0 && !isProcessing) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-10 animate-fade-in-up">
        <div className="mb-8 text-center">
          <div className={cn("mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl", tool.accent)}>
            <Icon className={cn("h-7 w-7", tool.accentText)} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{tool.name}</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{tool.desc}</p>
          <p className="mt-3 text-xs font-medium text-muted-foreground/80">
            Select {tool.accept === ".pdf" || !tool.accept ? "PDF" : "your"} files to get started
          </p>
        </div>
        <FileDropzone
          accept={effectiveAccept}
          multiple={tool.multiple}
          onFiles={fileUpload.addFiles}
          toolName={tool.name.replace(" PDF", "").replace(" to ", " ")}
          className="min-h-[240px] w-full"
        />
      </div>
    );
  }

  const addMoreFiles = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = effectiveAccept;
    input.multiple = true;
    input.onchange = (e) => {
      const files = Array.from((e.target as HTMLInputElement).files || []);
      if (files.length > 0) fileUpload.addFiles(files);
    };
    input.click();
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center gap-1 border-b border-border bg-card px-2 py-1.5 md:hidden">
        <button
          type="button"
          onClick={() => setMobilePane("doc")}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors",
            mobilePane === "doc" ? "bg-muted text-foreground" : "text-muted-foreground"
          )}
        >
          <PanelLeft className="size-3.5" />
          Your files
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("controls")}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors",
            mobilePane === "controls" ? "bg-muted text-foreground" : "text-muted-foreground"
          )}
        >
          <PanelRight className="size-3.5" />
          Options
        </button>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* ── Document stage ─────────────────────────────────────────────── */}
        <aside
          className={cn(
            "min-h-0 w-full flex-col border-r border-border bg-[#1a1a1a] md:flex md:w-[52%] lg:w-[55%]",
            mobilePane === "doc" ? "flex" : "hidden"
          )}
        >
          <div className="flex shrink-0 items-center gap-2 border-b border-white/10 bg-[#202c33] px-3 py-2.5 text-white">
            <Icon className="size-4 shrink-0 text-emerald-400" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {fileUpload.files.length === 1
                  ? fileUpload.files[0].name
                  : `${fileUpload.files.length} PDFs ${flowCopy.readySuffix}`}
              </p>
              <p className="text-[11px] text-white/50">
                {fileUpload.files.length === 1
                  ? `${formatFileSize(fileUpload.files[0].size)}${
                      pdfPreviews.pageCount > 0 ? ` · ${pdfPreviews.pageCount} pages` : ""
                    }`
                  : "Drag to change order"}
              </p>
            </div>
            {!isProcessing && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleReset}
                className="text-white/70 hover:bg-white/10 hover:text-white"
                aria-label="Clear files"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>

          <div className="relative min-h-0 flex-1 overflow-auto bg-[#0b141a]">
            {isProcessing && (
              <div className="absolute inset-x-0 top-0 z-20 border-b border-white/10 bg-[#202c33]/95 p-3 backdrop-blur">
                <ProcessingStepper currentStep={currentStep} toolLabel={flowCopy.stepLabel} />
                {jobProcessor.step !== "idle" && jobProcessor.progress > 0 && (
                  <div className="mt-3 flex flex-col gap-1">
                    <Progress value={jobProcessor.progress} />
                    <span className="text-right text-[11px] font-medium tabular-nums text-white/50">
                      {jobProcessor.progress}%
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Single PDF — iframe studio */}
            {useIframePreview && singlePdfUrl && (
              <div className="relative h-full min-h-[320px]">
                <iframe
                  title={fileUpload.files[0].name}
                  src={`${singlePdfUrl}#view=FitH`}
                  className="h-full w-full border-0 bg-white"
                />
                {toolId === "protect" && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                    <div className="flex items-center gap-2 rounded-2xl bg-black/70 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
                      <Lock className="size-4 text-amber-300" />
                      Password protection preview
                    </div>
                  </div>
                )}
                {toolId === "compress" && (
                  <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white">
                    Quality · {compressQuality}
                  </div>
                )}
              </div>
            )}

            {/* Single PDF — canvas thumbs (rotate / watermark live overlays) */}
            {fileUpload.files.length === 1 &&
              fileUpload.files[0].name.toLowerCase().endsWith(".pdf") &&
              !useIframePreview && (
                <div className="space-y-3 p-4">
                  {pdfPreviews.isLoading ? (
                    <div className="flex flex-col items-center gap-3 py-16">
                      <Spinner className="h-6 w-6 text-emerald-400" />
                      <span className="text-xs font-medium text-white/50">Opening document…</span>
                    </div>
                  ) : pdfPreviews.previews.length > 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => pdfPreviews.previews[0] && setZoomIndex(0)}
                        className="group relative mx-auto flex min-h-[280px] w-full max-w-xl items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5 p-3 sm:min-h-[360px]"
                      >
                        {pdfPreviews.previews[0] && (
                          <div className="relative">
                            <img
                              src={pdfPreviews.previews[0]}
                              alt="Page 1"
                              className="max-h-[360px] max-w-full rounded-lg bg-white object-contain shadow-sm"
                              style={
                                toolId === "rotate"
                                  ? { transform: `rotate(${rotateAngle}deg)`, transition: "transform 0.3s" }
                                  : undefined
                              }
                            />
                            {toolId === "watermark" && (
                              <div
                                className={cn(
                                  "pointer-events-none absolute inset-0 flex",
                                  WATERMARK_POS[watermarkPosition] ?? WATERMARK_POS.center
                                )}
                              >
                                <span
                                  className="select-none font-bold uppercase tracking-widest text-red-600"
                                  style={{
                                    fontSize: `${Math.min(parseInt(watermarkFontSize, 10) || 48, 72) * 0.45}px`,
                                    opacity: parseFloat(watermarkOpacity) || 0.3,
                                    transform: "rotate(-28deg)",
                                  }}
                                >
                                  {watermarkText || "WATERMARK"}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </button>
                      {pdfPreviews.previews.length > 1 && (
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                          {pdfPreviews.previews.map((previewUrl, idx) => {
                            if (idx === 0) return null;
                            return (
                              <button
                                type="button"
                                key={idx}
                                onClick={() => previewUrl && setZoomIndex(idx)}
                                disabled={!previewUrl}
                                className="relative aspect-[3/4] rounded-lg border border-white/10 bg-white/5 p-1.5"
                              >
                                {previewUrl ? (
                                  <img
                                    src={previewUrl}
                                    alt={`Page ${idx + 1}`}
                                    className="h-full w-full rounded object-contain bg-white"
                                    style={
                                      toolId === "rotate"
                                        ? {
                                            transform: `rotate(${rotateAngle}deg)`,
                                            transition: "transform 0.3s",
                                          }
                                        : undefined
                                    }
                                  />
                                ) : (
                                  <div className="h-full w-full animate-pulse bg-white/10" />
                                )}
                                <span className="mt-1 block text-center text-[10px] font-semibold text-white/50">
                                  {idx + 1}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-2 py-16">
                      <FileText className="h-10 w-10 text-white/20" />
                      <span className="text-xs text-white/40">Preview not available</span>
                    </div>
                  )}
                </div>
              )}

            {/* Multi-file / non-PDF stage */}
            {(fileUpload.files.length > 1 ||
              (fileUpload.files.length === 1 &&
                !fileUpload.files[0].name.toLowerCase().endsWith(".pdf"))) && (
              <div className="p-4">
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={fileIds} strategy={rectSortingStrategy}>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                      {fileUpload.files.map((file, i) => (
                        <SortableFileItem
                          key={fileIds[i]}
                          id={fileIds[i]}
                          file={file}
                          index={i}
                          preview={fileThumbnails[i]}
                          uploadProgress={fileUpload.uploadProgress.get(i)}
                          isUploading={fileUpload.isUploading}
                          onRemove={() => fileUpload.removeFile(i)}
                          disabled={isProcessing}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
                {tool.multiple && !isProcessing && (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={addMoreFiles}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/15 px-4 py-3 text-xs font-medium text-white/50 transition hover:border-emerald-500/40 hover:bg-white/5 hover:text-white/80 cursor-pointer"
                    >
                      <UploadCloud className="h-4 w-4" />
                      Add more files
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddMoreCloudOpen(true)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-3 text-xs font-medium text-white/70 transition hover:border-emerald-500/40 hover:bg-white/10 hover:text-white cursor-pointer"
                      title="Add from Cloud Storage"
                    >
                      <HardDrive className="h-4 w-4 text-emerald-400" />
                      <span>Cloud</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* ── Controls pane (chat-composer energy) ───────────────────────── */}
        <section
          className={cn(
            "relative min-h-0 w-full flex-1 flex-col md:flex md:max-w-md lg:max-w-lg",
            mobilePane === "controls" ? "flex" : "hidden"
          )}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-55 dark:opacity-40"
            style={{
              backgroundColor: "#efeae2",
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.04'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }}
            aria-hidden
          />
          <div className="pointer-events-none absolute inset-0 dark:bg-[#0b141a]/92" aria-hidden />

          <header className="relative z-10 flex shrink-0 items-center gap-3 border-b border-border/60 bg-[#f0f2f5] px-3 py-2.5 dark:bg-[#202c33]">
            <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", tool.accent)}>
              <Icon className={cn("size-4", tool.accentText)} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{tool.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {isProcessing ? "Working…" : "Options"}
              </p>
            </div>
            {tool.multiple && !isProcessing && (
              <Button variant="ghost" size="sm" onClick={addMoreFiles} className="h-8 gap-1 text-xs">
                <Plus className="size-3.5" />
                Add
              </Button>
            )}
          </header>

          <div className="relative z-10 min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-4">
            <div className="rounded-2xl bg-white/90 p-4 shadow-sm dark:bg-[#202c33]/95">
              {toolId === "split" && (
                <SplitSettings
                  onOptionsChange={setSplitOptions}
                  disabled={isProcessing}
                  pageCount={pdfPreviews.pageCount || undefined}
                />
              )}
              {toolId === "compress" && (
                <CompressSettings
                  value={compressQuality}
                  onChange={setCompressQuality}
                  disabled={isProcessing}
                />
              )}
              {toolId === "rotate" && (
                <RotateSettings
                  angle={rotateAngle}
                  pages={rotatePages}
                  onAngleChange={setRotateAngle}
                  onPagesChange={setRotatePages}
                  disabled={isProcessing}
                />
              )}
              {toolId === "protect" && (
                <ProtectSettings
                  userPassword={protectUserPwd}
                  ownerPassword={protectOwnerPwd}
                  allowPrint={protectAllowPrint}
                  allowModify={protectAllowModify}
                  allowCopy={protectAllowCopy}
                  onUserPasswordChange={setProtectUserPwd}
                  onOwnerPasswordChange={setProtectOwnerPwd}
                  onAllowPrintChange={setProtectAllowPrint}
                  onAllowModifyChange={setProtectAllowModify}
                  onAllowCopyChange={setProtectAllowCopy}
                  disabled={isProcessing}
                />
              )}
              {toolId === "unlock" && (
                <UnlockSettings
                  password={unlockPassword}
                  onPasswordChange={setUnlockPassword}
                  disabled={isProcessing}
                />
              )}
              {toolId === "watermark" && (
                <WatermarkSettings
                  mode={watermarkMode}
                  text={watermarkText}
                  fontSize={watermarkFontSize}
                  opacity={watermarkOpacity}
                  position={watermarkPosition}
                  imageFile={watermarkImageFile}
                  onModeChange={setWatermarkMode}
                  onTextChange={setWatermarkText}
                  onFontSizeChange={setWatermarkFontSize}
                  onOpacityChange={setWatermarkOpacity}
                  onPositionChange={setWatermarkPosition}
                  onImageChange={setWatermarkImageFile}
                  disabled={isProcessing}
                />
              )}
              {toolId === "pageNumbers" && (
                <PageNumbersSettings
                  position={pageNumPosition}
                  startAt={pageNumStartAt}
                  fontSize={pageNumFontSize}
                  format={pageNumFormat}
                  onPositionChange={setPageNumPosition}
                  onStartAtChange={setPageNumStartAt}
                  onFontSizeChange={setPageNumFontSize}
                  onFormatChange={setPageNumFormat}
                  disabled={isProcessing}
                />
              )}
              {(toolId === "pdfToJpg" || toolId === "jpgToPdf" || toolId === "officeConvert") && (
                <ConvertSettings
                  tool={toolId}
                  dpi={pdfToJpgDpi}
                  direction={officeDirection}
                  targetFormat={officeTargetFormat}
                  jpgFit={jpgFit}
                  jpgOrientation={jpgOrientation}
                  onDpiChange={setPdfToJpgDpi}
                  onDirectionChange={(dir) => {
                    setOfficeDirection(dir);
                    fileUpload.clearFiles();
                  }}
                  onTargetFormatChange={setOfficeTargetFormat}
                  onJpgFitChange={setJpgFit}
                  onJpgOrientationChange={setJpgOrientation}
                  disabled={isProcessing}
                />
              )}
              {toolId === "ocr" && (
                <OcrSettings
                  languages={ocrLanguages}
                  onLanguagesChange={setOcrLanguages}
                  disabled={isProcessing}
                />
              )}
              {toolId === "organize" && (
                <OrganizeSettings
                  pages={organizePages}
                  onPagesChange={setOrganizePages}
                  disabled={isProcessing}
                />
              )}
              {toolId === "crop" && (
                <CropSettings
                  marginTop={cropMarginTop}
                  marginRight={cropMarginRight}
                  marginBottom={cropMarginBottom}
                  marginLeft={cropMarginLeft}
                  pages={cropPages}
                  onMarginTopChange={setCropMarginTop}
                  onMarginRightChange={setCropMarginRight}
                  onMarginBottomChange={setCropMarginBottom}
                  onMarginLeftChange={setCropMarginLeft}
                  onPagesChange={setCropPages}
                  disabled={isProcessing}
                />
              )}
              {toolId === "redact" && (
                <RedactSettings
                  regions={redactRegions}
                  onChange={setRedactRegions}
                  file={firstFile ?? null}
                  disabled={isProcessing}
                />
              )}
              {toolId === "editPdf" && (
                <EditPdfSettings
                  stamps={editStamps}
                  onChange={setEditStamps}
                  file={firstFile ?? null}
                  imageFile={editImageFile}
                  onImageFileChange={setEditImageFile}
                  disabled={isProcessing}
                />
              )}
              {toolId === "fillPdf" && (
                <FillPdfSettings
                  fields={formFields}
                  values={formValues}
                  detecting={detectingForms}
                  onDetect={handleDetectFormFields}
                  onValueChange={(name, value) =>
                    setFormValues((prev) => ({ ...prev, [name]: value }))
                  }
                  disabled={isProcessing}
                />
              )}
              {toolId === "htmlToPdf" && (
                <HtmlToPdfSettings
                  url={htmlUrl}
                  html={htmlContent}
                  format={htmlFormat}
                  landscape={htmlLandscape}
                  onUrlChange={setHtmlUrl}
                  onHtmlChange={setHtmlContent}
                  onFormatChange={setHtmlFormat}
                  onLandscapeChange={setHtmlLandscape}
                  disabled={isProcessing}
                />
              )}
              {(toolId === "scanToPdf" || toolId === "jpgToPdf") && toolId === "scanToPdf" && (
                <ConvertSettings
                  tool="jpgToPdf"
                  jpgFit={jpgFit}
                  jpgOrientation={jpgOrientation}
                  onJpgFitChange={setJpgFit}
                  onJpgOrientationChange={setJpgOrientation}
                  disabled={isProcessing}
                />
              )}
              {toolId === "workflow" && (
                <WorkflowSettings
                  name={workflowName}
                  steps={workflowSteps}
                  saved={savedWorkflows}
                  selectedSavedId={selectedWorkflowId}
                  onNameChange={setWorkflowName}
                  onStepsChange={setWorkflowSteps}
                  onSelectSaved={(id) => {
                    setSelectedWorkflowId(id);
                    if (!id) return;
                    const found = savedWorkflows.find((w) => w.id === id);
                    if (found) {
                      setWorkflowName(found.name);
                      setWorkflowSteps(
                        (found.steps || []).map((s: any) => ({
                          tool: s.tool,
                          options: s.options || {},
                        }))
                      );
                    }
                  }}
                  onSave={handleSaveWorkflow}
                  saving={savingWorkflow}
                  disabled={isProcessing}
                />
              )}
              {toolId === "compare" && (
                <p className="text-sm text-muted-foreground">
                  Upload two PDFs (original first, revised second). We generate a text-diff report.
                </p>
              )}
              {toolId === "merge" && (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Drag files to set the order. They join from first to last.
                </p>
              )}
              {!["split", "compress", "rotate", "protect", "unlock", "watermark", "pageNumbers", "pdfToJpg", "jpgToPdf", "officeConvert", "ocr", "merge", "organize", "crop", "redact", "editPdf", "fillPdf", "htmlToPdf", "scanToPdf", "workflow", "compare", "pdfToMarkdown", "pdfa", "repair"].includes(
                toolId
              ) && (
                <p className="text-sm text-muted-foreground">No extra options — tap the button below when you&apos;re ready.</p>
              )}
            </div>

            {(toolId === "rotate" || toolId === "watermark") && (
              <div className="rounded-2xl bg-[#d9fdd3]/80 px-3 py-2 text-xs text-slate-800 dark:bg-emerald-900/40 dark:text-emerald-100">
                Preview updates on the left as you change options.
              </div>
            )}
          </div>

          <div className="relative z-10 flex shrink-0 border-t border-border/50 bg-[#f0f2f5] px-3 py-2.5 dark:bg-[#202c33]">
            <button
              type="button"
              onClick={handleProcess}
              disabled={
                isProcessing ||
                (toolId === "htmlToPdf"
                  ? !htmlUrl.trim() && !htmlContent.trim()
                  : fileUpload.files.length === 0)
              }
              className={cn(
                "flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-bold shadow-sm transition-all active:scale-[0.98]",
                "bg-emerald-600 text-white hover:bg-emerald-700",
                "disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
              )}
            >
              {isProcessing ? (
                flowCopy.working
              ) : (
                <>
                  {flowCopy.cta}
                  <ChevronRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </section>
      </div>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <PageZoomModal
        pages={pdfPreviews.previews}
        activeIndex={zoomIndex}
        onOpenChange={setZoomIndex}
      />

      <CloudFilePickerModal
        isOpen={isAddMoreCloudOpen}
        onClose={() => setIsAddMoreCloudOpen(false)}
        onFilesSelected={(files) => fileUpload.addFiles(files)}
        accept={effectiveAccept}
        multiple={true}
        toolName={tool.name}
        onOpenDeviceFilePicker={addMoreFiles}
      />
    </div>
  );
};
