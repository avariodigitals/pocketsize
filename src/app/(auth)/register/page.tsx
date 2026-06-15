"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type RegisterRole = "CUSTOMER" | "SUPPLIER" | "DISPATCH";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [role, setRole] = useState<RegisterRole>("CUSTOMER");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          organizationName,
          role,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error?.message || "Registration failed");
        setLoading(false);
        return;
      }

      router.push("/login");
    } catch {
      setError("An unexpected error occurred");
      setLoading(false);
    }
  }

  return (
  
    
    <div className="min-h-screen flex flex-col lg:flex-row items-center justify-center p-6 lg:p-0">
      {/* Left: Brand — same as login */}
      <div className="flex-1 w-full lg:w-auto flex flex-col items-center lg:items-start justify-center px-6 lg:px-20 py-10 lg:py-0">
         <h1 className="text-6xl sm:text-7xl lg:text-[40px] font-bold tracking-tight leading-none">
         <span className="text-[#E8DCC8]">Create Free Account </span>
        </h1>
        
        <h1 className="text-5xl sm:text-6xl lg:text-[90px] font-bold tracking-tight leading-[1.05]">
          <span className="text-white">Start using Pocket</span>
          
          <span className="text-[#00B8A9]"> Size</span><br />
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
      </div>

      {/* Right: Glass Form */}
      <div className="flex-1 w-full lg:w-auto flex items-center justify-center px-6 lg:px-20 py-10 lg:py-0">
        <div className="w-full max-w-[420px] rounded-[20px] bg-white/5 backdrop-blur-2xl border border-white/10 p-8 shadow-2xl">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white tracking-tight">
              Create your account
            </h2>
            <p className="mt-1 text-[15px] text-white/50">
              Start using Pocket Size today
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[13px] font-medium text-white/70 mb-1.5">
                Full name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Smith"
                required
                className="w-full h-[48px] px-4 rounded-xl border border-white/10 bg-white/10 text-[15px] text-white placeholder:text-white/30 outline-none focus:border-[#00B8A9] focus:ring-1 focus:ring-[#00B8A9] transition-all"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-white/70 mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
                className="w-full h-[48px] px-4 rounded-xl border border-white/10 bg-white/10 text-[15px] text-white placeholder:text-white/30 outline-none focus:border-[#00B8A9] focus:ring-1 focus:ring-[#00B8A9] transition-all"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-white/70 mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters"
                required
                minLength={8}
                className="w-full h-[48px] px-4 rounded-xl border border-white/10 bg-white/10 text-[15px] text-white placeholder:text-white/30 outline-none focus:border-[#00B8A9] focus:ring-1 focus:ring-[#00B8A9] transition-all"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-white/70 mb-1.5">
                Organization
              </label>
              <input
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Company name"
                required
                className="w-full h-[48px] px-4 rounded-xl border border-white/10 bg-white/10 text-[15px] text-white placeholder:text-white/30 outline-none focus:border-[#00B8A9] focus:ring-1 focus:ring-[#00B8A9] transition-all"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-white/70 mb-1.5">
                I am a
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as RegisterRole)}
                className="w-full h-[48px] px-4 rounded-xl border border-white/10 bg-white/10 text-[15px] text-white outline-none focus:border-[#00B8A9] focus:ring-1 focus:ring-[#00B8A9] transition-all appearance-none"
              >
                <option value="CUSTOMER" className="bg-[#0A1A2F]">Buyer / Customer</option>
                <option value="SUPPLIER" className="bg-[#0A1A2F]">Supplier</option>
                <option value="DISPATCH" className="bg-[#0A1A2F]">Dispatch Partner</option>
              </select>
            </div>

            {error && (
              <p className="text-sm text-[#F87171] font-medium">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[48px] rounded-xl bg-[#00B8A9] text-white text-[15px] font-semibold hover:bg-[#00A599] transition-colors disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-sm text-center text-white/40">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[#00B8A9] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
