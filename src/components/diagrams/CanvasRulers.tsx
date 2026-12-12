import { useMemo } from "react";

type Unit = "pt" | "in" | "mm" | "cm" | "m";

type Props = {
  visible: boolean;
  scale: number;
  translateX: number;
  translateY: number;
  units?: Unit;
  cursor?: { x: number; y: number } | null;
  width: number;
  height: number;
};

const PX_PER_UNIT: Record<Unit, number> = {
  pt: 1,
  in: 96,
  mm: 96 / 25.4,
  cm: 96 / 2.54,
  m: 96 / 0.0254,
};

function pickStep(pxPerUnit: number, scale: number): number {
  const targetPx = 64;
  const rawUnits = targetPx / Math.max(0.05, pxPerUnit * scale);
  const pow = Math.pow(10, Math.floor(Math.log10(rawUnits)));
  const norm = rawUnits / pow;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return nice * pow;
}

export function CanvasRulers({
  visible,
  scale,
  translateX,
  translateY,
  units = "pt",
  cursor,
  width,
  height,
}: Props) {
  const pxPerUnit = PX_PER_UNIT[units] ?? 1;
  const stepUnits = useMemo(() => pickStep(pxPerUnit, scale), [pxPerUnit, scale]);
  const stepGraphPx = stepUnits * pxPerUnit;

  const hTicks = useMemo(() => {
    if (!visible || width <= 0) return [];
    const minGraphX = -translateX;
    const maxGraphX = width / scale - translateX;
    const start = Math.floor(minGraphX / stepGraphPx) * stepGraphPx;
    const out: { pos: number; label: string }[] = [];
    for (let gx = start; gx <= maxGraphX; gx += stepGraphPx) {
      const px = (gx + translateX) * scale;
      if (px < 0 || px > width) continue;
      const val = Math.round((gx / pxPerUnit) * 100) / 100;
      out.push({ pos: px, label: String(val) });
    }
    return out;
  }, [visible, width, scale, translateX, stepGraphPx, pxPerUnit]);

  const vTicks = useMemo(() => {
    if (!visible || height <= 0) return [];
    const minGraphY = -translateY;
    const maxGraphY = height / scale - translateY;
    const start = Math.floor(minGraphY / stepGraphPx) * stepGraphPx;
    const out: { pos: number; label: string }[] = [];
    for (let gy = start; gy <= maxGraphY; gy += stepGraphPx) {
      const py = (gy + translateY) * scale;
      if (py < 0 || py > height) continue;
      const val = Math.round((gy / pxPerUnit) * 100) / 100;
      out.push({ pos: py, label: String(val) });
    }
    return out;
  }, [visible, height, scale, translateY, stepGraphPx, pxPerUnit]);

  if (!visible) return null;

  return (
    <>
      {/* Top-left corner unit badge */}
      <div className="pointer-events-none absolute left-0 top-0 z-30 flex h-5 w-5 items-center justify-center border-b border-r border-[#cbd5e1] bg-[#f8fafc] text-[8px] font-semibold uppercase text-[#64748b]">
        {units}
      </div>

      {/* Horizontal ruler */}
      <div className="pointer-events-none absolute left-5 right-0 top-0 z-30 h-5 overflow-hidden border-b border-[#cbd5e1] bg-[#f8fafc]/95">
        {hTicks.map((t, i) => (
          <div
            key={i}
            className="absolute bottom-0 top-0 border-l border-[#94a3b8]"
            style={{ left: t.pos - 20 }}
          >
            <span className="ml-0.5 block text-[9px] leading-none text-[#64748b]">{t.label}</span>
          </div>
        ))}
        {cursor ? (
          <div
            className="absolute bottom-0 top-0 w-px bg-[#2563eb]"
            style={{ left: cursor.x - 20 }}
          />
        ) : null}
      </div>

      {/* Vertical ruler */}
      <div className="pointer-events-none absolute bottom-0 left-0 top-5 z-30 w-5 overflow-hidden border-r border-[#cbd5e1] bg-[#f8fafc]/95">
        {vTicks.map((t, i) => (
          <div
            key={i}
            className="absolute left-0 right-0 border-t border-[#94a3b8]"
            style={{ top: t.pos - 20 }}
          >
            <span
              className="ml-0.5 block origin-top-left -rotate-90 translate-y-3 text-[9px] leading-none text-[#64748b]"
            >
              {t.label}
            </span>
          </div>
        ))}
        {cursor ? (
          <div
            className="absolute left-0 right-0 h-px bg-[#2563eb]"
            style={{ top: cursor.y - 20 }}
          />
        ) : null}
      </div>
    </>
  );
}
