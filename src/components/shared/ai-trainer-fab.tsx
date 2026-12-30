"use client";

import { useEffect, useState } from "react";

import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { AiTrainerChat } from "./ai-trainer-chat";
import {
  type AiTrainerSide,
  loadAiTrainerSide,
  saveAiTrainerSide,
} from "./ai-trainer-preferences";

export function AiTrainerFab() {
  const t = useTranslations("aiTrainer");
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<AiTrainerSide>("right");

  useEffect(() => {
    setSide(loadAiTrainerSide());
  }, []);

  const persistSide = (next: AiTrainerSide) => {
    setSide(next);
    saveAiTrainerSide(next);
  };

  return (
    <>
      <AiTrainerChat
        open={open}
        side={side}
        onSideChange={persistSide}
        onClose={() => setOpen(false)}
      />

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t("openAria")}
          aria-expanded={false}
          className={cn(
            "fixed bottom-4 z-40 inline-flex size-12 items-center justify-center rounded-full sm:bottom-6",
            side === "left" ? "start-4 sm:start-6" : "end-4 sm:end-6",
            "text-[var(--sidebar-on-gradient)]",
            "border border-[color-mix(in_srgb,var(--sidebar-on-gradient)_22%,transparent)]",
            "bg-[radial-gradient(circle_at_30%_30%,color-mix(in_srgb,var(--sidebar-on-gradient)_28%,transparent),transparent_58%),linear-gradient(135deg,var(--sidebar-gradient-from)_0%,var(--sidebar-gradient-to)_100%)]",
            "shadow-[0_8px_24px_color-mix(in_srgb,var(--primary)_28%,transparent),0_2px_8px_color-mix(in_srgb,black_20%,transparent)]",
            "transition-all duration-200",
            "hover:scale-[1.04] hover:shadow-[0_10px_30px_color-mix(in_srgb,var(--primary)_38%,transparent),0_4px_12px_color-mix(in_srgb,black_26%,transparent)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          )}
        >
          <Sparkles className="size-4.5" aria-hidden />
        </button>
      )}
    </>
  );
}
