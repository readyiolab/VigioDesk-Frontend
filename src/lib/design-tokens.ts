import {
  Scissors,
  GitMerge,
  Minimize,
  RotateCw,
  Lock,
  Unlock,
  ImagePlus,
  Images,
  Bookmark,
  FileSpreadsheet,
  FileSignature,
  FileText,
  MessageSquare,
  Lightbulb,
  ScanText,
  Hash,
  Layers,
  Crop,
  Square,
  PenLine,
  FormInput,
  Languages,
  FileCode2,
  GitCompare,
  Globe,
  Archive,
  Wrench,
  Camera,
  Workflow,
  type LucideIcon,
} from "lucide-react";

// ─── Tool Configuration ─────────────────────────────────────────────────────

export interface ToolConfig {
  id: string;
  name: string;
  desc: string;
  icon: LucideIcon;
  accent: string;       // Tailwind bg color for icon container
  accentText: string;   // Tailwind text color for icon
  gradient: string;     // Gradient for card hover/background
  accept: string;       // File input accept string
  multiple: boolean;    // Whether multiple files are allowed
  categories: string[];
  /**
   * Where the card navigates. Defaults to `/workspace/<id>`.
   *
   * Every other tool is a stateless job: upload → queue → download, all driven
   * by ToolWorkspace from the `id`. E-signature is not — it owns durable
   * documents, recipients and a multi-session flow, and lives at its own route.
   * Without this escape hatch its card would land on /workspace/esign and
   * ToolWorkspace would try to enqueue a job the backend has never heard of.
   */
  route?: string;
  /** Card shows a "Sign in" hint and the route is behind ProtectedRoute. */
  requiresAuth?: boolean;
}

/** Resolves a tool's destination. Use this instead of building the URL inline. */
export function getToolRoute(tool: ToolConfig): string {
  return tool.route ?? `/workspace/${tool.id}`;
}

export const TOOLS: ToolConfig[] = [
  {
    id: "summarize",
    name: "Summarize PDF",
    desc: "Get an instant, faithful AI summary of any PDF document.",
    icon: FileText,
    accent: "bg-fuchsia-50 dark:bg-fuchsia-950/30",
    accentText: "text-fuchsia-500",
    gradient: "from-fuchsia-500/10 to-fuchsia-500/5",
    // Unused — its own route does its own PDF-only validation.
    accept: ".pdf",
    multiple: false,
    categories: ["All", "PDF Intelligence"],
    route: "/ai/summarize",
    requiresAuth: true,
  },
  {
    id: "chatpdf",
    name: "Chat with PDF",
    desc: "Ask questions and get answers grounded in your document.",
    icon: MessageSquare,
    accent: "bg-emerald-50 dark:bg-emerald-950/30",
    accentText: "text-emerald-500",
    gradient: "from-emerald-500/10 to-emerald-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "PDF Intelligence"],
    route: "/ai/chat",
    requiresAuth: true,
  },
  {
    id: "explain",
    name: "Explain PDF",
    desc: "Turn a dense or confusing document into plain language.",
    icon: Lightbulb,
    accent: "bg-sky-50 dark:bg-sky-950/30",
    accentText: "text-sky-500",
    gradient: "from-sky-500/10 to-sky-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "PDF Intelligence"],
    route: "/ai/explain",
    requiresAuth: true,
  },
  {
    id: "esign",
    name: "eSign PDF",
    desc: "Send documents for legally-binding signature, with a full audit trail.",
    icon: FileSignature,
    accent: "bg-blue-50 dark:bg-blue-950/30",
    accentText: "text-blue-500",
    gradient: "from-blue-500/10 to-blue-500/5",
    // Unused — this tool never reaches ToolWorkspace's uploader (see `route`),
    // which does its own PDF-only validation on the signing dashboard.
    accept: ".pdf",
    multiple: false,
    categories: ["All", "PDF Security"],
    route: "/sign",
    requiresAuth: true,
  },
  {
    id: "merge",
    name: "Merge PDF",
    desc: "Combine PDFs in the order you want with the easiest PDF merger available.",
    icon: GitMerge,
    accent: "bg-red-50 dark:bg-red-950/30",
    accentText: "text-red-500",
    gradient: "from-red-500/10 to-red-500/5",
    accept: ".pdf",
    multiple: true,
    categories: ["All", "Organize PDF"],
  },
  {
    id: "split",
    name: "Split PDF",
    desc: "Separate one page or a whole set for easy conversion into independent PDF files.",
    icon: Scissors,
    accent: "bg-orange-50 dark:bg-orange-950/30",
    accentText: "text-orange-500",
    gradient: "from-orange-500/10 to-orange-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Organize PDF"],
  },
  {
    id: "compress",
    name: "Compress PDF",
    desc: "Reduce file size while optimizing for maximal PDF quality.",
    icon: Minimize,
    accent: "bg-emerald-50 dark:bg-emerald-950/30",
    accentText: "text-emerald-500",
    gradient: "from-emerald-500/10 to-emerald-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Optimize PDF"],
  },
  {
    id: "rotate",
    name: "Rotate PDF",
    desc: "Rotate your PDFs pages in the direction you require.",
    icon: RotateCw,
    accent: "bg-amber-50 dark:bg-amber-950/30",
    accentText: "text-amber-500",
    gradient: "from-amber-500/10 to-amber-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Organize PDF"],
  },
  {
    id: "protect",
    name: "Protect PDF",
    desc: "Secure files with strong passwords and access restrictions.",
    icon: Lock,
    accent: "bg-rose-50 dark:bg-rose-950/30",
    accentText: "text-rose-500",
    gradient: "from-rose-500/10 to-rose-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "PDF Security"],
  },
  {
    id: "unlock",
    name: "Unlock PDF",
    desc: "Remove password security from a PDF you own so you can use it freely.",
    icon: Unlock,
    accent: "bg-orange-50 dark:bg-orange-950/30",
    accentText: "text-orange-500",
    gradient: "from-orange-500/10 to-orange-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "PDF Security"],
  },
  {
    id: "jpgToPdf",
    name: "JPG to PDF",
    desc: "Convert images like JPG, PNG, and WebP into clean PDFs.",
    icon: ImagePlus,
    accent: "bg-pink-50 dark:bg-pink-950/30",
    accentText: "text-pink-500",
    gradient: "from-pink-500/10 to-pink-500/5",
    accept: "image/jpeg,image/png,image/webp",
    multiple: true,
    categories: ["All", "Convert PDF"],
  },
  {
    id: "pdfToJpg",
    name: "PDF to JPG",
    desc: "Extract all pages of a PDF as individual JPG images.",
    icon: Images,
    accent: "bg-purple-50 dark:bg-purple-950/30",
    accentText: "text-purple-500",
    gradient: "from-purple-500/10 to-purple-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Convert PDF"],
  },
  {
    id: "watermark",
    name: "Watermark PDF",
    desc: "Stamp an image or text overlay onto your PDF document.",
    icon: Bookmark,
    accent: "bg-violet-50 dark:bg-violet-950/30",
    accentText: "text-violet-500",
    gradient: "from-violet-500/10 to-violet-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Edit PDF"],
  },
  {
    id: "pageNumbers",
    name: "Page numbers",
    desc: "Add page numbers to every page with position and format controls.",
    icon: Hash,
    accent: "bg-cyan-50 dark:bg-cyan-950/30",
    accentText: "text-cyan-500",
    gradient: "from-cyan-500/10 to-cyan-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Edit PDF"],
  },
  {
    id: "officeConvert",
    name: "Office Convert",
    desc: "Convert Word, Excel, and PowerPoint to PDF — or PDF back to Office formats.",
    icon: FileSpreadsheet,
    accent: "bg-teal-50 dark:bg-teal-950/30",
    accentText: "text-teal-500",
    gradient: "from-teal-500/10 to-teal-500/5",
    accept: ".pdf,.docx,.pptx,.xlsx,.doc,.ppt,.xls,.odt,.odp,.ods",
    multiple: false,
    categories: ["All", "Convert PDF"],
  },
  {
    id: "ocr",
    name: "OCR PDF",
    desc: "Convert scanned PDFs or images into searchable, selectable documents.",
    icon: ScanText,
    accent: "bg-sky-50 dark:bg-sky-950/30",
    accentText: "text-sky-500",
    gradient: "from-sky-500/10 to-sky-500/5",
    accept: ".pdf,image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
    multiple: false,
    categories: ["All", "Convert PDF", "PDF Intelligence"],
  },
  {
    id: "organize",
    name: "Organize PDF",
    desc: "Reorder or delete pages — keep only the pages you want, in any order.",
    icon: Layers,
    accent: "bg-lime-50 dark:bg-lime-950/30",
    accentText: "text-lime-600",
    gradient: "from-lime-500/10 to-lime-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Organize PDF"],
  },
  {
    id: "crop",
    name: "Crop PDF",
    desc: "Trim page margins or keep a selected area across one page or the whole document.",
    icon: Crop,
    accent: "bg-amber-50 dark:bg-amber-950/30",
    accentText: "text-amber-600",
    gradient: "from-amber-500/10 to-amber-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Edit PDF"],
  },
  {
    id: "redact",
    name: "Redact PDF",
    desc: "Search any text and cover matches with black boxes, or draw boxes by hand.",
    icon: Square,
    accent: "bg-stone-100 dark:bg-stone-900/40",
    accentText: "text-stone-700 dark:text-stone-300",
    gradient: "from-stone-500/10 to-stone-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "PDF Security", "Edit PDF"],
  },
  {
    id: "editPdf",
    name: "Edit PDF",
    desc: "Click to place text or image stamps on pages — labels, notes, and simple annotations.",
    icon: PenLine,
    accent: "bg-indigo-50 dark:bg-indigo-950/30",
    accentText: "text-indigo-500",
    gradient: "from-indigo-500/10 to-indigo-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Edit PDF"],
  },
  {
    id: "fillPdf",
    name: "PDF Forms",
    desc: "Detect fillable form fields, enter values, and download a flattened PDF.",
    icon: FormInput,
    accent: "bg-blue-50 dark:bg-blue-950/30",
    accentText: "text-blue-600",
    gradient: "from-blue-500/10 to-blue-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Edit PDF"],
  },
  {
    id: "pdfToMarkdown",
    name: "PDF to Markdown",
    desc: "Extract PDF text into a Markdown file for notes, docs, and LLMs.",
    icon: FileCode2,
    accent: "bg-zinc-100 dark:bg-zinc-900/40",
    accentText: "text-zinc-700 dark:text-zinc-300",
    gradient: "from-zinc-500/10 to-zinc-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Convert PDF", "PDF Intelligence"],
  },
  {
    id: "compare",
    name: "Compare PDF",
    desc: "Compare two PDFs and download a textual difference report.",
    icon: GitCompare,
    accent: "bg-fuchsia-50 dark:bg-fuchsia-950/30",
    accentText: "text-fuchsia-600",
    gradient: "from-fuchsia-500/10 to-fuchsia-500/5",
    accept: ".pdf",
    multiple: true,
    categories: ["All", "PDF Intelligence"],
  },
  {
    id: "htmlToPdf",
    name: "HTML to PDF",
    desc: "Convert a webpage URL or HTML snippet into a clean PDF.",
    icon: Globe,
    accent: "bg-emerald-50 dark:bg-emerald-950/30",
    accentText: "text-emerald-600",
    gradient: "from-emerald-500/10 to-emerald-500/5",
    accept: "",
    multiple: false,
    categories: ["All", "Convert PDF"],
  },
  {
    id: "pdfa",
    name: "PDF to PDF/A",
    desc: "Convert to PDF/A for long-term archival compliance.",
    icon: Archive,
    accent: "bg-slate-100 dark:bg-slate-900/40",
    accentText: "text-slate-700 dark:text-slate-300",
    gradient: "from-slate-500/10 to-slate-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Convert PDF"],
  },
  {
    id: "repair",
    name: "Repair PDF",
    desc: "Attempt to repair a damaged or corrupt PDF and recover content.",
    icon: Wrench,
    accent: "bg-yellow-50 dark:bg-yellow-950/30",
    accentText: "text-yellow-700",
    gradient: "from-yellow-500/10 to-yellow-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Repair PDF"],
  },
  {
    id: "scanToPdf",
    name: "Scan to PDF",
    desc: "Turn phone or scanner images into a clean multi-page PDF.",
    icon: Camera,
    accent: "bg-sky-50 dark:bg-sky-950/30",
    accentText: "text-sky-600",
    gradient: "from-sky-500/10 to-sky-500/5",
    accept:
      "image/jpeg,image/png,image/webp,image/tiff,.jpg,.jpeg,.png,.webp,.tif,.tiff",
    multiple: true,
    categories: ["All", "Convert PDF"],
  },
  {
    id: "workflow",
    name: "Create a workflow",
    desc: "Chain PDF tools into a reusable multi-step workflow and run it anytime.",
    icon: Workflow,
    accent: "bg-violet-50 dark:bg-violet-950/30",
    accentText: "text-violet-600",
    gradient: "from-violet-500/10 to-violet-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "Organize PDF"],
  },
  {
    id: "translate",
    name: "Translate PDF",
    desc: "AI-powered translation that keeps document meaning clear and structured.",
    icon: Languages,
    accent: "bg-rose-50 dark:bg-rose-950/30",
    accentText: "text-rose-500",
    gradient: "from-rose-500/10 to-rose-500/5",
    accept: ".pdf",
    multiple: false,
    categories: ["All", "PDF Intelligence"],
    route: "/ai/translate",
    requiresAuth: true,
  },
];

export const TOOL_CATEGORIES = [
  "All",
  "Organize PDF",
  "Optimize PDF",
  "Repair PDF",
  "Convert PDF",
  "Edit PDF",
  "PDF Security",
  "PDF Intelligence",
];

/** Legacy / SEO kebab slugs → canonical tool ids used by /workspace/:tool */
const TOOL_ID_ALIASES: Record<string, string> = {
  "pdf-to-jpg": "pdfToJpg",
  "jpg-to-pdf": "jpgToPdf",
  "office-convert": "officeConvert",
  "office-to-pdf": "officeConvert",
  "page-numbers": "pageNumbers",
  unlock: "unlock",
  "edit-pdf": "editPdf",
  "fill-pdf": "fillPdf",
  forms: "fillPdf",
  optimize: "compress",
  "optimize-pdf": "compress",
  "html-to-pdf": "htmlToPdf",
  "pdf-to-markdown": "pdfToMarkdown",
  "pdf-to-pdfa": "pdfa",
  "pdfa": "pdfa",
  "scan-to-pdf": "scanToPdf",
  "compare-pdf": "compare",
  "repair-pdf": "repair",
};

export function getToolById(id: string): ToolConfig | undefined {
  const canonical = TOOL_ID_ALIASES[id] ?? id;
  return TOOLS.find((t) => t.id === canonical);
}

export function getToolTitle(tool: string): string {
  const found = TOOLS.find((t) => t.id === tool);
  return found ? found.name : tool;
}

// ─── File Helpers ────────────────────────────────────────────────────────────

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export function formatFilenameFromKey(key: string): string {
  if (!key) return "";
  const parts = key.split("/");
  const filename = parts[parts.length - 1];
  const uuidMatch = filename.indexOf("_");
  if (uuidMatch !== -1) {
    return filename.substring(uuidMatch + 1);
  }
  return filename;
}

// ─── Processing Steps ────────────────────────────────────────────────────────

export type ProcessingStep = "idle" | "upload" | "queue" | "poll" | "done" | "failed";

/** Consumer-facing phases (maps upload/queue/poll → middle “Working” step in UI) */
export const PROCESSING_STEPS = [
  { key: "upload" as const, label: "Select", desc: "Files selected" },
  { key: "queue" as const, label: "Working", desc: "Preparing your files" },
  { key: "poll" as const, label: "Working", desc: "Working on your PDF" },
  { key: "done" as const, label: "Download", desc: "Your PDF is ready" },
];

// ─── API Constants ───────────────────────────────────────────────────────────

export const S3_BASE_URL = "https://igrowbig.blr1.digitaloceanspaces.com";
export const MAX_POLL_ATTEMPTS = 60;
export const POLL_INTERVAL_MS = 1200;
