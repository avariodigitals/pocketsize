import { type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; href: string };
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="rounded-2xl bg-[#F8FAFC] p-5 mb-5">
        <Icon className="h-8 w-8 text-[#94A3B8]" />
      </div>
      <h3 className="text-lg font-semibold text-[#0A1A2F] mb-2">{title}</h3>
      <p className="text-sm text-[#475569] max-w-xs mb-6 leading-relaxed">
        {description}
      </p>
      {action && (
        <Button asChild className="rounded-xl bg-[#0A1A2F] hover:bg-[#0A1A2F]/90 text-white">
          <Link href={action.href as unknown as "/dashboard"}>{action.label}</Link>
        </Button>
      )}
    </div>
  );
}
