import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Copy,
  Link2,
  Lock,
  LockOpen,
  MoreHorizontal,
  Wand2,
  Trash2,
  Boxes,
  Palette,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type Props = {
  visible: boolean;
  /** Viewport (fixed) coordinates of the selection box. */
  x: number;
  y: number;
  isEdge?: boolean;
  fillColor?: string;
  strokeColor?: string;
  onFillColor?: (c: string) => void;
  onStrokeColor?: (c: string) => void;
  onEditText?: () => void;
  onToFront?: () => void;
  onToBack?: () => void;
  onCopyStyle?: () => void;
  onPasteStyle?: () => void;
  onToggleShadow?: () => void;
  onToggleSketch?: () => void;
  onRoutingChange?: (routing: "orthogonal" | "straight" | "curved" | "elbow") => void;
  onConnect?: () => void;
  onDuplicate?: () => void;
  onStyle?: () => void;
  onAiAction?: (action: string, text?: string) => void;
  onDelete?: () => void;
  onLock?: () => void;
  locked?: boolean;
  onGroup?: () => void;
  className?: string;
};

const AI_QUICK = [
  { id: "improve-labels", label: "Improve labels" },
  { id: "simplify", label: "Simplify" },
  { id: "add-detail", label: "Add detail" },
  { id: "restyle", label: "Restyle" },
];

/** Clearance above selection top so N handles / connection dots do not collide. */
const TOP_CLEARANCE_PX = 44;

export function SelectionToolbar({
  visible,
  x,
  y,
  isEdge = false,
  fillColor = "#dae8fc",
  strokeColor = "#6c8ebf",
  onFillColor,
  onStrokeColor,
  onEditText,
  onToFront,
  onToBack,
  onCopyStyle,
  onPasteStyle,
  onToggleShadow,
  onToggleSketch,
  onRoutingChange,
  onConnect,
  onDuplicate,
  onStyle,
  onAiAction,
  onDelete,
  onLock,
  locked = false,
  onGroup,
  className,
}: Props) {
  const [aiOpen, setAiOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [aiText, setAiText] = useState("");

  useEffect(() => {
    if (!visible) {
      setAiOpen(false);
      setMoreOpen(false);
      setAiText("");
    }
  }, [visible, x, y]);

  if (!visible || typeof document === "undefined") return null;

  const left = x;
  const top = Math.max(8, y - TOP_CLEARANCE_PX);

  return createPortal(
    <TooltipProvider delayDuration={150}>
      <div
        className={cn(
          "pointer-events-auto fixed z-[200] flex -translate-x-1/2 -translate-y-full items-center gap-0.5 rounded-lg border border-[#cfd8e3] bg-white px-1 py-0.5 shadow-lg",
          className
        )}
        style={{ left, top }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {onStrokeColor ? (
          <label
            title="Line color"
            className="flex h-7 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[11px] text-[#334155] hover:bg-[#eef2f7]"
          >
            <span
              className="size-3.5 rounded-full border-2 bg-white"
              style={{ borderColor: strokeColor === "none" ? "#94a3b8" : strokeColor }}
            />
            <span className="hidden sm:inline">Line</span>
            <input
              type="color"
              value={strokeColor.startsWith("#") ? strokeColor : "#6c8ebf"}
              onChange={(e) => onStrokeColor(e.target.value)}
              className="sr-only"
            />
          </label>
        ) : null}

        {!isEdge && onFillColor ? (
          <label
            title="Fill color"
            className="flex h-7 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[11px] text-[#334155] hover:bg-[#eef2f7]"
          >
            <span
              className="size-3.5 rounded border border-[#94a3b8]"
              style={{ background: fillColor === "none" ? "#ffffff" : fillColor }}
            />
            <span className="hidden sm:inline">Fill</span>
            <input
              type="color"
              value={fillColor.startsWith("#") ? fillColor : "#dae8fc"}
              onChange={(e) => onFillColor(e.target.value)}
              className="sr-only"
            />
          </label>
        ) : null}

        {isEdge && onRoutingChange ? (
          <select
            title="Connector routing"
            onChange={(e) =>
              onRoutingChange(e.target.value as "orthogonal" | "straight" | "curved" | "elbow")
            }
            defaultValue="orthogonal"
            className="h-7 rounded-md border border-[#e2e8f0] bg-white px-1.5 text-[11px] text-[#334155]"
          >
            <option value="orthogonal">Orthogonal</option>
            <option value="straight">Straight</option>
            <option value="curved">Curved</option>
            <option value="elbow">Elbow</option>
          </select>
        ) : null}

        {!isEdge ? (
          <Tb label="Connect" onClick={onConnect}>
            <Link2 className="size-3.5" />
            <span className="hidden text-[11px] sm:inline">Connect</span>
          </Tb>
        ) : null}

        <div className="relative">
          <Tb
            label="AI Edit"
            active={aiOpen}
            onClick={() => {
              setAiOpen((o) => !o);
              setMoreOpen(false);
            }}
          >
            <Wand2 className="size-3.5 text-blue-500" />
            <span className="text-[11px]">AI Edit</span>
          </Tb>
          {aiOpen ? (
            <div className="absolute left-0 top-full z-[210] mt-1 w-56 rounded-lg border border-[#cfd8e3] bg-white p-2 shadow-lg">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#94a3b8]">
                Quick actions
              </p>
              <div className="mb-2 flex flex-wrap gap-1">
                {AI_QUICK.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className="rounded-full border border-[#e2e8f0] px-2 py-0.5 text-[11px] text-[#334155] hover:bg-[#eef2f7]"
                    onClick={() => {
                      onAiAction?.(a.id);
                      setAiOpen(false);
                    }}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-1">
                <Input
                  value={aiText}
                  onChange={(e) => setAiText(e.target.value)}
                  placeholder="Describe an edit…"
                  className="h-7 rounded-md text-xs"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && aiText.trim()) {
                      onAiAction?.("custom", aiText.trim());
                      setAiText("");
                      setAiOpen(false);
                    }
                  }}
                />
                <Button
                  type="button"
                  size="xs"
                  className="rounded-md"
                  disabled={!aiText.trim()}
                  onClick={() => {
                    onAiAction?.("custom", aiText.trim());
                    setAiText("");
                    setAiOpen(false);
                  }}
                >
                  Go
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <Tb label="Style" onClick={onStyle}>
          <Palette className="size-3.5" />
          <span className="text-[11px]">Style</span>
        </Tb>

        <Tb label="Duplicate" onClick={onDuplicate}>
          <Copy className="size-3.5" />
          <span className="text-[11px]">Duplicate</span>
        </Tb>

        <div className="relative">
          <Tb
            label="More"
            active={moreOpen}
            onClick={() => {
              setMoreOpen((o) => !o);
              setAiOpen(false);
            }}
          >
            <MoreHorizontal className="size-3.5" />
            <span className="text-[11px]">More</span>
          </Tb>
          {moreOpen ? (
            <div className="absolute right-0 top-full z-[210] mt-1 w-44 rounded-lg border border-[#cfd8e3] bg-white p-1 shadow-lg">
              {onEditText ? (
                <MoreItem
                  icon={<span className="w-3.5 text-center text-[11px] font-bold">T</span>}
                  label="Edit text (F2)"
                  onClick={() => {
                    onEditText();
                    setMoreOpen(false);
                  }}
                />
              ) : null}
              {onToggleSketch ? (
                <MoreItem
                  icon={<span className="w-3.5 text-center text-[11px]">~</span>}
                  label="Toggle Sketch"
                  onClick={() => {
                    onToggleSketch();
                    setMoreOpen(false);
                  }}
                />
              ) : null}
              {onToggleShadow ? (
                <MoreItem
                  icon={<span className="w-3.5 text-center text-[11px]">❐</span>}
                  label="Toggle Shadow"
                  onClick={() => {
                    onToggleShadow();
                    setMoreOpen(false);
                  }}
                />
              ) : null}
              {onToFront ? (
                <MoreItem
                  icon={<span className="w-3.5 text-center text-[11px]">↑</span>}
                  label="To front"
                  onClick={() => {
                    onToFront();
                    setMoreOpen(false);
                  }}
                />
              ) : null}
              {onToBack ? (
                <MoreItem
                  icon={<span className="w-3.5 text-center text-[11px]">↓</span>}
                  label="To back"
                  onClick={() => {
                    onToBack();
                    setMoreOpen(false);
                  }}
                />
              ) : null}
              {onCopyStyle ? (
                <MoreItem
                  icon={<Palette className="size-3.5" />}
                  label="Copy style"
                  onClick={() => {
                    onCopyStyle();
                    setMoreOpen(false);
                  }}
                />
              ) : null}
              {onPasteStyle ? (
                <MoreItem
                  icon={<Palette className="size-3.5" />}
                  label="Paste style"
                  onClick={() => {
                    onPasteStyle();
                    setMoreOpen(false);
                  }}
                />
              ) : null}
              <MoreItem
                icon={<Boxes className="size-3.5" />}
                label="Group"
                onClick={() => {
                  onGroup?.();
                  setMoreOpen(false);
                }}
              />
              <MoreItem
                icon={locked ? <LockOpen className="size-3.5" /> : <Lock className="size-3.5" />}
                label={locked ? "Unlock" : "Lock"}
                onClick={() => {
                  onLock?.();
                  setMoreOpen(false);
                }}
              />
              <MoreItem
                icon={<Trash2 className="size-3.5 text-destructive" />}
                label="Delete"
                onClick={() => {
                  onDelete?.();
                  setMoreOpen(false);
                }}
              />
            </div>
          ) : null}
        </div>
      </div>
    </TooltipProvider>,
    document.body
  );
}

function Tb({
  label,
  onClick,
  children,
  active,
}: {
  label: string;
  onClick?: () => void;
  children: React.ReactNode;
  active?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onClick}
          className={cn(
            "h-7 gap-1 rounded-md px-2 text-[#334155] hover:scale-[1.02]",
            active && "bg-[#eef2f7] ring-1 ring-[#93c5fd]"
          )}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}

function MoreItem({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-[#334155] hover:bg-[#eef2f7]"
      onClick={onClick}
    >
      {icon}
      {label}
    </button>
  );
}
