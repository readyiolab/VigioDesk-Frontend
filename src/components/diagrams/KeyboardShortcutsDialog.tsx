import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function KeyboardShortcutsDialog({ open, onClose }: Props) {
  const shortcuts = [
    "Ctrl+S — Save",
    "/ — Search actions and settings (Command Palette)",
    "Ctrl+/ — AI panel",
    "Ctrl+F — Find / Replace",
    "Ctrl+Shift+K — Toggle Shapes sidebar",
    "Ctrl+Shift+P — Toggle Format panel",
    "Ctrl+Shift+L — Layers panel",
    "Ctrl+K — Tags panel",
    "Ctrl+Shift+O — Outline minimap",
    "Ctrl+E — Edit Style",
    "Ctrl+M — Edit Data",
    "Ctrl+Shift+M — Edit Geometry",
    "Ctrl+R — Rotate 90°",
    "Ctrl+L — Lock / Unlock",
    "Ctrl+Shift+I / E / A — Select Shapes / Connectors / None",
    "Ctrl+Shift+F / B — To Front / To Back",
    "Alt+Shift+Q / W — Copy Style / Paste Style",
    "Alt+Shift+R — Clear Waypoints",
    "Ctrl+Shift+H — Fit Window · Home — Reset View",
    "F5 — Present mode · F2 — Edit Text",
    "Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z — Undo / Redo",
    "Ctrl+C / X / V / D — Copy / Cut / Paste / Duplicate",
    "Ctrl+G / Ctrl+Shift+U — Group / Ungroup",
    "Ctrl+B / I / U — Bold / Italic / Underline",
    "Ctrl+A — Select all · Delete — Remove selection",
    "Arrow keys — Nudge selection (Shift for 10px)",
    "V — Select · H — Pan · Space+drag — Temporary pan",
    "D — Rectangle · F — Ellipse · S — Sticky Note · A / T — Text · L — Connector · X / P — Draw",
    "Ctrl+wheel — Zoom · Shift+click bend — Add / remove waypoint",
  ];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <ul className="max-h-[60vh] space-y-1.5 overflow-y-auto text-xs text-[#475569]">
          {shortcuts.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <DialogFooter>
          <Button type="button" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
