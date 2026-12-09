import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CropSettingsProps {
  marginTop: string;
  marginRight: string;
  marginBottom: string;
  marginLeft: string;
  pages: string;
  onMarginTopChange: (v: string) => void;
  onMarginRightChange: (v: string) => void;
  onMarginBottomChange: (v: string) => void;
  onMarginLeftChange: (v: string) => void;
  onPagesChange: (v: string) => void;
  disabled?: boolean;
}

export const CropSettings: React.FC<CropSettingsProps> = ({
  marginTop,
  marginRight,
  marginBottom,
  marginLeft,
  pages,
  onMarginTopChange,
  onMarginRightChange,
  onMarginBottomChange,
  onMarginLeftChange,
  onPagesChange,
  disabled,
}) => (
  <div className="space-y-4">
    <p className="text-[11px] text-muted-foreground leading-relaxed">
      Trim equal or custom margins (PDF points). Leave pages blank to crop every page.
    </p>
    <div className="grid grid-cols-2 gap-3">
      {[
        { label: "Top", value: marginTop, onChange: onMarginTopChange },
        { label: "Right", value: marginRight, onChange: onMarginRightChange },
        { label: "Bottom", value: marginBottom, onChange: onMarginBottomChange },
        { label: "Left", value: marginLeft, onChange: onMarginLeftChange },
      ].map((row) => (
        <div key={row.label} className="space-y-1.5">
          <Label className="text-xs font-semibold text-muted-foreground">{row.label}</Label>
          <Input
            type="number"
            min="0"
            value={row.value}
            onChange={(e) => row.onChange(e.target.value)}
            disabled={disabled}
            className="h-9 text-sm"
          />
        </div>
      ))}
    </div>
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-muted-foreground">Pages (optional)</Label>
      <Input
        value={pages}
        onChange={(e) => onPagesChange(e.target.value)}
        disabled={disabled}
        placeholder="e.g. 1,2,3"
        className="h-9 text-sm"
      />
    </div>
  </div>
);
