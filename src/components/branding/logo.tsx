"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

interface LogoMarkProps {
  className?: string;
  size?: number;
}

/**
 * Pocket Size Logo Mark
 *
 * Renders the configured logo image if available,
 * otherwise falls back to the "PS" monogram.
 *
 * TODO: Logo URL should be read from system settings
 * (e.g., platform.logo_url) and support upload via
 * Control Center > Platform Identity.
 */
export function LogoMark({ className, size = 36 }: LogoMarkProps) {
  // TODO: Replace with dynamic logo URL from system settings
  // const logoUrl = settings.platform_logo_url;
  const logoUrl: string | null = null;

  if (logoUrl) {
    return (
      <Image
        src={logoUrl}
        alt="Pocket Size"
        width={size}
        height={size}
        className={cn("object-contain", className)}
        priority
      />
    );
  }

  // Default "PS" monogram fallback
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-xl bg-[#0A1A2F] text-white font-bold tracking-tight select-none",
        className
      )}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      PS
    </div>
  );
}

interface WordmarkProps {
  className?: string;
  showLogo?: boolean;
  logoSize?: number;
}

/**
 * Pocket Size Wordmark
 *
 * Logo mark + "Pocket Size" text.
 * Used in sidebar header, auth screens, and branded hero cards.
 */
export function Wordmark({ className, showLogo = true, logoSize = 36 }: WordmarkProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      {showLogo && <LogoMark size={logoSize} />}
      <span className="text-lg font-bold text-[#0A1A2F] tracking-tight">
        Pocket Size
      </span>
    </div>
  );
}
