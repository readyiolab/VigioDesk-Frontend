import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface HtmlToPdfSettingsProps {
  url: string;
  html: string;
  format: string;
  landscape: boolean;
  onUrlChange: (v: string) => void;
  onHtmlChange: (v: string) => void;
  onFormatChange: (v: string) => void;
  onLandscapeChange: (v: boolean) => void;
  disabled?: boolean;
}

export const HtmlToPdfSettings: React.FC<HtmlToPdfSettingsProps> = ({
  url,
  html,
  format,
  landscape,
  onUrlChange,
  onHtmlChange,
  onFormatChange,
  onLandscapeChange,
  disabled,
}) => (
  <div className="space-y-4">
    <div className="space-y-2">
      <Label className="text-xs font-semibold text-muted-foreground">Page URL</Label>
      <Input
        value={url}
        onChange={(e) => onUrlChange(e.target.value)}
        disabled={disabled}
        placeholder="https://example.com"
        className="h-9 text-sm"
      />
    </div>
    <div className="space-y-2">
      <Label className="text-xs font-semibold text-muted-foreground">Or paste HTML</Label>
      <textarea
        value={html}
        onChange={(e) => onHtmlChange(e.target.value)}
        disabled={disabled}
        rows={5}
        placeholder="<html>…</html>"
        className="w-full rounded-xl border bg-background px-3 py-2 text-xs"
      />
    </div>
    <div className="flex gap-2">
      {["A4", "Letter"].map((f) => (
        <button
          key={f}
          type="button"
          disabled={disabled}
          onClick={() => onFormatChange(f)}
          className={cn(
            "flex-1 rounded-xl border px-2 py-2 text-[11px] font-semibold",
            format === f ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"
          )}
        >
          {f}
        </button>
      ))}
      <button
        type="button"
        disabled={disabled}
        onClick={() => onLandscapeChange(!landscape)}
        className={cn(
          "flex-1 rounded-xl border px-2 py-2 text-[11px] font-semibold",
          landscape ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"
        )}
      >
        Landscape
      </button>
    </div>
  </div>
);
