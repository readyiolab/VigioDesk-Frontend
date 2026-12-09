import React, { useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { ImagePlus, Type } from "lucide-react";

interface WatermarkSettingsProps {
  mode: "text" | "image";
  text: string;
  fontSize: string;
  opacity: string;
  position: string;
  imageFile: File | null;
  onModeChange: (mode: "text" | "image") => void;
  onTextChange: (v: string) => void;
  onFontSizeChange: (v: string) => void;
  onOpacityChange: (v: string) => void;
  onPositionChange: (v: string) => void;
  onImageChange: (file: File | null) => void;
  disabled?: boolean;
}

const positions = [
  { value: "top-left", label: "↖" },
  { value: "top", label: "↑" },
  { value: "top-right", label: "↗" },
  { value: "left", label: "←" },
  { value: "center", label: "⊕" },
  { value: "right", label: "→" },
  { value: "bottom-left", label: "↙" },
  { value: "bottom", label: "↓" },
  { value: "bottom-right", label: "↘" },
];

export const WatermarkSettings: React.FC<WatermarkSettingsProps> = ({
  mode,
  text,
  fontSize,
  opacity,
  position,
  imageFile,
  onModeChange,
  onTextChange,
  onFontSizeChange,
  onOpacityChange,
  onPositionChange,
  onImageChange,
  disabled = false,
}) => {
  const imageInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {[
          { value: "text" as const, label: "Text", icon: Type },
          { value: "image" as const, label: "Image", icon: ImagePlus },
        ].map((opt) => {
          const Icon = opt.icon;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              onClick={() => onModeChange(opt.value)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold",
                mode === opt.value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:bg-muted"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {opt.label}
            </button>
          );
        })}
      </div>

      {mode === "text" ? (
        <div className="space-y-2">
          <Label className="text-xs font-semibold text-muted-foreground">Watermark Text</Label>
          <Input
            type="text"
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            disabled={disabled}
            placeholder="e.g. CONFIDENTIAL"
            className="h-9 text-sm"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <Label className="text-xs font-semibold text-muted-foreground">Watermark image</Label>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,.png,.jpg,.jpeg"
            className="hidden"
            disabled={disabled}
            onChange={(e) => onImageChange(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => imageInputRef.current?.click()}
            className="flex w-full items-center justify-center rounded-xl border border-dashed px-3 py-4 text-xs font-medium text-muted-foreground hover:bg-muted"
          >
            {imageFile ? imageFile.name : "Choose PNG or JPG"}
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {mode === "text" && (
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-muted-foreground">Font Size</Label>
            <Input
              type="number"
              min="12"
              max="120"
              value={fontSize}
              onChange={(e) => onFontSizeChange(e.target.value)}
              disabled={disabled}
              className="h-9 text-sm"
            />
          </div>
        )}
        <div className={cn("space-y-2", mode === "image" && "col-span-2")}>
          <Label className="text-xs font-semibold text-muted-foreground">Opacity</Label>
          <Input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={opacity}
            onChange={(e) => onOpacityChange(e.target.value)}
            disabled={disabled}
            className="h-9 w-full accent-primary cursor-pointer"
          />
          <span className="text-[10px] text-muted-foreground font-medium">
            {Math.round(parseFloat(opacity) * 100)}%
          </span>
        </div>
      </div>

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
    </div>
  );
};
