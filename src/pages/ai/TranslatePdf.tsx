import { AiDocPanel } from "@/components/ai/AiDocPanel";
import { aiApi } from "@/services/aiApi";

export default function TranslatePdf() {
  return (
    <AiDocPanel
      title="Translate PDF with AI"
      subtitle="Translate document text into another language while keeping structure readable."
      actionLabel="Translate"
      accent="from-rose-500/20 to-rose-500/5"
      tone="fuchsia"
      presets={[
        { id: "Spanish", label: "Spanish", hint: "Español" },
        { id: "French", label: "French", hint: "Français" },
        { id: "German", label: "German", hint: "Deutsch" },
        { id: "Hindi", label: "Hindi", hint: "हिन्दी" },
        { id: "English", label: "English", hint: "Clear English" },
      ]}
      onRun={(fileKey, lang) => aiApi.translate(fileKey, lang)}
    />
  );
}
