import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { resolveIcon } from "./icon-resolver";

interface SettingsShellProps {
  children: React.ReactNode;
  title: string;
  description?: string;
  backHref?: string;
  iconName?: string;
  color?: string;
}

export function SettingsShell({ children, title, description, backHref = "/settings", iconName, color }: SettingsShellProps) {
  const Icon = iconName ? resolveIcon(iconName) : null;

  return (
    <div>
      <div className="mb-8">
        <Link
          href={backHref as any}
          className="inline-flex items-center text-sm text-[#475569] hover:text-[#0A1A2F] transition-colors mb-4"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Control Center
        </Link>

        {Icon && color ? (
          <div className="flex items-center gap-5">
            <div
              className="h-16 w-16 rounded-[14px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${color}14` }}
            >
              <Icon className="h-7 w-7" style={{ color }} />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#0A1A2F]">{title}</h1>
              {description && (
                <p className="mt-1 text-[15px] text-[#475569] max-w-xl leading-relaxed">{description}</p>
              )}
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#0A1A2F]">{title}</h1>
            {description && (
              <p className="mt-2 text-[15px] text-[#475569] max-w-2xl leading-relaxed">{description}</p>
            )}
          </>
        )}
      </div>
      {children}
    </div>
  );
}
