import { useMemo, useState } from "react";
import { Eye, EyeOff, Plus, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DiagramPage } from "@/lib/diagram/model";

type Props = {
  page: DiagramPage;
  selectedTags: string[];
  hasSelection: boolean;
  onAddTagToSelection: (tag: string) => void;
  onRemoveTagFromSelection: (tag: string) => void;
  onSelectByTag: (tag: string) => void;
  onToggleTagVisibility: (tag: string, visible: boolean) => void;
};

export function TagsPanel({
  page,
  selectedTags,
  hasSelection,
  onAddTagToSelection,
  onRemoveTagFromSelection,
  onSelectByTag,
  onToggleTagVisibility,
}: Props) {
  const [newTag, setNewTag] = useState("");
  const [hiddenTags, setHiddenTags] = useState<Set<string>>(() => new Set());

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const node of page.nodes) {
      for (const t of node.tags ?? []) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [page.nodes]);

  const submit = () => {
    const t = newTag.trim();
    if (!t || !hasSelection) return;
    onAddTagToSelection(t);
    setNewTag("");
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-3">
      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
          Add tag to selection
        </p>
        <div className="flex gap-1.5">
          <Input
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            placeholder={hasSelection ? "Enter tag name…" : "Select shapes first"}
            disabled={!hasSelection}
            className="h-8 text-xs"
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!hasSelection || !newTag.trim()}
            onClick={submit}
            className="h-8 px-2"
          >
            <Plus className="size-3.5" />
          </Button>
        </div>
        {hasSelection && selectedTags.length > 0 ? (
          <div className="flex flex-wrap gap-1 pt-1">
            {selectedTags.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] px-2 py-0.5 text-[11px] font-medium text-[#1d4ed8]"
              >
                {t}
                <button
                  type="button"
                  onClick={() => onRemoveTagFromSelection(t)}
                  className="rounded-full hover:bg-[#dbeafe]"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto border-t border-[#e2e8f0] pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
          Diagram tags ({allTags.length})
        </p>
        {!allTags.length ? (
          <p className="py-4 text-xs text-muted-foreground">
            No tags in this diagram yet. Select shapes to tag them, then select or hide them together.
          </p>
        ) : (
          <ul className="space-y-1">
            {allTags.map(([tag, count]) => {
              const hidden = hiddenTags.has(tag);
              return (
                <li
                  key={tag}
                  className="flex items-center justify-between gap-2 rounded-md border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => onSelectByTag(tag)}
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left font-medium text-[#0f172a] hover:text-[#2563eb]"
                    title="Select all shapes with this tag"
                  >
                    <Tag className="size-3 shrink-0 text-[#64748b]" />
                    <span className="truncate">{tag}</span>
                    <span className="text-[10px] text-[#94a3b8]">({count})</span>
                  </button>
                  <button
                    type="button"
                    className="rounded p-1 hover:bg-[#f1f5f9]"
                    title={hidden ? "Show tagged shapes" : "Hide tagged shapes"}
                    onClick={() => {
                      const next = new Set(hiddenTags);
                      if (hidden) next.delete(tag);
                      else next.add(tag);
                      setHiddenTags(next);
                      onToggleTagVisibility(tag, hidden);
                    }}
                  >
                    {hidden ? (
                      <EyeOff className="size-3.5 text-[#94a3b8]" />
                    ) : (
                      <Eye className="size-3.5 text-[#475569]" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
