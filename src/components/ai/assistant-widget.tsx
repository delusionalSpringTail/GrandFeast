"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle, MessageCircle, Send, TriangleAlert, X } from "lucide-react";

import { apiFetch, ApiError } from "@/lib/api-client";
import { formatCurrency } from "@/lib/dashboard/format";
import { cn } from "@/lib/utils";

interface RecommendedPackage {
  id: string;
  name: string;
  description?: string;
  pricePerGuest: number;
  minGuests: number;
  maxGuests: number;
  imageUrl?: string;
}

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  packages?: RecommendedPackage[];
}

const STARTERS = [
  "Birthday for 80 guests, 40,000 BDT budget",
  "Wedding package for 300 guests",
  "How does payment work?",
  "Vegetarian options for a corporate lunch",
];

const GREETING: ChatTurn = {
  role: "assistant",
  content:
    "Assalamu alaikum! I'm the GrandFeast Assistant. Tell me about your event — occasion, guest count, budget — and I'll recommend real packages from our catering managers.",
};

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([GREETING]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, sending, open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || sending) return;
    setError(null);
    setInput("");
    const history = turns
      .filter((t) => t !== GREETING)
      .slice(-10)
      .map((t) => ({ role: t.role, content: t.content }));
    setTurns((prev) => [...prev, { role: "user", content: message }]);
    setSending(true);
    try {
      const res = await apiFetch<{ reply: string; recommendedPackages?: RecommendedPackage[] }>(
        "/api/ai/chat",
        { method: "POST", body: { message, history }, auth: false },
      );
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.data.reply,
          packages: res.data.recommendedPackages ?? [],
        },
      ]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) {
        setError("The assistant isn't switched on yet. You can still browse packages or contact us — we'll help you pick.");
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "The assistant couldn't reply just now. Please try again.",
        );
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close GrandFeast Assistant" : "Open GrandFeast Assistant"}
        className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-full bg-primary p-3.5 text-sm font-semibold text-primary-foreground shadow-xl transition hover:opacity-90 sm:right-5 sm:bottom-5 sm:px-5"
      >
        {open ? <X className="size-5" /> : <MessageCircle className="size-5" />}
        <span className="hidden sm:inline">{open ? "Close" : "Ask GrandFeast"}</span>
      </button>

      {open ? (
        <section
          aria-label="GrandFeast Assistant chat"
          className="fixed bottom-24 right-4 z-50 flex h-[min(36rem,calc(100dvh-8rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl sm:right-5"
        >
          <header className="flex items-center justify-between gap-3 bg-primary px-5 py-4 text-primary-foreground">
            <div>
              <h2 className="font-semibold leading-tight">GrandFeast Assistant</h2>
              <p className="text-xs opacity-85">Real packages, fixed prices</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-full p-1.5 transition hover:bg-primary-foreground/15">
              <X className="size-5" />
            </button>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {turns.map((turn, i) => (
              <div key={i} className={cn("flex", turn.role === "user" ? "justify-end" : "justify-start")}>
                <div className={cn("max-w-[88%]", turn.role === "user" ? "text-right" : "")}>
                  <p
                    className={cn(
                      "inline-block whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-left text-sm leading-relaxed",
                      turn.role === "user"
                        ? "rounded-br-md bg-primary text-primary-foreground"
                        : "rounded-bl-md bg-accent text-accent-foreground",
                    )}
                  >
                    {turn.content}
                  </p>
                  {turn.packages?.length ? (
                    <div className="mt-2 space-y-2 text-left">
                      {turn.packages.map((pkg) => (
                        <Link
                          key={pkg.id}
                          href={`/packages/${pkg.id}`}
                          onClick={() => setOpen(false)}
                          className="group block rounded-2xl border border-border bg-card p-3.5 transition hover:shadow-md"
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-semibold">{pkg.name}</span>
                            <ArrowRight className="size-4 shrink-0 text-primary transition group-hover:translate-x-0.5" />
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground tabular-nums">
                            {formatCurrency(pkg.pricePerGuest)} / guest · {pkg.minGuests}–{pkg.maxGuests} guests
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}

            {sending ? (
              <p className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md bg-accent px-4 py-2.5 text-sm text-accent-foreground" aria-live="polite">
                <LoaderCircle className="size-4 animate-spin" /> Checking real packages…
              </p>
            ) : null}

            {error ? (
              <p role="alert" className="flex gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {error}
              </p>
            ) : null}
          </div>

          {turns.length <= 1 ? (
            <div className="flex flex-wrap gap-2 px-4 pb-3">
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => send(starter)}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium transition hover:bg-accent hover:text-accent-foreground"
                >
                  {starter}
                </button>
              ))}
            </div>
          ) : null}

          <form
            className="flex items-center gap-2 border-t border-border p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <label htmlFor="assistant-input" className="sr-only">Message the GrandFeast Assistant</label>
            <input
              id="assistant-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Birthday for 80 guests…"
              maxLength={1000}
              className="h-11 min-w-0 flex-1 rounded-full border border-input bg-background px-4 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
            >
              <Send className="size-4" />
            </button>
          </form>
        </section>
      ) : null}
    </>
  );
}
