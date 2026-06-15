"use client";

import { useState } from "react";
import { User, Lock, Shield, CheckCircle, AlertCircle, Eye, EyeOff } from "lucide-react";

interface ProfileClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    organizationName: string | null;
    totpEnabled: boolean;
  };
}

export function ProfileClient({ user }: ProfileClientProps) {
  const [activeTab, setActiveTab] = useState<"info" | "security" | "2fa">("info");

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-1 bg-[#F1F5F9] rounded-xl p-1 w-fit">
        {([
          { key: "info" as const, label: "Profile", icon: User },
          { key: "security" as const, label: "Security", icon: Lock },
          { key: "2fa" as const, label: "Two-Factor Auth", icon: Shield },
        ]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key
                ? "bg-white text-[#0A1A2F] shadow-sm"
                : "text-[#64748B] hover:text-[#0A1A2F]"
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "info" && <ProfileInfo user={user} />}
      {activeTab === "security" && <SecurityPanel />}
      {activeTab === "2fa" && <TwoFactorPanel enabled={user.totpEnabled} />}
    </div>
  );
}

function ProfileInfo({ user }: { user: ProfileClientProps["user"] }) {
  return (
    <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm space-y-6">
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 rounded-full bg-[#0A1A2F] flex items-center justify-center text-white text-xl font-bold">
          {user.name?.charAt(0).toUpperCase() || user.email.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-lg font-bold text-[#0A1A2F]">{user.name || "—"}</p>
          <p className="text-sm text-[#475569]">{user.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#F1F5F9]">
        <InfoRow label="Role" value={user.role.replace("_", " ")} />
        <InfoRow label="Organization" value={user.organizationName || "—"} />
        <InfoRow label="Account ID" value={user.id.slice(0, 8)} />
        <InfoRow
          label="Two-Factor"
          value={user.totpEnabled ? "Enabled" : "Not enabled"}
          valueColor={user.totpEnabled ? "text-[#059669]" : "text-[#94A3B8]"}
        />
      </div>
    </div>
  );
}

function InfoRow({ label, value, valueColor = "text-[#0A1A2F]" }: { label: string; value: string; valueColor?: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-[15px] font-medium ${valueColor}`}>{value}</p>
    </div>
  );
}

function SecurityPanel() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to change password");
      setMessage("Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm">
      <h3 className="text-lg font-bold text-[#0A1A2F] mb-1">Change Password</h3>
      <p className="text-sm text-[#475569] mb-6">Update your password to keep your account secure.</p>

      <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
        <PasswordField
          label="Current Password"
          value={currentPassword}
          onChange={setCurrentPassword}
          show={showCurrent}
          toggle={() => setShowCurrent(!showCurrent)}
        />
        <PasswordField
          label="New Password"
          value={newPassword}
          onChange={setNewPassword}
          show={showNew}
          toggle={() => setShowNew(!showNew)}
          hint="Min. 8 characters"
        />
        <PasswordField
          label="Confirm New Password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          show={showNew}
          toggle={() => setShowNew(!showNew)}
        />

        {error && (
          <div className="flex items-center gap-2 text-sm text-[#EF4444]">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}
        {message && (
          <div className="flex items-center gap-2 text-sm text-[#059669]">
            <CheckCircle className="h-4 w-4" />
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="h-[44px] rounded-xl bg-[#0A1A2F] text-white text-sm font-semibold px-6 hover:bg-[#152a47] transition-colors disabled:opacity-50"
        >
          {loading ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  show,
  toggle,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  toggle: () => void;
  hint?: string;
}) {
  return (
    <div>
      <label className="block text-[13px] font-medium text-[#334155] mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          className="w-full h-[48px] px-4 pr-12 rounded-xl border border-[#E2E8F0] bg-white text-[15px] text-[#0A1A2F] placeholder:text-[#94A3B8] outline-none focus:border-[#00B8A9] focus:ring-1 focus:ring-[#00B8A9] transition-all"
        />
        <button
          type="button"
          onClick={toggle}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569]"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {hint && <p className="mt-1 text-[11px] text-[#94A3B8]">{hint}</p>}
    </div>
  );
}

function TwoFactorPanel({ enabled }: { enabled: boolean }) {
  const [step, setStep] = useState<"idle" | "setup" | "verify">(enabled ? "idle" : "idle");
  const [qrUrl, setQrUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function startSetup() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/profile/2fa/setup");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setQrUrl(data.qrUrl);
      setSecret(data.secret);
      setStep("setup");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function verifySetup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/profile/2fa/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, secret }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess("Two-factor authentication enabled successfully.");
      setStep("idle");
      setCode("");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function disable2FA() {
    if (!confirm("Are you sure you want to disable two-factor authentication?")) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/profile/2fa/disable", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess("Two-factor authentication disabled.");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (enabled) {
    return (
      <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-full bg-[#ECFDF5] flex items-center justify-center">
            <Shield className="h-5 w-5 text-[#059669]" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#0A1A2F]">Two-Factor Authentication</h3>
            <p className="text-sm text-[#059669] font-medium">Currently enabled</p>
          </div>
        </div>
        <p className="text-sm text-[#475569] mb-6">
          Your account is protected with an authenticator app. You will be asked for a code when signing in.
        </p>
        <button
          onClick={disable2FA}
          disabled={loading}
          className="h-[44px] rounded-xl border border-[#EF4444] text-[#EF4444] text-sm font-semibold px-6 hover:bg-[#FEF2F2] transition-colors disabled:opacity-50"
        >
          {loading ? "Disabling..." : "Disable 2FA"}
        </button>
        {success && <p className="mt-3 text-sm text-[#059669]">{success}</p>}
        {error && <p className="mt-3 text-sm text-[#EF4444]">{error}</p>}
      </div>
    );
  }

  if (step === "setup") {
    return (
      <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm">
        <h3 className="text-lg font-bold text-[#0A1A2F] mb-1">Set Up Authenticator</h3>
        <p className="text-sm text-[#475569] mb-6">
          Scan the QR code with Google Authenticator, Authy, or any TOTP app.
        </p>

        <div className="flex flex-col items-center mb-6">
          {qrUrl && (
            <img src={qrUrl} alt="QR Code" className="h-48 w-48 rounded-xl border border-[#E2E8F0]" />
          )}
          <p className="mt-3 text-xs text-[#94A3B8] font-mono break-all max-w-sm text-center">{secret}</p>
        </div>

        <form onSubmit={verifySetup} className="max-w-xs">
          <label className="block text-[13px] font-medium text-[#334155] mb-1.5">
            Enter 6-digit code from app
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={6}
            placeholder="000000"
            required
            className="w-full h-[48px] px-4 rounded-xl border border-[#E2E8F0] bg-white text-[15px] text-[#0A1A2F] text-center tracking-[0.3em] placeholder:text-[#94A3B8] outline-none focus:border-[#00B8A9] focus:ring-1 focus:ring-[#00B8A9] transition-all"
          />
          {error && <p className="mt-2 text-sm text-[#EF4444]">{error}</p>}
          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="mt-4 w-full h-[44px] rounded-xl bg-[#00B8A9] text-white text-sm font-semibold hover:bg-[#00A599] transition-colors disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Enable 2FA"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-10 w-10 rounded-full bg-[#F1F5F9] flex items-center justify-center">
          <Shield className="h-5 w-5 text-[#94A3B8]" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-[#0A1A2F]">Two-Factor Authentication</h3>
          <p className="text-sm text-[#94A3B8]">Not enabled</p>
        </div>
      </div>
      <p className="text-sm text-[#475569] mb-6">
        Add an extra layer of security to your account. You will need an authenticator app like Google Authenticator.
      </p>
      <button
        onClick={startSetup}
        disabled={loading}
        className="h-[44px] rounded-xl bg-[#0A1A2F] text-white text-sm font-semibold px-6 hover:bg-[#152a47] transition-colors disabled:opacity-50"
      >
        {loading ? "Loading..." : "Set Up 2FA"}
      </button>
      {error && <p className="mt-3 text-sm text-[#EF4444]">{error}</p>}
    </div>
  );
}
