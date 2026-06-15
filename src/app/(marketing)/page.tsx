import { AnimatedChat } from "@/components/auth/animated-chat";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0A1A2F] flex flex-col">
      {/* Header */}
      <header className="px-6 sm:px-10 py-5 flex items-center justify-between">
        <span className="text-[15px] font-bold text-white tracking-tight">
          Pocket <span className="text-[#00B8A9]">Size</span>
        </span>
        <div className="flex items-center gap-4">
          <Link
            href="/login"
            className="text-sm text-white/70 hover:text-white transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="text-sm font-medium bg-[#00B8A9] hover:bg-[#00A599] text-white px-4 py-2 rounded-xl transition-colors"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero — Split Layout */}
      <main className="flex-1 flex flex-col lg:flex-row items-center">
        {/* Left: Animated Chat */}
        <div className="flex-1 w-full px-6 sm:px-10 py-10 lg:py-0 lg:pr-16">
          <div className="max-w-lg mx-auto lg:mx-0 lg:ml-auto">
            <AnimatedChat />
          </div>
        </div>

        {/* Right: Brand + CTA */}
        <div className="flex-1 w-full px-6 sm:px-10 py-10 lg:py-0 lg:pl-16 flex items-center">
          <div className="max-w-lg">
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold text-white tracking-tight leading-[1.1] mb-6">
              Procurement,{" "}
              <span className="text-[#00B8A9]">simplified.</span>
            </h1>
            <p className="text-[17px] text-white/60 leading-relaxed mb-8 max-w-md">
              From request to delivery, Pocket Size helps you buy smarter,
              control costs, and get what you need without the procurement
              headache.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 bg-[#00B8A9] hover:bg-[#00A599] text-white font-medium px-6 py-3 rounded-xl transition-colors"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 border border-white/20 hover:border-white/40 text-white font-medium px-6 py-3 rounded-xl transition-colors"
              >
                Sign In
              </Link>
            </div>

            {/* Role Cards */}
            <div className="mt-12 grid grid-cols-3 gap-3">
              {[
                { label: "Buyers", desc: "Submit requests" },
                { label: "Suppliers", desc: "Submit quotes" },
                { label: "Operations", desc: "Approve & manage" },
              ].map((role) => (
                <div
                  key={role.label}
                  className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
                >
                  <p className="text-sm font-semibold text-white mb-0.5">
                    {role.label}
                  </p>
                  <p className="text-xs text-white/40">{role.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 sm:px-10 py-6 border-t border-white/10">
        <p className="text-sm text-white/30">
          &copy; {new Date().getFullYear()} Pocket Size. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
