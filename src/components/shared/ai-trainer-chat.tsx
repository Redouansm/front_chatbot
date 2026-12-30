"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { Bot, Check, Loader2, Maximize2, Minimize2, RotateCcw, Send, Settings2, Sparkles, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarkdownMessage } from "@/components/chatbot/format-message";
import { useChatbot } from "@/components/chatbot/use-chatbot";
import { cn } from "@/lib/utils";
import type { AiTrainerSide } from "./ai-trainer-preferences";

type AiTrainerChatProps = {
  open: boolean;
  side: AiTrainerSide;
  onSideChange: (side: AiTrainerSide) => void;
  onClose: () => void;
};

export function AiTrainerChat({
  open,
  side,
  onSideChange,
  onClose,
}: AiTrainerChatProps) {
  const t = useTranslations("aiTrainer");
  // Conversation avec le chatbot : POST /api/chatbot → chatbot Python, réponse en streaming.
  const { messages, loading: isLoading, send, reset } = useChatbot();
  const [input, setInput] = useState("");
  const [showPrefs, setShowPrefs] = useState(false);
  const [large, setLarge] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) setShowPrefs(false);
  }, [open]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isLoading, open]);

  useEffect(() => {
    if (!open) return;

    function handleEscape(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open, onClose]);

  async function handleSend(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    setInput("");
    await send(trimmed);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void handleSend(input);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend(input);
    }
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${t("title")} — ${t("subtitle")}`}
      className={cn(
        "border-border bg-background z-50 flex flex-col overflow-hidden border shadow-[var(--shadow-md)]",
        "fixed inset-0 rounded-none",
        "lg:absolute lg:inset-auto lg:bottom-6 lg:rounded-xl",
        large ? "w-full lg:w-[min(calc(100vw-3rem),860px)]" : "w-full lg:w-[min(calc(100vw-3rem),420px)]",
        "transition-[width] duration-200",
        side === "left" ? "lg:start-6" : "lg:end-6",
        "animate-in fade-in-0 slide-in-from-bottom-4 duration-200",
      )}
    >
      <div className="flex shrink-0 items-center justify-between bg-[linear-gradient(135deg,var(--sidebar-gradient-from)_0%,var(--sidebar-gradient-to)_100%)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--sidebar-on-gradient)_20%,transparent)] ring-1 ring-[color-mix(in_srgb,var(--sidebar-on-gradient)_30%,transparent)]">
            <Sparkles className="size-4 text-[var(--sidebar-on-gradient)]" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-semibold text-[var(--sidebar-on-gradient)]">
              {t("title")}
            </p>
            <p className="text-xs text-[var(--sidebar-on-gradient-muted)]">
              {t("subtitle")}
            </p>
          </div>
        </div>
        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void reset()}
            aria-label={t("resetAria")}
            title={t("resetAria")}
            className="flex size-8 items-center justify-center rounded-full text-[var(--sidebar-on-gradient-muted)] transition-colors hover:bg-[color-mix(in_srgb,var(--sidebar-on-gradient)_15%,transparent)] hover:text-[var(--sidebar-on-gradient)]"
          >
            <RotateCcw className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setLarge((v) => !v)}
            aria-label={large ? t("collapseAria") : t("expandAria")}
            title={large ? t("collapseAria") : t("expandAria")}
            className="hidden size-8 items-center justify-center rounded-full text-[var(--sidebar-on-gradient-muted)] transition-colors hover:bg-[color-mix(in_srgb,var(--sidebar-on-gradient)_15%,transparent)] hover:text-[var(--sidebar-on-gradient)] lg:flex"
          >
            {large ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowPrefs((v) => !v)}
            aria-label="Assistant placement preferences"
            className="flex size-8 items-center justify-center rounded-full text-[var(--sidebar-on-gradient-muted)] transition-colors hover:bg-[color-mix(in_srgb,var(--sidebar-on-gradient)_15%,transparent)] hover:text-[var(--sidebar-on-gradient)]"
          >
            <Settings2 className="size-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("closeAria")}
            className="flex size-8 items-center justify-center rounded-full text-[var(--sidebar-on-gradient-muted)] transition-colors hover:bg-[color-mix(in_srgb,var(--sidebar-on-gradient)_15%,transparent)] hover:text-[var(--sidebar-on-gradient)]"
          >
            <X className="size-4" />
          </button>

          {showPrefs ? (
            <div className="bg-popover text-popover-foreground border-border absolute end-0 top-10 min-w-[170px] rounded-lg border p-1 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  onSideChange("right");
                  setShowPrefs(false);
                }}
                className="hover:bg-muted flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs"
              >
                <span>Bottom right</span>
                {side === "right" ? <Check className="size-3.5" /> : null}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSideChange("left");
                  setShowPrefs(false);
                }}
                className="hover:bg-muted flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs"
              >
                <span>Bottom left</span>
                {side === "left" ? <Check className="size-3.5" /> : null}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 lg:min-h-[280px]",
          large ? "lg:max-h-[min(78vh,720px)]" : "lg:max-h-[min(60vh,460px)]",
        )}
      >
        {[{ role: "assistant" as const, content: t("welcome") }, ...messages].map((msg, i) => {
          const enAttente = msg.role === "assistant" && "streaming" in msg && msg.streaming && !msg.content;
          if (enAttente) {
            return (
              <div key={i} className="flex gap-2">
                <span className="bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] text-primary flex size-7 shrink-0 items-center justify-center rounded-full">
                  <Bot className="size-3.5" aria-hidden />
                </span>
                <div className="bg-muted flex items-center gap-2 rounded-2xl rounded-es-md px-3.5 py-2.5">
                  <Loader2 className="text-muted-foreground size-4 animate-spin" aria-hidden />
                  <span className="text-muted-foreground text-sm">
                    {("progress" in msg && msg.progress) || t("thinking")}
                  </span>
                </div>
              </div>
            );
          }
          return (
            <div key={i} className={cn("flex gap-2", msg.role === "user" ? "flex-row-reverse" : "flex-row")}>
              {msg.role === "assistant" && (
                <span className="bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] text-primary flex size-7 shrink-0 items-center justify-center rounded-full">
                  <Bot className="size-3.5" aria-hidden />
                </span>
              )}
              <div
                className={cn(
                  "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground max-w-[85%] rounded-ee-md whitespace-pre-wrap"
                    : "bg-muted text-foreground min-w-0 max-w-[calc(100%-2.25rem)] flex-1 rounded-es-md",
                )}
              >
                {msg.role === "assistant" ? <MarkdownMessage content={msg.content} /> : msg.content}
              </div>
            </div>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-border bg-background flex shrink-0 gap-2 border-t p-3"
      >
        <Input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t("inputPlaceholder")}
          disabled={isLoading}
          className="flex-1"
          autoComplete="off"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!input.trim() || isLoading}
          className="shrink-0"
          aria-label={t("sendAria")}
        >
          <Send className="size-4" />
        </Button>
      </form>
    </div>
  );
}
