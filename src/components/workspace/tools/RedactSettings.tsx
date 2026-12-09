import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export type RedactRegionDraft = {
  page: string;
  x: string;
  y: string;
  width: string;
  height: string;
};

interface RedactSettingsProps {
  regions: RedactRegionDraft[];
  onChange: (regions: RedactRegionDraft[]) => void;
  disabled?: boolean;
}

export const RedactSettings: React.FC<RedactSettingsProps> = ({ regions, onChange, disabled }) => {
  const update = (index: number, key: keyof RedactRegionDraft, value: string) => {
    const next = regions.map((r, i) => (i === index ? { ...r, [key]: value } : r));
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-muted-foreground leading-relaxed">
        Add black boxes using normalized coordinates (0–1). Origin is top-left of the page.
      </p>
      {regions.map((region, i) => (
        <div key={i} className="rounded-xl border p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Region {i + 1}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled || regions.length === 1}
              onClick={() => onChange(regions.filter((_, idx) => idx !== i))}
            >
              Remove
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["page", "Page"],
                ["x", "X"],
                ["y", "Y"],
                ["width", "Width"],
                ["height", "Height"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{label}</Label>
                <Input
                  value={region[key]}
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
          onChange([...regions, { page: "1", x: "0.1", y: "0.1", width: "0.3", height: "0.08" }])
        }
      >
        Add region
      </Button>
    </div>
  );
};
