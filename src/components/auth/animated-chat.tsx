"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Bot, User, ShoppingCart, Sparkles } from "lucide-react";

interface ChatMessage {
  sender: "ai" | "user";
  text: string;
  delay: number;
}

const CONVERSATION: ChatMessage[] = [
  { sender: "ai", text: "Hi, what are you looking for today?", delay: 0 },
  { sender: "user", text: "I need 25 laptops for my company.", delay: 1800 },
  { sender: "ai", text: "What's your budget?", delay: 3600 },
  { sender: "user", text: "\u20A612,000,000", delay: 5200 },
  { sender: "ai", text: "Perfect. I found 4 procurement options that fit your budget. Would you like me to compare them?", delay: 7000 },
];

export function AnimatedChat() {
  const [visibleCount, setVisibleCount] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    // Start animation after a brief delay
    const startTimer = setTimeout(() => setStarted(true), 400);
    return () => clearTimeout(startTimer);
  }, []);

  useEffect(() => {
    if (!started) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    CONVERSATION.forEach((msg, index) => {
      const timer = setTimeout(() => {
        setVisibleCount((prev) => Math.max(prev, index + 1));
      }, msg.delay);
      timers.push(timer);
    });

    // Loop the animation
    const loopTimer = setTimeout(() => {
      setVisibleCount(0);
      setStarted(false);
      setTimeout(() => setStarted(true), 200);
    }, 14000);
    timers.push(loopTimer);

    return () => timers.forEach(clearTimeout);
  }, [started]);

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Chat Header */}
      <div className="flex items-center gap-3 mb-6 px-1">
        <div className="h-10 w-10 rounded-full bg-[#0A1A2F] flex items-center justify-center shrink-0">
          <Sparkles className="h-5 w-5 text-[#00B8A9]" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[#0A1A2F]">Pocket Size Assistant</p>
          <p className="text-xs text-[#94A3B8]">Online</p>
        </div>
      </div>

      {/* Messages */}
      <div className="space-y-4">
        {CONVERSATION.map((msg, i) => {
          const isVisible = i < visibleCount;
          const isAI = msg.sender === "ai";

          return (
            <div
              key={`${msg.text}-${i}`}
              className={cn(
                "flex gap-3 transition-all duration-500",
                isVisible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-3 pointer-events-none"
              )}
            >
              {/* Avatar */}
              <div
                className={cn(
                  "h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                  isAI ? "bg-[#0A1A2F]" : "bg-[#00B8A9]"
                )}
              >
                {isAI ? (
                  <Bot className="h-4 w-4 text-white" />
                ) : (
                  <User className="h-4 w-4 text-white" />
                )}
              </div>

              {/* Bubble */}
              <div
                className={cn(
                  "rounded-2xl px-4 py-3 text-sm leading-relaxed max-w-[75%]",
                  isAI
                    ? "bg-white border border-[#E2E8F0] text-[#0A1A2F] rounded-tl-none"
                    : "bg-[#00B8A9] text-white rounded-tr-none"
                )}
              >
                {msg.text}
              </div>
            </div>
          );
        })}

        {/* CTA Button */}
        <div
          className={cn(
            "flex gap-3 transition-all duration-500",
            visibleCount >= CONVERSATION.length
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-3 pointer-events-none"
          )}
        >
          <div className="h-8 w-8 shrink-0" />
          <div className="bg-[#0A1A2F] text-white rounded-2xl rounded-tl-none px-4 py-3">
            <p className="text-sm mb-3">Ready to streamline your procurement?</p>
            <div className="flex gap-2">
              <a
                href="/register"
                className="inline-flex items-center gap-2 bg-[#00B8A9] hover:bg-[#00A599] text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
              >
                <ShoppingCart className="h-4 w-4" />
                Start Your Request
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
