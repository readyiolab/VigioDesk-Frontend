import { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type ContextTarget =
  | { kind: "canvas"; clientX: number; clientY: number; graphX: number; graphY: number }
  | { kind: "vertex"; clientX: number; clientY: number; cellId: string; locked?: boolean }
  | { kind: "edge"; clientX: number; clientY: number; cellId: string; locked?: boolean };

export type ContextAction =
  | "cut"
  | "copy"
  | "copy-image"
  | "copy-svg"
  | "paste"
  | "duplicate"
  | "delete"
  | "select-all"
  | "select-vertices"
  | "select-edges"
  | "select-none"
  | "edit-text"
  | "edit-style"
  | "edit-data"
  | "edit-tooltip"
  | "edit-link"
  | "edit-geometry"
  | "copy-style"
  | "paste-style"
  | "to-front"
  | "to-back"
  | "bring-forward"
  | "send-backward"
  | "rotate-90"
  | "flip-h"
  | "flip-v"
  | "autosize"
  | "group"
  | "ungroup"
  | "remove-from-group"
  | "lock-toggle"
  | "add-scratchpad"
  | "clear-waypoints"
  | "reverse-edge"
  | "edge-orthogonal"
  | "edge-straight"
  | "edge-curved"
  | "edge-elbow"
  | "edge-er"
  | "insert-rect"
  | "insert-ellipse"
  | "insert-diamond"
  | "insert-text"
  | "insert-sticky"
  | "insert-container"
  | "arrange-diagram"
  | "toggle-grid"
  | "toggle-guides"
  | "toggle-ruler"
  | "toggle-page-view"
  | "open-command-palette";

type Props = {
  target: ContextTarget | null;
  hasCopiedStyle: boolean;
  onAction: (action: ContextAction, target: ContextTarget) => void;
  onClose: () => void;
};

function Item({
  label,
  shortcut,
  disabled,
  onClick,
}: {
  label: string;
  shortcut?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-full items-center justify-between gap-5 px-3 py-1.5 text-left text-xs text-[#1e293b] hover:bg-[#eff6ff] disabled:opacity-40"
    >
      <span>{label}</span>
      {shortcut ? <span className="text-[10px] text-[#94a3b8]">{shortcut}</span> : null}
    </button>
  );
}

function Sep() {
  return <div className="my-1 border-t border-[#e2e8f0]" />;
}

export function CanvasContextMenu({ target, hasCopiedStyle, onAction, onClose }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [sub, setSub] = useState<string | null>(null);

  useEffect(() => {
    setSub(null);
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [target, onClose]);

  if (!target) return null;

  const left = Math.min(window.innerWidth - 230, Math.max(8, target.clientX));
  const top = Math.min(window.innerHeight - 340, Math.max(8, target.clientY));

  const fire = (action: ContextAction) => {
    onAction(action, target);
    onClose();
  };

  return (
    <div
      ref={rootRef}
      style={{ left, top }}
      className="fixed z-[250] min-w-[216px] rounded-lg border border-[#cfd8e3] bg-white py-1 shadow-xl"
      onContextMenu={(e) => e.preventDefault()}
    >
      {target.kind === "canvas" ? (
        <>
          <Item label="Paste" shortcut="Ctrl+V" onClick={() => fire("paste")} />
          <Item label="Select all" shortcut="Ctrl+A" onClick={() => fire("select-all")} />
          <Item label="Select shapes" shortcut="Ctrl+Shift+I" onClick={() => fire("select-vertices")} />
          <Item label="Select connectors" shortcut="Ctrl+Shift+E" onClick={() => fire("select-edges")} />
          <Sep />
          <Item label="Copy as image" shortcut="Ctrl+Alt+X" onClick={() => fire("copy-image")} />
          <Item label="Arrange my diagram…" onClick={() => fire("arrange-diagram")} />
          <Sep />
          <div className="relative" onMouseEnter={() => setSub("insert")} onMouseLeave={() => setSub(null)}>
            <button
              type="button"
              className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-[#1e293b] hover:bg-[#eff6ff]"
            >
              <span>Insert</span>
              <ChevronRight className="size-3.5 text-[#94a3b8]" />
            </button>
            {sub === "insert" ? (
              <div className="absolute left-full top-0 ml-0.5 min-w-[170px] rounded-lg border border-[#cfd8e3] bg-white py-1 shadow-xl">
                <Item label="Rectangle" shortcut="D" onClick={() => fire("insert-rect")} />
                <Item label="Ellipse" shortcut="F" onClick={() => fire("insert-ellipse")} />
                <Item label="Diamond" shortcut="R" onClick={() => fire("insert-diamond")} />
                <Item label="Text" shortcut="A" onClick={() => fire("insert-text")} />
                <Item label="Sticky note" shortcut="S" onClick={() => fire("insert-sticky")} />
                <Item label="Container" onClick={() => fire("insert-container")} />
              </div>
            ) : null}
          </div>
          <div className="relative" onMouseEnter={() => setSub("view")} onMouseLeave={() => setSub(null)}>
            <button
              type="button"
              className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-[#1e293b] hover:bg-[#eff6ff]"
            >
              <span>View</span>
              <ChevronRight className="size-3.5 text-[#94a3b8]" />
            </button>
            {sub === "view" ? (
              <div className="absolute left-full top-0 ml-0.5 min-w-[170px] rounded-lg border border-[#cfd8e3] bg-white py-1 shadow-xl">
                <Item label="Toggle Grid" shortcut="Ctrl+Shift+G" onClick={() => fire("toggle-grid")} />
                <Item label="Toggle Guides" onClick={() => fire("toggle-guides")} />
                <Item label="Toggle Ruler" onClick={() => fire("toggle-ruler")} />
                <Item label="Toggle Page View" onClick={() => fire("toggle-page-view")} />
              </div>
            ) : null}
          </div>
          <Sep />
          <Item label="More actions…" shortcut="/" onClick={() => fire("open-command-palette")} />
        </>
      ) : null}

      {target.kind === "vertex" ? (
        <>
          <div className="flex items-center gap-1 border-b border-[#e2e8f0] px-2 pb-1.5 pt-1">
            {(
              [
                ["Cut", "cut"],
                ["Copy", "copy"],
                ["Duplicate", "duplicate"],
                ["Delete", "delete"],
              ] as const
            ).map(([lbl, act]) => (
              <button
                key={act}
                type="button"
                onClick={() => fire(act)}
                className={cn(
                  "rounded px-1.5 py-0.5 text-[11px] font-medium hover:bg-[#eff6ff]",
                  act === "delete" ? "text-destructive" : "text-[#334155]"
                )}
              >
                {lbl}
              </button>
            ))}
          </div>
          <Item label="Copy as image" shortcut="Ctrl+Alt+X" onClick={() => fire("copy-image")} />
          <Item label="Edit text" shortcut="F2" onClick={() => fire("edit-text")} />
          <Item label="Edit style…" shortcut="Ctrl+E" onClick={() => fire("edit-style")} />
          <Item label="Edit data…" shortcut="Ctrl+M" onClick={() => fire("edit-data")} />
          <Item label="Edit tooltip…" shortcut="Alt+Shift+T" onClick={() => fire("edit-tooltip")} />
          <Item label="Edit link…" shortcut="Alt+Shift+L" onClick={() => fire("edit-link")} />
          <Item label="Edit geometry…" shortcut="Ctrl+Shift+M" onClick={() => fire("edit-geometry")} />
          <Sep />
          <Item label="Copy style" shortcut="Alt+Shift+Q" onClick={() => fire("copy-style")} />
          <Item
            label="Paste style"
            shortcut="Alt+Shift+W"
            disabled={!hasCopiedStyle}
            onClick={() => fire("paste-style")}
          />
          <Sep />
          <div className="relative" onMouseEnter={() => setSub("arrange")} onMouseLeave={() => setSub(null)}>
            <button
              type="button"
              className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-[#1e293b] hover:bg-[#eff6ff]"
            >
              <span>Arrange</span>
              <ChevronRight className="size-3.5 text-[#94a3b8]" />
            </button>
            {sub === "arrange" ? (
              <div className="absolute left-full top-0 ml-0.5 min-w-[190px] rounded-lg border border-[#cfd8e3] bg-white py-1 shadow-xl">
                <Item label="To front" shortcut="Ctrl+Shift+F" onClick={() => fire("to-front")} />
                <Item label="Bring forward" onClick={() => fire("bring-forward")} />
                <Item label="Send backward" onClick={() => fire("send-backward")} />
                <Item label="To back" shortcut="Ctrl+Shift+B" onClick={() => fire("to-back")} />
                <Sep />
                <Item label="Rotate 90°" shortcut="Ctrl+R" onClick={() => fire("rotate-90")} />
                <Item label="Flip horizontal" onClick={() => fire("flip-h")} />
                <Item label="Flip vertical" onClick={() => fire("flip-v")} />
                <Item label="Autosize" shortcut="Ctrl+Shift+Y" onClick={() => fire("autosize")} />
                <Sep />
                <Item label="Group" shortcut="Ctrl+G" onClick={() => fire("group")} />
                <Item label="Ungroup" shortcut="Ctrl+Shift+U" onClick={() => fire("ungroup")} />
                <Item label="Remove from group" onClick={() => fire("remove-from-group")} />
              </div>
            ) : null}
          </div>
          <Item
            label={target.locked ? "Unlock" : "Lock"}
            shortcut="Ctrl+L"
            onClick={() => fire("lock-toggle")}
          />
          <Item label="Add to scratchpad" onClick={() => fire("add-scratchpad")} />
        </>
      ) : null}

      {target.kind === "edge" ? (
        <>
          <Item label="Cut" shortcut="Ctrl+X" onClick={() => fire("cut")} />
          <Item label="Copy" shortcut="Ctrl+C" onClick={() => fire("copy")} />
          <Item label="Duplicate" shortcut="Ctrl+D" onClick={() => fire("duplicate")} />
          <Item label="Delete" shortcut="Del" onClick={() => fire("delete")} />
          <Sep />
          <Item label="Edit label" shortcut="F2" onClick={() => fire("edit-text")} />
          <Item label="Edit style…" shortcut="Ctrl+E" onClick={() => fire("edit-style")} />
          <Item label="Clear waypoints" shortcut="Alt+Shift+R" onClick={() => fire("clear-waypoints")} />
          <Item label="Reverse direction" onClick={() => fire("reverse-edge")} />
          <Sep />
          <div className="relative" onMouseEnter={() => setSub("conn")} onMouseLeave={() => setSub(null)}>
            <button
              type="button"
              className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-[#1e293b] hover:bg-[#eff6ff]"
            >
              <span>Connection</span>
              <ChevronRight className="size-3.5 text-[#94a3b8]" />
            </button>
            {sub === "conn" ? (
              <div className="absolute left-full top-0 ml-0.5 min-w-[170px] rounded-lg border border-[#cfd8e3] bg-white py-1 shadow-xl">
                <Item label="Orthogonal" onClick={() => fire("edge-orthogonal")} />
                <Item label="Straight" onClick={() => fire("edge-straight")} />
                <Item label="Curved" onClick={() => fire("edge-curved")} />
                <Item label="Elbow" onClick={() => fire("edge-elbow")} />
                <Item label="Entity Relation" onClick={() => fire("edge-er")} />
              </div>
            ) : null}
          </div>
          <Item label="To front" shortcut="Ctrl+Shift+F" onClick={() => fire("to-front")} />
          <Item label="To back" shortcut="Ctrl+Shift+B" onClick={() => fire("to-back")} />
          <Item
            label={target.locked ? "Unlock" : "Lock"}
            shortcut="Ctrl+L"
            onClick={() => fire("lock-toggle")}
          />
        </>
      ) : null}
    </div>
  );
}
