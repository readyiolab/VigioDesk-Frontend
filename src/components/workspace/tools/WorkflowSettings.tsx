import React from "react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const STEP_TOOLS = [
  "compress",
  "rotate",
  "watermark",
  "pageNumbers",
  "organize",
  "crop",
  "redact",
  "ocr",
  "protect",
  "unlock",
  "pdfa",
  "repair",
  "pdfToMarkdown",
] as const;

export type WorkflowStepDraft = { tool: string; options: Record<string, any> };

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
            onChange={(e) =>
              onStepsChange(steps.map((s, idx) => (idx === i ? { ...s, tool: e.target.value } : s)))
            }
            className="h-9 flex-1 rounded-xl border bg-background px-2 text-xs"
          >
            {STEP_TOOLS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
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
        onClick={() => onStepsChange([...steps, { tool: "compress", options: { quality: "medium" } }])}
      >
        Add step
      </Button>
    </div>

    <Button type="button" size="sm" disabled={disabled || saving} onClick={onSave}>
      {saving ? "Saving…" : "Save workflow"}
    </Button>
  </div>
);
