import { Circle, GitBranch, Network, Sparkles, Wand2, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  onLayout: (kind: string) => void;
  onMagicCleanup: () => void;
  onAutoRoute: () => void;
};

const LAYOUT_CARDS = [
  {
    id: "vertical-flow",
    title: "Flow, top to bottom",
    desc: "Steps and decisions. Best for processes.",
    icon: Workflow,
  },
  {
    id: "horizontal-flow",
    title: "Flow, left to right",
    desc: "Like above, as a timeline.",
    icon: Workflow,
  },
  {
    id: "vertical-tree",
    title: "Tree, top to bottom",
    desc: "One parent, many children.",
    icon: GitBranch,
  },
  {
    id: "horizontal-tree",
    title: "Tree, left to right",
    desc: "For long hierarchies.",
    icon: GitBranch,
  },
  {
    id: "radial-tree",
    title: "Radial tree",
    desc: "Center outwards.",
    icon: Network,
  },
  {
    id: "organic",
    title: "Spread out (Organic)",
    desc: "Networks without a direction.",
    icon: Network,
  },
  {
    id: "circle",
    title: "Circle",
    desc: "Cycles and peers.",
    icon: Circle,
  },
];

export function ArrangeDiagramPanel({ onLayout, onMagicCleanup, onAutoRoute }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-3">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-9 w-full justify-start gap-2 border-[#bfdbfe] bg-[#eff6ff] text-xs font-medium text-[#1d4ed8] hover:bg-[#dbeafe]"
        onClick={onMagicCleanup}
      >
        <Sparkles className="size-3.5" />
        Tidy up & snap to grid
      </Button>

      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
          Layouts
        </p>
        {LAYOUT_CARDS.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onLayout(card.id)}
            className="flex w-full items-start gap-2.5 rounded-lg border border-[#e2e8f0] bg-white p-2.5 text-left transition hover:border-[#93c5fd] hover:bg-[#f8fafc]"
          >
            <card.icon className="mt-0.5 size-4 shrink-0 text-[#475569]" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#0f172a]">{card.title}</p>
              <p className="text-[10px] text-[#64748b]">{card.desc}</p>
            </div>
          </button>
        ))}

        <button
          type="button"
          onClick={onAutoRoute}
          className="flex w-full items-start gap-2.5 rounded-lg border border-[#e2e8f0] bg-white p-2.5 text-left transition hover:border-[#93c5fd] hover:bg-[#f8fafc]"
        >
          <Wand2 className="mt-0.5 size-4 shrink-0 text-[#475569]" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#0f172a]">Connectors only</p>
            <p className="text-[10px] text-[#64748b]">Shapes stay, lines avoid shapes.</p>
          </div>
        </button>
      </div>
    </div>
  );
}
