import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export type FormFieldInfo = {
  name: string;
  type: string;
  options?: string[];
};

interface FillPdfSettingsProps {
  fields: FormFieldInfo[];
  values: Record<string, string>;
  detecting: boolean;
  onDetect: () => void;
  onValueChange: (name: string, value: string) => void;
  disabled?: boolean;
}

export const FillPdfSettings: React.FC<FillPdfSettingsProps> = ({
  fields,
  values,
  detecting,
  onDetect,
  onValueChange,
  disabled,
}) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between gap-2">
      <p className="text-[11px] text-muted-foreground leading-relaxed">
        Upload a fillable (AcroForm) PDF, detect fields, then enter values. Scanned PDFs
        without form fields need OCR first — they cannot be filled here.
      </p>
      <Button type="button" size="sm" variant="outline" disabled={disabled || detecting} onClick={onDetect}>
        {detecting ? <Spinner className="size-3.5" /> : null}
        Detect fields
      </Button>
    </div>

    {fields.length === 0 ? (
      <p className="text-xs text-muted-foreground">
        No fields detected yet. If detect finds none, this PDF is not fillable (flat or scanned).
      </p>
    ) : (
      <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
        {fields.map((field) => (
          <div key={field.name} className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">
              {field.name}
              <span className="ml-1 font-normal opacity-70">({field.type})</span>
            </Label>
            {field.type === "checkbox" ? (
              <button
                type="button"
                disabled={disabled}
                onClick={() =>
                  onValueChange(field.name, values[field.name] === "true" ? "false" : "true")
                }
                className="rounded-lg border px-3 py-2 text-xs font-semibold"
              >
                {values[field.name] === "true" ? "Checked" : "Unchecked"}
              </button>
            ) : field.type === "dropdown" || field.type === "radio" ? (
              field.options && field.options.length > 0 ? (
                <select
                  value={values[field.name] ?? ""}
                  disabled={disabled}
                  onChange={(e) => onValueChange(field.name, e.target.value)}
                  className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                >
                  <option value="">Select…</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  value={values[field.name] ?? ""}
                  onChange={(e) => onValueChange(field.name, e.target.value)}
                  disabled={disabled}
                  placeholder="Enter exact option value"
                  className="h-8 text-xs"
                />
              )
            ) : (
              <Input
                value={values[field.name] ?? ""}
                onChange={(e) => onValueChange(field.name, e.target.value)}
                disabled={disabled}
                className="h-8 text-xs"
              />
            )}
          </div>
        ))}
      </div>
    )}
  </div>
);
