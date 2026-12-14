import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface ConvertSettingsProps {
  tool: string;
  dpi?: string;
  direction?: string;
  targetFormat?: string;
  jpgFit?: string;
  jpgOrientation?: string;
  onDpiChange?: (dpi: string) => void;
  onDirectionChange?: (dir: string) => void;
  onTargetFormatChange?: (fmt: string) => void;
  onJpgFitChange?: (fit: string) => void;
  onJpgOrientationChange?: (o: string) => void;
  disabled?: boolean;
}

export const ConvertSettings: React.FC<ConvertSettingsProps> = ({
  tool,
  dpi = "150",
  direction = "to-pdf",
  targetFormat = "docx",
  jpgFit = "contain",
  jpgOrientation = "portrait",
  onDpiChange,
  onDirectionChange,
  onTargetFormatChange,
  onJpgFitChange,
  onJpgOrientationChange,
  disabled = false,
}) => {
  if (tool === "pdfToJpg") {
    return (
      <div className="space-y-2">
        <Label className="text-xs font-semibold text-muted-foreground">
          Image Quality (DPI)
        </Label>
        <Input
          type="number"
          min="72"
          max="600"
          value={dpi}
          onChange={(e) => onDpiChange?.(e.target.value)}
          disabled={disabled}
          className="h-9 text-sm"
        />
        <p className="text-[10px] text-muted-foreground">
          Higher DPI = better quality but larger files. 150 is recommended for general use.
        </p>
      </div>
    );
  }

  if (tool === "jpgToPdf") {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label className="text-xs font-semibold text-muted-foreground">Fit</Label>
          <div className="flex gap-2">
            {[
              { value: "contain", label: "Fit inside" },
              { value: "cover", label: "Fill page" },
              { value: "fill", label: "Stretch" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                onClick={() => onJpgFitChange?.(opt.value)}
                className={cn(
                  "flex-1 rounded-xl border px-2 py-2 text-[11px] font-semibold",
                  jpgFit === opt.value
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Label className="text-xs font-semibold text-muted-foreground">Orientation</Label>
          <div className="flex gap-2">
            {[
              { value: "portrait", label: "Portrait" },
              { value: "landscape", label: "Landscape" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                onClick={() => onJpgOrientationChange?.(opt.value)}
                className={cn(
                  "flex-1 rounded-xl border px-2 py-2 text-[11px] font-semibold",
                  jpgOrientation === opt.value
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tool === "officeConvert") {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label className="text-xs font-semibold text-muted-foreground">Direction</Label>
          <div className="flex gap-2">
            {[
              { value: "to-pdf", label: "Office → PDF" },
              { value: "from-pdf", label: "PDF → Office" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                onClick={() => onDirectionChange?.(opt.value)}
                className={cn(
                  "flex-1 rounded-xl border px-2 py-2 text-[11px] font-semibold",
                  direction === opt.value
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {direction === "from-pdf" ? (
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-muted-foreground">Output format</Label>
            <div className="flex gap-2">
              {[
                { value: "docx", label: "Word" },
                { value: "pptx", label: "PowerPoint" },
                { value: "xlsx", label: "Excel" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  disabled={disabled}
                  onClick={() => onTargetFormatChange?.(opt.value)}
                  className={cn(
                    "flex-1 rounded-xl border px-2 py-2 text-[11px] font-semibold",
                    targetFormat === opt.value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Upload a PDF. Layout conversion is best-effort via LibreOffice.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border bg-muted/50 p-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Upload Word, Excel, or PowerPoint (.docx, .xlsx, .pptx, or legacy .doc / .xls / .ppt;
              ODF .odt / .ods / .odp also work). Conversion uses LibreOffice on the server.
            </p>
          </div>
        )}
      </div>
    );
  }

  return null;
};
