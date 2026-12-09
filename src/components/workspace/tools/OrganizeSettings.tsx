import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface OrganizeSettingsProps {
  pages: string;
  onPagesChange: (v: string) => void;
  disabled?: boolean;
}

export const OrganizeSettings: React.FC<OrganizeSettingsProps> = ({
  pages,
  onPagesChange,
  disabled,
}) => (
  <div className="space-y-3">
    <Label className="text-xs font-semibold text-muted-foreground">Page order to keep</Label>
    <Input
      value={pages}
      onChange={(e) => onPagesChange(e.target.value)}
      disabled={disabled}
      placeholder="e.g. 1,3,2,5"
      className="h-9 text-sm"
    />
    <p className="text-[10px] text-muted-foreground leading-relaxed">
      Comma-separated 1-based page numbers in the order you want. Omit a page to delete it.
    </p>
  </div>
);
