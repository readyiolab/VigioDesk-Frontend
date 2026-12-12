import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  LIBRARY_GROUPS,
  SHAPE_CATEGORIES,
  type ShapeCategory,
} from "@/lib/diagram/shapes";

type Props = {
  open: boolean;
  enabled: Set<string>;
  showNames: boolean;
  onToggleShowNames: (v: boolean) => void;
  onApply: (nextEnabled: Set<string>) => void;
  onClose: () => void;
};

export function LibrariesModal({
  open,
  enabled,
  showNames,
  onToggleShowNames,
  onApply,
  onClose,
}: Props) {
  const [draft, setDraft] = useState<Set<string>>(() => new Set(enabled));
  const [query, setQuery] = useState("");

  // Sync draft when modal opens
  useMemo(() => {
    if (open) setDraft(new Set(enabled));
  }, [open, enabled]);

  const filteredByGroup = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groups = new Map<string, ShapeCategory[]>();
    for (const g of LIBRARY_GROUPS) groups.set(g, []);
    for (const cat of SHAPE_CATEGORIES) {
      if (
        q &&
        !cat.label.toLowerCase().includes(q) &&
        !(cat.description?.toLowerCase().includes(q)) &&
        !cat.shapes.some((s) => s.label.toLowerCase().includes(q))
      ) {
        continue;
      }
      const list = groups.get(cat.group) ?? [];
      list.push(cat);
      groups.set(cat.group, list);
    }
    return groups;
  }, [query]);

  if (!open) return null;

  const toggle = (id: string) => {
    setDraft((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-label="Shape Libraries"
        className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#cfd8e3] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#e2e8f0] px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-[#0f172a]">Libraries (More Shapes)</h2>
            <p className="text-[11px] text-[#64748b]">
              Enable shape libraries in the left sidebar ({draft.size} enabled)
            </p>
          </div>
          <button
            type="button"
            className="rounded p-1 hover:bg-[#f1f5f9]"
            onClick={onClose}
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="border-b border-[#e2e8f0] px-4 py-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94a3b8]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search libraries (e.g. AWS, Kubernetes, UML, BPMN, Mockups)…"
              className="h-8 pl-8 text-xs"
              autoFocus
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {LIBRARY_GROUPS.map((groupName) => {
            const list = filteredByGroup.get(groupName) ?? [];
            if (!list.length) return null;
            return (
              <section key={groupName}>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                  {groupName}
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {list.map((cat) => {
                    const checked = draft.has(cat.id);
                    return (
                      <label
                        key={cat.id}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#e2e8f0] px-3 py-2 transition hover:border-[#93c5fd] hover:bg-[#f8fafc]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#0f172a]">
                            {cat.label}
                            <span className="ml-1.5 text-[10px] font-normal text-[#94a3b8]">
                              ({cat.shapes.length})
                            </span>
                          </p>
                          {cat.description ? (
                            <p className="truncate text-[10px] text-[#64748b]">{cat.description}</p>
                          ) : null}
                        </div>
                        <Switch checked={checked} onCheckedChange={() => toggle(cat.id)} />
                      </label>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#334155]">
            <Switch checked={showNames} onCheckedChange={onToggleShowNames} />
            <span>Shape names</span>
          </label>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              className="bg-[#2563eb] hover:bg-[#1d4ed8]"
              onClick={() => {
                onApply(draft);
                onClose();
              }}
            >
              Apply
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
