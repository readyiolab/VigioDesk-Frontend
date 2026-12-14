import React, { useMemo } from "react";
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
  /** Compact=true keeps the old single-column form (unused when preview pane is shown). */
  compact?: boolean;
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
}) => {
  const previewSrcDoc = useMemo(() => {
    const trimmed = html.trim();
    if (!trimmed) return null;
    if (/<html[\s>]/i.test(trimmed)) return trimmed;
    return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>body{font-family:system-ui,sans-serif;margin:24px;line-height:1.5;color:#111}</style></head><body>${trimmed}</body></html>`;
  }, [html]);

  const urlPreview = url.trim().match(/^https?:\/\//i) ? url.trim() : null;

  return (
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
          rows={10}
          placeholder={"<html>…</html>"}
          className="w-full min-h-[160px] rounded-xl border bg-background px-3 py-2 font-mono text-xs leading-relaxed"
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

      <div className="space-y-2">
        <Label className="text-xs font-semibold text-muted-foreground">Live preview</Label>
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          {previewSrcDoc ? (
            <iframe
              title="HTML preview"
              sandbox="allow-same-origin"
              srcDoc={previewSrcDoc}
              className="h-[min(70vh,640px)] w-full border-0 bg-white"
            />
          ) : urlPreview ? (
            <div className="relative">
              <iframe
                title="URL preview"
                src={urlPreview}
                sandbox="allow-scripts allow-same-origin allow-forms"
                className="h-[min(70vh,640px)] w-full border-0 bg-white"
              />
              <p className="border-t bg-muted/40 px-3 py-2 text-[10px] text-muted-foreground">
                Some sites block embedding. If the frame is blank, conversion can still work from the
                server — the final PDF opens after convert.
              </p>
            </div>
          ) : (
            <div className="flex h-48 items-center justify-center px-4 text-center text-xs text-muted-foreground">
              Paste HTML for a full preview, or enter a URL. After convert, the PDF result is shown
              here when possible.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
