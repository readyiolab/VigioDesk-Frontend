import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export type EditStampDraft = {
  page: string;
  x: string;
  y: string;
  text: string;
  fontSize: string;
  color: string;
};

interface EditPdfSettingsProps {
  stamps: EditStampDraft[];
  onChange: (stamps: EditStampDraft[]) => void;
  disabled?: boolean;
}

export const EditPdfSettings: React.FC<EditPdfSettingsProps> = ({ stamps, onChange, disabled }) => {
  const update = (index: number, key: keyof EditStampDraft, value: string) => {
    onChange(stamps.map((s, i) => (i === index ? { ...s, [key]: value } : s)));
  };

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-muted-foreground leading-relaxed">
        Place text stamps with page + position (0–1, top-left origin).
      </p>
      {stamps.map((stamp, i) => (
        <div key={i} className="rounded-xl border p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Stamp {i + 1}</span>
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
          <div className="space-y-1">
            <Label className="text-[10px] text-muted-foreground">Text</Label>
            <Input
              value={stamp.text}
              onChange={(e) => update(i, "text", e.target.value)}
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["page", "Page"],
                ["fontSize", "Size"],
                ["x", "X"],
                ["y", "Y"],
                ["color", "Color"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{label}</Label>
                <Input
                  value={stamp[key]}
                  onChange={(e) => update(i, key, e.target.value)}
                  disabled={disabled}
                  className="h-8 text-xs"
                />
              </div>
            ))}
          </div>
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
            { page: "1", x: "0.1", y: "0.1", text: "Note", fontSize: "14", color: "#111827" },
          ])
        }
      >
        Add stamp
      </Button>
    </div>
  );
};
