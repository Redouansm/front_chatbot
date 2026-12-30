import { NextRequest } from "next/server";

const CHATBOT_URL = process.env.CHATBOT_URL ?? "http://localhost:8100";

// ── POST /api/chatbot — streaming SSE ────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const { question, token } = await req.json();

    if (!question || typeof question !== "string") {
      return new Response(
        `data: {"type":"token","text":"❌ Question manquante."}\n\ndata: {"type":"done"}\n\n`,
        { headers: { "Content-Type": "text/event-stream" } }
      );
    }

    if (!token) {
      return new Response(
        `data: {"type":"token","text":"❌ Vous devez être connecté."}\n\ndata: {"type":"done"}\n\n`,
        { headers: { "Content-Type": "text/event-stream" } }
      );
    }

    // Appel vers le chatbot Python en streaming
    const res = await fetch(`${CHATBOT_URL}/ask/stream`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ question, token }),
      signal:  AbortSignal.timeout(600_000),
    });

    if (!res.ok || !res.body) {
      throw new Error(`Chatbot HTTP ${res.status}`);
    }

    // Transmettre le stream directement au client
    return new Response(res.body, {
      headers: {
        "Content-Type":     "text/event-stream",
        "Cache-Control":    "no-cache",
        "X-Accel-Buffering": "no",
      },
    });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[chatbot stream route]", message);

    let text = "❌ Le chatbot est temporairement indisponible.";
    if (message.includes("timeout") || message.includes("abort")) {
      text = "⏱️ La réponse prend trop de temps. Posez une question plus simple.";
    } else if (message.includes("ECONNREFUSED") || message.includes("fetch")) {
      text = "🔌 Impossible de joindre le chatbot.";
    }

    return new Response(
      `data: {"type":"token","text":"${text}"}\n\ndata: {"type":"done"}\n\n`,
      { headers: { "Content-Type": "text/event-stream" } }
    );
  }
}

// ── DELETE /api/chatbot — reset session ──────────────────────────────
export async function DELETE(req: NextRequest) {
  try {
    const { token } = await req.json();
    if (!token) return new Response(JSON.stringify({ status: "error" }), { status: 400 });
    const res = await fetch(`${CHATBOT_URL}/session`, {
      method:  "DELETE",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ token }),
      signal:  AbortSignal.timeout(5_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return new Response(JSON.stringify({ status: "ok" }));
  } catch {
    return new Response(JSON.stringify({ status: "error" }));
  }
}
