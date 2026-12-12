import { useMemo, useState } from "react";
import { FileCode2, FileSpreadsheet, ListTree, Search, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DIAGRAM_TEMPLATES,
  type DiagramTemplate,
  type TemplateCategory,
} from "@/lib/diagram/templates";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  onSelectBlank: () => void;
  onSelectTemplate: (template: DiagramTemplate) => void;
  onStartFromMermaid: () => void;
  onStartFromOutline: () => void;
  onStartFromCsv: () => void;
  onStartFromAi: () => void;
};

const CATEGORIES: ("All" | TemplateCategory)[] = [
  "All",
  "Basic",
  "Flowcharts",
  "UML",
  "Cloud",
  "Business",
  "Wireframes",
];

export function TemplateGalleryModal({
  open,
  onClose,
  onSelectBlank,
  onSelectTemplate,
  onStartFromMermaid,
  onStartFromOutline,
  onStartFromCsv,
  onStartFromAi,
}: Props) {
  const [cat, setCat] = useState<"All" | TemplateCategory>("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DIAGRAM_TEMPLATES.filter((t) => {
      if (cat !== "All" && t.category !== cat) return false;
      if (
        q &&
        !t.name.toLowerCase().includes(q) &&
        !t.description.toLowerCase().includes(q) &&
        !t.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [cat, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-label="New Diagram & Templates"
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#cfd8e3] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#e2e8f0] px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-[#0f172a]">New Diagram / Templates</h2>
            <p className="text-[11px] text-[#64748b]">
              Start blank, pick a template, or generate from text, Mermaid, CSV, or AI
            </p>
          </div>
          <button type="button" className="rounded p-1 hover:bg-[#f1f5f9]" onClick={onClose}>
            <X className="size-4" />
          </button>
        </div>

        {/* Start from strip (draw.io New dialog) */}
        <div className="grid grid-cols-2 gap-2 border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 sm:grid-cols-5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 justify-start gap-1.5 bg-white text-xs"
            onClick={() => {
              onSelectBlank();
              onClose();
            }}
          >
            Blank diagram
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 justify-start gap-1.5 bg-white text-xs"
            onClick={() => {
              onClose();
              onStartFromOutline();
            }}
          >
            <ListTree className="size-3.5 text-[#2563eb]" />
            From text
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 justify-start gap-1.5 bg-white text-xs"
            onClick={() => {
              onClose();
              onStartFromMermaid();
            }}
          >
            <FileCode2 className="size-3.5 text-[#7c3aed]" />
            From Mermaid
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 justify-start gap-1.5 bg-white text-xs"
            onClick={() => {
              onClose();
              onStartFromCsv();
            }}
          >
            <FileSpreadsheet className="size-3.5 text-[#059669]" />
            From CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 justify-start gap-1.5 border-[#bfdbfe] bg-[#eff6ff] text-xs text-[#1d4ed8]"
            onClick={() => {
              onClose();
              onStartFromAi();
            }}
          >
            <Sparkles className="size-3.5" />
            Generate AI
          </Button>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* Categories sidebar */}
          <nav className="w-36 shrink-0 space-y-0.5 border-r border-[#e2e8f0] bg-[#f8fafc] p-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={cn(
                  "flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-xs transition",
                  cat === c
                    ? "bg-[#eff6ff] font-semibold text-[#1d4ed8]"
                    : "text-[#475569] hover:bg-white"
                )}
              >
                {c}
              </button>
            ))}
          </nav>

          {/* Template cards */}
          <div className="flex min-h-0 flex-1 flex-col p-4">
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94a3b8]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search templates…"
                className="h-8 pl-8 text-xs"
              />
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto sm:grid-cols-2 md:grid-cols-3">
              {filtered.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onSelectTemplate(tpl);
                    onClose();
                  }}
                  className="flex flex-col items-start rounded-lg border border-[#e2e8f0] bg-white p-3 text-left transition hover:border-[#3b82f6] hover:bg-[#f8fafc]"
                >
                  <div className="mb-2 flex h-20 w-full items-center justify-center rounded border border-[#e2e8f0] bg-[#f8fafc]">
                    <span className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-[#475569] shadow-xs">
                      {tpl.category}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#0f172a]">{tpl.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-[#64748b]">
                    {tpl.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
