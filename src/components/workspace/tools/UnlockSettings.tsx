import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Unlock } from "lucide-react";

interface UnlockSettingsProps {
  password: string;
  onPasswordChange: (pwd: string) => void;
  disabled?: boolean;
}

export const UnlockSettings: React.FC<UnlockSettingsProps> = ({
  password,
  onPasswordChange,
  disabled = false,
}) => {
  const [show, setShow] = useState(false);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-muted/50 p-3.5 flex items-start gap-3">
        <Unlock className="h-4 w-4 text-primary mt-0.5 shrink-0" />
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Enter the current password used to open this PDF. Unlock removes encryption so the file can be edited and shared freely.
        </p>
      </div>
      <div className="space-y-2">
        <Label className="text-xs font-semibold text-muted-foreground">PDF password</Label>
        <div className="relative">
          <Input
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Required"
            disabled={disabled}
            className="h-9 text-sm pr-10"
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-muted-foreground hover:text-foreground"
          >
            {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
