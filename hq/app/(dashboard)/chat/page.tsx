"use client";

import { useState, useRef, useEffect } from "react";
import { Send, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "What's next?",
  "Plan my week.",
  "What logistics are still missing for upcoming shows?",
  "What deadlines are approaching?",
  "Do I have any scheduling conflicts?",
  "What should I focus on today?",
  "Summarize the next 30 days.",
];

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(msg?: string) {
    const text = (msg || input).trim();
    if (!text || loading) return;

    setInput("");
    const newMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: newMessages.slice(-10).slice(0, -1),
        }),
      });
      const data = await res.json();
      setMessages([...newMessages, { role: "assistant", content: data.reply || data.error }]);
    } catch {
      setMessages([...newMessages, { role: "assistant", content: "Something went wrong. Try again." }]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="px-6 py-4 border-b border-zinc-800 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
            <span className="text-xs font-black text-violet-400">HQ</span>
          </div>
          <div>
            <h1 className="text-sm font-semibold text-zinc-100">HQ Chat</h1>
            <p className="text-xs text-zinc-500">Your AI chief-of-staff</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-green-400 pulse-dot" />
            <span className="text-xs text-zinc-500">Online</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="space-y-6 py-4">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center mx-auto">
                <span className="text-xl font-black text-violet-400">HQ</span>
              </div>
              <p className="text-zinc-300 font-medium text-sm">What can I help you with?</p>
              <p className="text-zinc-600 text-xs max-w-xs mx-auto">
                Ask me about your schedule, upcoming shows, travel logistics, deadlines, or anything else.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 max-w-lg mx-auto">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-left px-4 py-2.5 rounded-lg border border-zinc-800 text-sm text-zinc-400 hover:border-zinc-600 hover:text-zinc-200 hover:bg-zinc-800/40 transition-all"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={cn(
              "flex gap-3",
              msg.role === "user" ? "justify-end" : "justify-start"
            )}
          >
            {msg.role === "assistant" && (
              <div className="w-7 h-7 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-black text-violet-400">HQ</span>
              </div>
            )}
            <div
              className={cn(
                "max-w-2xl rounded-xl px-4 py-3 text-sm",
                msg.role === "user"
                  ? "bg-violet-600 text-white"
                  : "bg-zinc-800/80 text-zinc-200 border border-zinc-700/50"
              )}
            >
              {msg.role === "assistant" ? (
                <div className="prose-hq">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 justify-start">
            <div className="w-7 h-7 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-black text-violet-400">HQ</span>
            </div>
            <div className="bg-zinc-800/80 border border-zinc-700/50 rounded-xl px-4 py-3">
              <div className="flex items-center gap-1.5">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-zinc-500 pulse-dot"
                    style={{ animationDelay: `${i * 0.2}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-6 py-4 border-t border-zinc-800 flex-shrink-0">
        <div className="flex items-end gap-3 max-w-3xl mx-auto">
          <Textarea
            placeholder="Ask HQ anything..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 min-h-[48px] max-h-[140px] resize-none"
            rows={1}
          />
          <Button
            variant="primary"
            size="icon"
            className="h-9 w-9 flex-shrink-0"
            onClick={() => send()}
            disabled={loading || !input.trim()}
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
        <p className="text-xs text-zinc-700 text-center mt-2">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
