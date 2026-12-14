import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { PdfPageAnnotator } from "./PdfPageAnnotator";

export type EditStampDraft = {
  page: string;
  x: string;
  y: string;
  text: string;
  fontSize: string;
  color: string;
  type?: "text" | "image";
  width?: string;
  height?: string;
};

interface EditPdfSettingsProps {
  stamps: EditStampDraft[];
  onChange: (stamps: EditStampDraft[]) => void;
  file?: File | null;
  imageFile?: File | null;
  onImageFileChange?: (file: File | null) => void;
  disabled?: boolean;
}

export const EditPdfSettings: React.FC<EditPdfSettingsProps> = ({
  stamps,
  onChange,
  file,
  imageFile,
  onImageFileChange,
  disabled,
}) => {
  const update = (index: number, key: keyof EditStampDraft, value: string) => {
    onChange(stamps.map((s, i) => (i === index ? { ...s, [key]: value } : s)));
  };

  const activeIndex = stamps.length - 1;
  const active = stamps[activeIndex];

  return (
    <div className="space-y-4">
      <PdfPageAnnotator
        file={file ?? null}
        mode="edit"
        stampMarkers={stamps.map((s) => ({
          page: parseInt(s.page, 10) || 1,
          x: parseFloat(s.x) || 0,
          y: parseFloat(s.y) || 0,
          label: s.type === "image" ? "Image" : s.text || "Text",
        }))}
        onPlaceStamp={(page, x, y) => {
          if (!stamps.length) {
            onChange([
              {
                page: String(page),
                x: String(Number(x.toFixed(4))),
                y: String(Number(y.toFixed(4))),
                text: "Approved",
                fontSize: "14",
                color: "#111827",
                type: "text",
              },
            ]);
            return;
          }
          // Update the last stamp's position (current stamp being placed)
          onChange(
            stamps.map((s, i) =>
              i === activeIndex
                ? {
                    ...s,
                    page: String(page),
                    x: String(Number(x.toFixed(4))),
                    y: String(Number(y.toFixed(4))),
                  }
                : s
            )
          );
        }}
        disabled={disabled}
      />

      <div className="space-y-2 rounded-xl border p-3">
        <Label className="text-[10px] text-muted-foreground">Stamp image (optional)</Label>
        <Input
          type="file"
          accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
          disabled={disabled}
          className="h-9 text-xs"
          onChange={(e) => onImageFileChange?.(e.target.files?.[0] ?? null)}
        />
        {imageFile && (
          <p className="text-[10px] text-muted-foreground truncate">{imageFile.name}</p>
        )}
        {imageFile && active && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            onClick={() => {
              onChange(
                stamps.map((s, i) =>
                  i === activeIndex
                    ? { ...s, type: "image", text: "", width: s.width || "0.25", height: s.height || "0.12" }
                    : s
                )
              );
            }}
          >
            Use image for current stamp
          </Button>
        )}
      </div>

      {stamps.map((stamp, i) => (
        <div key={i} className="rounded-xl border p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">
              Stamp {i + 1}
              {stamp.type === "image" ? " (image)" : ""}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled || stamps.length === 1}
              onClick={() => onChange(stamps.filter((_, idx) => idx !== i))}
            >
              Remove
            </Button>
          </div>
          {stamp.type !== "image" && (
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Text</Label>
              <Input
                value={stamp.text}
                onChange={(e) => update(i, "text", e.target.value)}
                disabled={disabled}
                className="h-8 text-xs"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Font size</Label>
              <Input
                value={stamp.fontSize}
                onChange={(e) => update(i, "fontSize", e.target.value)}
                disabled={disabled || stamp.type === "image"}
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Color</Label>
              <Input
                type="color"
                value={stamp.color || "#111827"}
                onChange={(e) => update(i, "color", e.target.value)}
                disabled={disabled || stamp.type === "image"}
                className="h-8 text-xs"
              />
            </div>
            {stamp.type === "image" && (
              <>
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">Width (0–1)</Label>
                  <Input
                    value={stamp.width || "0.25"}
                    onChange={(e) => update(i, "width", e.target.value)}
                    disabled={disabled}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">Height (0–1)</Label>
                  <Input
                    value={stamp.height || "0.12"}
                    onChange={(e) => update(i, "height", e.target.value)}
                    disabled={disabled}
                    className="h-8 text-xs"
                  />
                </div>
              </>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground">
            Page {stamp.page} · x {stamp.x} · y {stamp.y}
          </p>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() =>
          onChange([
            ...stamps,
            {
              page: active?.page || "1",
              x: "0.1",
              y: "0.1",
              text: "Note",
              fontSize: "14",
              color: "#111827",
              type: "text",
            },
          ])
        }
      >
        Add another stamp
      </Button>
    </div>
  );
};
