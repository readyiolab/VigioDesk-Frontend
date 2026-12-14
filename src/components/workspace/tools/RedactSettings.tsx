import React, { useMemo } from "react";
import { PdfPageAnnotator, type NormalizedRegion } from "./PdfPageAnnotator";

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
  file?: File | null;
  disabled?: boolean;
}

function toDraft(regions: NormalizedRegion[]): RedactRegionDraft[] {
  return regions.map((r) => ({
    page: String(r.page),
    x: String(Number(r.x.toFixed(4))),
    y: String(Number(r.y.toFixed(4))),
    width: String(Number(r.width.toFixed(4))),
    height: String(Number(r.height.toFixed(4))),
  }));
}

function fromDraft(regions: RedactRegionDraft[]): NormalizedRegion[] {
  return regions
    .map((r) => ({
      page: parseInt(r.page, 10) || 1,
      x: parseFloat(r.x) || 0,
      y: parseFloat(r.y) || 0,
      width: parseFloat(r.width) || 0.1,
      height: parseFloat(r.height) || 0.05,
    }))
    .filter((r) => r.width > 0 && r.height > 0);
}

export const RedactSettings: React.FC<RedactSettingsProps> = ({
  regions,
  onChange,
  file,
  disabled,
}) => {
  const normalized = useMemo(() => fromDraft(regions), [regions]);

  return (
    <PdfPageAnnotator
      file={file ?? null}
      mode="redact"
      regions={normalized}
      onRegionsChange={(next) => onChange(toDraft(next))}
      disabled={disabled}
    />
  );
};
