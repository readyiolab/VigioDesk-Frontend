import { useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  hasSelection: boolean;
  label?: string;
  data: Record<string, string>;
  tooltip?: string;
  link?: string;
  onUpdate: (patch: { data?: Record<string, string>; tooltip?: string; link?: string }) => void;
  pageId: string;
  pageName: string;
};

export function DataPanel({
  hasSelection,
  label,
  data,
  tooltip = "",
  link = "",
  onUpdate,
  pageId,
  pageName,
}: Props) {
  const [propKey, setPropKey] = useState("");
  const [propVal, setPropVal] = useState("");

  const entries = Object.entries(data);

  const addProp = () => {
    const k = propKey.trim();
    if (!k) return;
    onUpdate({ data: { ...data, [k]: propVal } });
    setPropKey("");
    setPropVal("");
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ pageId, pageName, data }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${pageName.replace(/[^\w\-]+/g, "_") || "data"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!hasSelection) {
    return (
      <div className="space-y-3 p-3 text-xs">
        <div className="rounded-md border border-[#e2e8f0] bg-white p-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#94a3b8]">
            Active Page
          </p>
          <p className="mt-0.5 font-medium text-[#0f172a]">{pageName}</p>
          <p className="mt-1 truncate font-mono text-[10px] text-[#64748b]">ID: {pageId}</p>
        </div>
        <p className="text-xs text-muted-foreground">
          Select a shape to attach custom metadata properties (usable as{" "}
          <code className="rounded bg-[#e2e8f0] px-1">%key%</code> placeholders in labels),
          tooltips, or clickable links.
        </p>
        <Button type="button" variant="outline" size="sm" className="h-8 w-full text-xs" onClick={exportJson}>
          <Download className="mr-1.5 size-3.5" />
          Export Data JSON
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-3 text-xs">
      <div className="rounded-md border border-[#e2e8f0] bg-white px-2.5 py-2">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#94a3b8]">
          Selected Element
        </p>
        <p className="truncate font-medium text-[#0f172a]">{label || "Untitled shape"}</p>
      </div>

      <div className="space-y-1.5">
        <Label className="text-[11px]">Tooltip</Label>
        <Input
          value={tooltip}
          onChange={(e) => onUpdate({ tooltip: e.target.value })}
          placeholder="Hover tooltip text…"
          className="h-8 text-xs"
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-[11px]">Link URL</Label>
        <Input
          value={link}
          onChange={(e) => onUpdate({ link: e.target.value })}
          placeholder="https://…"
          className="h-8 text-xs"
        />
      </div>

      <div className="space-y-2 border-t border-[#e2e8f0] pt-3">
        <div className="flex items-center justify-between">
          <Label className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
            Data Properties
          </Label>
          <span className="text-[10px] text-[#94a3b8]">Use %key% in label</span>
        </div>

        <div className="flex gap-1">
          <Input
            value={propKey}
            onChange={(e) => setPropKey(e.target.value)}
            placeholder="Key"
            className="h-7 w-24 text-xs"
          />
          <Input
            value={propVal}
            onChange={(e) => setPropVal(e.target.value)}
            placeholder="Value"
            className="h-7 flex-1 text-xs"
            onKeyDown={(e) => {
              if (e.key === "Enter") addProp();
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2"
            disabled={!propKey.trim()}
            onClick={addProp}
          >
            <Plus className="size-3.5" />
          </Button>
        </div>

        {entries.length ? (
          <div className="space-y-1.5">
            {entries.map(([k, v]) => (
              <div key={k} className="flex items-center gap-1">
                <span className="w-24 truncate rounded bg-[#e2e8f0]/70 px-1.5 py-1 font-mono text-[10px] text-[#334155]">
                  {k}
                </span>
                <Input
                  value={v}
                  onChange={(e) => onUpdate({ data: { ...data, [k]: e.target.value } })}
                  className="h-7 flex-1 text-xs"
                />
                <button
                  type="button"
                  className="rounded p-1 text-[#64748b] hover:bg-[#fee2e2] hover:text-destructive"
                  onClick={() => {
                    const next = { ...data };
                    delete next[k];
                    onUpdate({ data: next });
                  }}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-[#94a3b8]">No custom properties yet.</p>
        )}
      </div>

      <Button type="button" variant="outline" size="sm" className="mt-auto h-8 w-full text-xs" onClick={exportJson}>
        <Download className="mr-1.5 size-3.5" />
        Export JSON
      </Button>
    </div>
  );
}
