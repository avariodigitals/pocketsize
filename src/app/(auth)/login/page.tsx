"use client";

import { useState, useEffect } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

const examples = [
  "I need 20 office chairs within ₦2,500,000",
  "Looking for a reliable diesel supplier",
  "Need laptops for a new team",
  "Source hotel supplies for 50 rooms",
  "Find industrial safety equipment",
  "Procure building materials for site delivery",
  "Need branded merchandise for an event",
  "Looking for catering supplies this week",
];

function TypewriterExamples() {
  const [displayText, setDisplayText] = useState("");
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"typing" | "pause" | "erasing">("typing");
  const [charIndex, setCharIndex] = useState(0);

  const current = examples[index];

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    if (phase === "typing") {
      if (charIndex < current.length) {
        timeout = setTimeout(() => {
          setDisplayText(current.slice(0, charIndex + 1));
          setCharIndex(charIndex + 1);
        }, 40);
      } else {
        timeout = setTimeout(() => setPhase("pause"), 1800);
      }
    } else if (phase === "pause") {
      timeout = setTimeout(() => {
        setPhase("erasing");
        setCharIndex(displayText.length);
      }, 1200);
    } else if (phase === "erasing") {
      if (charIndex > 0) {
        timeout = setTimeout(() => {
          setDisplayText(displayText.slice(0, charIndex - 1));
          setCharIndex(charIndex - 1);
        }, 20);
      } else {
        setDisplayText("");
        setIndex((prev) => (prev + 1) % examples.length);
        setPhase("typing");
        setCharIndex(0);
      }
    }

    return () => clearTimeout(timeout);
  }, [phase, charIndex, displayText, current]);

  return (
    <div className="h-10 flex items-center">
      <p className="text-xl sm:text-2xl text-white/80 font-medium">
        {displayText}
        <span className="inline-block w-[2px] h-5 bg-[#00B8A9] ml-1 animate-pulse align-middle" />
      </p>
    </div>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Invalid email or password");
      setLoading(false);
    } else {
      router.push("/dashboard");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row items-center justify-center p-6 lg:p-0">
      {/* Left: Brand */}
      <div className="flex-1 w-full lg:w-auto flex flex-col items-center lg:items-start justify-start lg:justify-center px-6 lg:px-20 pt-10 pb-6 lg:pt-0 lg:pb-0">
        {/* Logo */}
        <h1 className="text-5xl sm:text-6xl lg:text-[50px] font-bold tracking-tight leading-none">
          <span className="text-white">Welcome back to </span>
          <br>
          
          </br>
          <span className="text-white lg:text-[120px] font-bold tracking-tight">Pocket </span>
          <span className="text-[#00B8A9] lg:text-[120px] font-bold tracking-tight">Size</span>
        </h1>

 <p className="mt-6 text-[17px] text-white/60 leading-relaxed max-w-sm text-center lg:text-left">
          Tell us what you need. Set your budget. Pocket Size handles everything else.
        </p>
        <div className="mt-6 flex flex-wrap gap-2 justify-center lg:justify-start">
          {["Budget Intelligence", "Verified Suppliers", "Smart Procurement", "Better Outcomes"].map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-medium text-white/50"
            >
              {tag}
            </span>
          ))}
        </div>
       

        {/* Animated typing examples */}
        <div className="mt-8">
          <TypewriterExamples />
        </div>
      </div>

      {/* Right: Glass Form */}
      <div className="flex-1 w-full lg:w-auto flex items-center justify-center px-6 lg:px-20 py-10 lg:py-0">
        <div className="w-full max-w-[420px] rounded-[20px] bg-white/5 backdrop-blur-2xl border border-white/10 p-8 shadow-2xl">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white tracking-tight">
              Welcome back
            </h2>
            <p className="mt-1 text-[15px] text-white/50">
              Sign in to your account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-[13px] font-medium text-white/70 mb-1.5"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
                className="w-full h-[48px] px-4 rounded-xl border border-white/10 bg-white/10 text-[15px] text-white placeholder:text-white/30 outline-none focus:border-[#00B8A9] focus:ring-1 focus:ring-[#00B8A9] transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-[13px] font-medium text-white/70 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full h-[48px] px-4 pr-12 rounded-xl border border-white/10 bg-white/10 text-[15px] text-white placeholder:text-white/30 outline-none focus:border-[#00B8A9] focus:ring-1 focus:ring-[#00B8A9] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-white/20 bg-white/10 text-[#00B8A9] focus:ring-[#00B8A9]"
                />
                <span className="text-[13px] text-white/50">Remember me</span>
              </label>
              <span className="text-[13px] font-medium text-white/30 cursor-not-allowed">
                Forgot password?
              </span>
            </div>

            {error && (
              <p className="text-sm text-[#F87171] font-medium">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[48px] rounded-xl bg-[#00B8A9] text-white text-[15px] font-semibold hover:bg-[#00A599] transition-colors disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-sm text-center text-white/40">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-medium text-[#00B8A9] hover:underline">
              Get started
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
