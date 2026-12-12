import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { CellStyle } from "@maxgraph/core";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Ctrl+E: Raw style key=value editor (one property per line or semicolon-separated). */
export function EditStyleDialog({
  open,
  style,
  onClose,
  onApply,
}: {
  open: boolean;
  style: CellStyle | null;
  onClose: () => void;
  onApply: (patch: Partial<CellStyle>) => void;
}) {
  const [text, setText] = useState("");

  useEffect(() => {
    if (!open || !style) return;
    const lines = Object.entries(style)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}=${String(v)}`);
    setText(lines.join("\n"));
  }, [open, style]);

  const apply = () => {
    const patch: Record<string, unknown> = {};
    for (const raw of text.split(/[\n;]+/)) {
      const line = raw.trim();
      if (!line) continue;
      const eq = line.indexOf("=");
      if (eq < 0) continue;
      const k = line.slice(0, eq).trim();
      const v = line.slice(eq + 1).trim();
      if (v === "true") patch[k] = true;
      else if (v === "false") patch[k] = false;
      else if (v !== "" && !Number.isNaN(Number(v)) && !v.startsWith("#")) patch[k] = Number(v);
      else patch[k] = v;
    }
    onApply(patch as Partial<CellStyle>);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Style</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-[#64748b]">One property per line (e.g. fillColor=#dae8fc)</p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          className="w-full rounded-md border border-[#cfd8e3] bg-[#f8fafc] p-2.5 font-mono text-xs outline-none focus:border-[#3b82f6]"
        />
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" size="sm" onClick={apply}>
            Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Ctrl+Shift+M: Edit Geometry (X, Y, Width, Height, Rotation). */
export function EditGeometryDialog({
  open,
  initial,
  onClose,
  onApply,
}: {
  open: boolean;
  initial: { x: number; y: number; w: number; h: number; rotation: number } | null;
  onClose: () => void;
  onApply: (x: number, y: number, w: number, h: number, rotation: number) => void;
}) {
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  const [w, setW] = useState(120);
  const [h, setH] = useState(60);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (!open || !initial) return;
    setX(initial.x);
    setY(initial.y);
    setW(initial.w);
    setH(initial.h);
    setRotation(initial.rotation);
  }, [open, initial]);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-xs">
        <DialogHeader>
          <DialogTitle>Edit Geometry</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <Label className="text-xs">X (pt)</Label>
            <Input type="number" value={x} onChange={(e) => setX(Number(e.target.value))} className="h-8" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Y (pt)</Label>
            <Input type="number" value={y} onChange={(e) => setY(Number(e.target.value))} className="h-8" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Width (pt)</Label>
            <Input type="number" value={w} onChange={(e) => setW(Number(e.target.value))} className="h-8" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Height (pt)</Label>
            <Input type="number" value={h} onChange={(e) => setH(Number(e.target.value))} className="h-8" />
          </div>
          <div className="col-span-2 space-y-1">
            <Label className="text-xs">Rotation (°)</Label>
            <Input
              type="number"
              value={rotation}
              onChange={(e) => setRotation(Number(e.target.value))}
              className="h-8"
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              onApply(x, y, w, h, rotation);
              onClose();
            }}
          >
            Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Command Palette (`/`) matching draw.io "Search actions and settings". */
export type CommandAction = {
  id: string;
  label: string;
  category: string;
  shortcut?: string;
  run: () => void;
};

export function CommandPaletteDialog({
  open,
  actions,
  onClose,
}: {
  open: boolean;
  actions: CommandAction[];
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setIdx(0);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 30);
    return actions
      .filter(
        (a) =>
          a.label.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [actions, query]);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
        <div className="flex items-center border-b border-[#e2e8f0] px-3 py-2">
          <Search className="mr-2 size-4 text-[#94a3b8]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIdx((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && filtered[idx]) {
                e.preventDefault();
                filtered[idx]!.run();
                onClose();
              }
            }}
            placeholder="Search actions, shapes, layouts, and settings…"
            className="h-8 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
        <div className="max-h-72 overflow-y-auto p-1.5">
          {!filtered.length ? (
            <p className="py-6 text-center text-xs text-[#94a3b8]">No matching commands</p>
          ) : (
            filtered.map((a, i) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  a.run();
                  onClose();
                }}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs ${
                  i === idx ? "bg-[#eff6ff] text-[#1d4ed8]" : "text-[#1e293b] hover:bg-[#f8fafc]"
                }`}
              >
                <span>
                  <span className="mr-2 text-[10px] font-semibold uppercase text-[#94a3b8]">
                    {a.category}
                  </span>
                  {a.label}
                </span>
                {a.shortcut ? (
                  <span className="text-[10px] text-[#94a3b8]">{a.shortcut}</span>
                ) : null}
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
