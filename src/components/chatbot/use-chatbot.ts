"use client";

import { useState, useCallback, useRef } from "react";
import { ensureValidAccessToken } from "@/services/auth/token-access";

export interface Message {
  role:      "user" | "assistant";
  content:   string;
  progress?: string;   // indicateur de progression en cours
  streaming?: boolean; // true pendant le streaming
  timestamp?: Date;
}

export function useChatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const abortRef                = useRef<AbortController | null>(null);

  const send = useCallback(async (question: string) => {
    if (!question.trim() || loading) return;
    setError(null);

    // Ajouter le message utilisateur
    setMessages(prev => [...prev, {
      role:      "user",
      content:   question,
      timestamp: new Date(),
    }]);
    setLoading(true);

    // Ajouter un message assistant vide en attente
    setMessages(prev => [...prev, {
      role:      "assistant",
      content:   "",
      progress:  "🤔 Analyse de la question...",
      streaming: true,
      timestamp: new Date(),
    }]);

    const controller  = new AbortController();
    abortRef.current  = controller;

    try {
      const token = await ensureValidAccessToken();

      const res = await fetch("/api/chatbot", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ question, token }),
        signal:  controller.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let   buffer  = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));

            if (data.type === "progress") {
              // Mettre à jour l'indicateur de progression
              setMessages(prev => {
                const updated = [...prev];
                const last    = updated[updated.length - 1];
                if (last?.role === "assistant") {
                  updated[updated.length - 1] = { ...last, progress: data.text };
                }
                return updated;
              });

            } else if (data.type === "token") {
              // Ajouter le token au contenu
              setMessages(prev => {
                const updated  = [...prev];
                const last     = updated[updated.length - 1];
                if (last?.role === "assistant") {
                  updated[updated.length - 1] = {
                    ...last,
                    content:  last.content + data.text,
                    progress: undefined,
                  };
                }
                return updated;
              });

            } else if (data.type === "done") {
              // Marquer comme terminé
              setMessages(prev => {
                const updated = [...prev];
                const last    = updated[updated.length - 1];
                if (last?.role === "assistant") {
                  updated[updated.length - 1] = { ...last, streaming: false, progress: undefined };
                }
                return updated;
              });
            }
          } catch {
            // Ignorer les lignes malformées
          }
        }
      }

    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      const msg = err instanceof Error ? err.message : "Erreur inconnue";
      setError(msg);
      setMessages(prev => {
        const updated = [...prev];
        const last    = updated[updated.length - 1];
        if (last?.role === "assistant") {
          updated[updated.length - 1] = {
            ...last,
            content:   "❌ Erreur de connexion. Vérifiez votre connexion et réessayez.",
            streaming: false,
            progress:  undefined,
          };
        }
        return updated;
      });
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  }, [loading]);

  const reset = useCallback(async () => {
    // Annuler le streaming en cours
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
    try {
      const token = await ensureValidAccessToken();
      if (token) {
        await fetch("/api/chatbot", {
          method:  "DELETE",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ token }),
        });
      }
    } catch {
      // Silencieux
    }
  }, []);

  return { messages, loading, error, send, reset };
}
