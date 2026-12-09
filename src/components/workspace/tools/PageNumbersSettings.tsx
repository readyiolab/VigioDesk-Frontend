import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface PageNumbersSettingsProps {
  position: string;
  startAt: string;
  fontSize: string;
  format: string;
  onPositionChange: (v: string) => void;
  onStartAtChange: (v: string) => void;
  onFontSizeChange: (v: string) => void;
  onFormatChange: (v: string) => void;
  disabled?: boolean;
}

const positions = [
  { value: "top-left", label: "↖" },
  { value: "top-center", label: "↑" },
  { value: "top-right", label: "↗" },
  { value: "bottom-left", label: "↙" },
  { value: "bottom-center", label: "↓" },
  { value: "bottom-right", label: "↘" },
];

export const PageNumbersSettings: React.FC<PageNumbersSettingsProps> = ({
  position,
  startAt,
  fontSize,
  format,
  onPositionChange,
  onStartAtChange,
  onFontSizeChange,
  onFormatChange,
  disabled = false,
}) => {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label className="text-xs font-semibold text-muted-foreground">Position</Label>
        <div className="grid grid-cols-3 gap-1.5 max-w-[160px]">
          {positions.map((pos) => (
            <button
              key={pos.value}
              type="button"
              onClick={() => onPositionChange(pos.value)}
              disabled={disabled}
              className={cn(
                "h-10 w-full flex items-center justify-center rounded-lg border text-sm transition-all cursor-pointer",
                position === pos.value
                  ? "border-primary bg-primary/10 text-primary font-bold"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              {pos.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="text-xs font-semibold text-muted-foreground">Start at</Label>
          <Input
            type="number"
            min="1"
            value={startAt}
            onChange={(e) => onStartAtChange(e.target.value)}
            disabled={disabled}
            className="h-9 text-sm"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs font-semibold text-muted-foreground">Font size</Label>
          <Input
            type="number"
            min="8"
            max="48"
            value={fontSize}
            onChange={(e) => onFontSizeChange(e.target.value)}
            disabled={disabled}
            className="h-9 text-sm"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold text-muted-foreground">Format</Label>
        <div className="flex gap-2">
          {[
            { value: "number", label: "1, 2, 3…" },
            { value: "page-of-total", label: "1 / N" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              onClick={() => onFormatChange(opt.value)}
              className={cn(
                "flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-all",
                format === opt.value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
