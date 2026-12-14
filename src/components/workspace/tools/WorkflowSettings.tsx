import React from "react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Steps that can run with sensible defaults (no empty required options). */
const STEP_TOOLS = [
  { id: "compress", label: "Compress", options: { quality: "medium" } },
  { id: "rotate", label: "Rotate", options: { angle: 90 } },
  { id: "pageNumbers", label: "Page numbers", options: { position: "bottom-center", startAt: 1 } },
  { id: "ocr", label: "OCR", options: { languages: ["eng"] } },
  { id: "repair", label: "Repair", options: { force: false } },
  { id: "pdfa", label: "PDF/A", options: { level: "2b" } },
  { id: "pdfToMarkdown", label: "PDF to Markdown", options: { structured: true } },
  {
    id: "watermark",
    label: "Watermark",
    options: { text: "CONFIDENTIAL", opacity: 0.3, fontSize: 48, position: "center" },
  },
] as const;

export type WorkflowStepDraft = { tool: string; options: Record<string, any> };

function defaultsFor(toolId: string): Record<string, any> {
  const found = STEP_TOOLS.find((t) => t.id === toolId);
  return found ? { ...found.options } : {};
}

interface WorkflowSettingsProps {
  name: string;
  steps: WorkflowStepDraft[];
  saved: { id: string; name: string }[];
  selectedSavedId: string | null;
  onNameChange: (v: string) => void;
  onStepsChange: (steps: WorkflowStepDraft[]) => void;
  onSelectSaved: (id: string | null) => void;
  onSave: () => void;
  saving?: boolean;
  disabled?: boolean;
}

export const WorkflowSettings: React.FC<WorkflowSettingsProps> = ({
  name,
  steps,
  saved,
  selectedSavedId,
  onNameChange,
  onStepsChange,
  onSelectSaved,
  onSave,
  saving,
  disabled,
}) => (
  <div className="space-y-4">
    <p className="text-[11px] text-muted-foreground leading-relaxed">
      Chain tools that work with default settings. Steps that need custom page lists, passwords, or
      redaction boxes are not listed here — run those from their own workspace tools.
    </p>

    {saved.length > 0 && (
      <div className="space-y-2">
        <Label className="text-xs font-semibold text-muted-foreground">Saved workflows</Label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSelectSaved(null)}
            className={cn(
              "rounded-full border px-3 py-1 text-[11px] font-semibold",
              !selectedSavedId ? "border-primary bg-primary/10 text-primary" : "border-border"
            )}
          >
            New
          </button>
          {saved.map((w) => (
            <button
              key={w.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectSaved(w.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] font-semibold",
                selectedSavedId === w.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border"
              )}
            >
              {w.name}
            </button>
          ))}
        </div>
      </div>
    )}

    <div className="space-y-2">
      <Label className="text-xs font-semibold text-muted-foreground">Workflow name</Label>
      <Input
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        disabled={disabled}
        className="h-9 text-sm"
        placeholder="e.g. Compress then OCR"
      />
    </div>

    <div className="space-y-2">
      <Label className="text-xs font-semibold text-muted-foreground">Steps</Label>
      {steps.map((step, i) => (
        <div key={i} className="flex items-center gap-2">
          <select
            value={step.tool}
            disabled={disabled}
            onChange={(e) => {
              const tool = e.target.value;
              onStepsChange(
                steps.map((s, idx) =>
                  idx === i ? { tool, options: defaultsFor(tool) } : s
                )
              );
            }}
            className="h-9 flex-1 rounded-xl border bg-background px-2 text-xs"
          >
            {STEP_TOOLS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
            {/* Keep unknown saved tools selectable so loading old workflows does not blank */}
            {!STEP_TOOLS.some((t) => t.id === step.tool) && step.tool && (
              <option value={step.tool}>{step.tool} (unsupported)</option>
            )}
          </select>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled || steps.length === 1}
            onClick={() => onStepsChange(steps.filter((_, idx) => idx !== i))}
          >
            Remove
          </Button>
        </div>
      ))}
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled || steps.length >= 8}
        onClick={() =>
          onStepsChange([...steps, { tool: "compress", options: defaultsFor("compress") }])
        }
      >
        Add step
      </Button>
    </div>

    <Button type="button" size="sm" disabled={disabled || saving} onClick={onSave}>
      {saving ? "Saving…" : "Save workflow"}
    </Button>
  </div>
);
