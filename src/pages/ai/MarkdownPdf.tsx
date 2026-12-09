import { AiDocPanel } from "@/components/ai/AiDocPanel";
import { aiApi } from "@/services/aiApi";

export default function MarkdownPdf() {
  return (
    <AiDocPanel
      title="PDF to Markdown (AI)"
      subtitle="Turn a PDF into clean Markdown for notes, docs, and LLM workflows."
      actionLabel="Convert to Markdown"
      accent="from-zinc-500/20 to-zinc-500/5"
      tone="sky"
      presets={[
        { id: "default", label: "Structured", hint: "Headings, lists, tables" },
      ]}
      onRun={(fileKey) => aiApi.toMarkdown(fileKey)}
    />
  );
}
