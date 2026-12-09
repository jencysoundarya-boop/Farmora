"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bot, Loader2, Send, Sparkles, X } from "lucide-react";
import type { AIConversationResponse } from "@/types/farmora";

export function FarmerAIChat() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<
    Array<{ role: "user" | "ai"; text: string; res?: AIConversationResponse }>
  >([]);

  const ask = async (q: string) => {
    if (!q.trim() || loading) return;
    setHistory((prev) => [...prev, { role: "user", text: q }]);
    setQuestion("");
    setLoading(true);
    try {
      const r = await fetch("/api/farmer/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await r.json();
      setHistory((prev) => [
        ...prev,
        {
          role: "ai",
          text: data.answer || data.error || "Unable to answer right now.",
          res: r.ok ? data : undefined,
        },
      ]);
    } catch {
      setHistory((prev) => [
        ...prev,
        { role: "ai", text: "Network error reaching FARMORA AI." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-16 sm:bottom-6 right-5 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 bg-[#104D32] hover:bg-[#0A3821] text-white px-4 py-3 rounded-2xl shadow-lg text-xs font-semibold cursor-pointer transition-all"
        >
          <Sparkles className="w-4 h-4 text-[#E8B94F]" />
          FARMORA AI
        </button>
      ) : (
        <div className="w-[340px] max-w-[90vw] bg-white border border-[#E8EDE8] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
          <div className="bg-[#104D32] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#E8B94F]" />
              <span className="text-xs font-bold">
                FARMORA AI Farm Assistant
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 space-y-2.5 max-h-72 overflow-y-auto bg-[#F7FAF6] text-xs">
            {history.length === 0 && (
              <div className="space-y-2">
                <p className="text-[#718078]">
                  Ask about your farm&apos;s live data:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Am I priced right?",
                    "What is my net profit?",
                    "What should I harvest next?",
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => ask(prompt)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#E8EDE8] text-[#104D32] font-medium hover:bg-[#EAF5EC] cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {history.map((item, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-xl ${
                  item.role === "user"
                    ? "bg-[#104D32] text-white ml-8"
                    : "bg-white border border-[#E8EDE8] text-[#183B2B] mr-4 space-y-1.5"
                }`}
              >
                <p>{item.text}</p>
                {item.res?.suggestedActions && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.res.suggestedActions.map((act) => (
                      <Link
                        key={act.href}
                        href={act.href}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EAF5EC] text-[#104D32] hover:underline"
                      >
                        {act.label} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-1.5 text-[#718078]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Analyzing farm records...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
            className="p-2.5 border-t border-[#E8EDE8] bg-white flex items-center gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask FARMORA AI..."
              className="flex-1 text-xs border border-[#E8EDE8] rounded-xl px-3 py-2 focus:outline-none focus:border-[#104D32]"
            />
            <button
              type="submit"
              disabled={loading}
              className="p-2 rounded-xl bg-[#104D32] text-white hover:bg-[#0A3821] cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
