import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Lock, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProtectSettingsProps {
  userPassword: string;
  ownerPassword: string;
  allowPrint: boolean;
  allowModify: boolean;
  allowCopy: boolean;
  onUserPasswordChange: (pwd: string) => void;
  onOwnerPasswordChange: (pwd: string) => void;
  onAllowPrintChange: (v: boolean) => void;
  onAllowModifyChange: (v: boolean) => void;
  onAllowCopyChange: (v: boolean) => void;
  disabled?: boolean;
}

export const ProtectSettings: React.FC<ProtectSettingsProps> = ({
  userPassword,
  ownerPassword,
  allowPrint,
  allowModify,
  allowCopy,
  onUserPasswordChange,
  onOwnerPasswordChange,
  onAllowPrintChange,
  onAllowModifyChange,
  onAllowCopyChange,
  disabled = false,
}) => {
  const [showUser, setShowUser] = useState(false);
  const [showOwner, setShowOwner] = useState(false);

  const getStrength = (pwd: string): { label: string; color: string; width: string } => {
    if (!pwd) return { label: "", color: "", width: "0%" };
    if (pwd.length < 4) return { label: "Weak", color: "bg-destructive", width: "25%" };
    if (pwd.length < 8) return { label: "Fair", color: "bg-amber-500", width: "50%" };
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd) && pwd.length >= 8)
      return { label: "Strong", color: "bg-emerald-500", width: "100%" };
    return { label: "Good", color: "bg-blue-500", width: "75%" };
  };

  const userStrength = getStrength(userPassword);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border bg-muted/50 p-3.5 flex items-start gap-3">
        <Shield className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
        <div className="text-[11px] text-muted-foreground leading-relaxed">
          <span className="font-semibold text-foreground">User Password</span> prevents opening the PDF.{" "}
          <span className="font-semibold text-foreground">Owner Password</span> restricts editing and printing permissions.
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
          <Lock className="h-3 w-3" />
          User Password (Open)
        </Label>
        <div className="relative">
          <Input
            type={showUser ? "text" : "password"}
            value={userPassword}
            onChange={(e) => onUserPasswordChange(e.target.value)}
            placeholder="Required to open the PDF"
            disabled={disabled}
            className="h-9 text-sm pr-10"
          />
          <button
            type="button"
            onClick={() => setShowUser(!showUser)}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
          >
            {showUser ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>
        {userPassword && (
          <div className="space-y-1">
            <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${userStrength.color}`}
                style={{ width: userStrength.width }}
              />
            </div>
            <span className="text-[10px] font-medium text-muted-foreground">{userStrength.label}</span>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
          <Shield className="h-3 w-3" />
          Owner Password (Permissions)
        </Label>
        <div className="relative">
          <Input
            type={showOwner ? "text" : "password"}
            value={ownerPassword}
            onChange={(e) => onOwnerPasswordChange(e.target.value)}
            placeholder="Optional — restricts editing"
            disabled={disabled}
            className="h-9 text-sm pr-10"
          />
          <button
            type="button"
            onClick={() => setShowOwner(!showOwner)}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
          >
            {showOwner ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold text-muted-foreground">Permissions</Label>
        <div className="space-y-2">
          {[
            { label: "Allow printing", value: allowPrint, onChange: onAllowPrintChange },
            { label: "Allow modifying", value: allowModify, onChange: onAllowModifyChange },
            { label: "Allow copying text", value: allowCopy, onChange: onAllowCopyChange },
          ].map((row) => (
            <button
              key={row.label}
              type="button"
              disabled={disabled}
              onClick={() => row.onChange(!row.value)}
              className={cn(
                "flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-all",
                row.value
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-border bg-card text-muted-foreground"
              )}
            >
              <span>{row.label}</span>
              <span className="text-[10px] font-bold uppercase tracking-wide">
                {row.value ? "On" : "Off"}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
