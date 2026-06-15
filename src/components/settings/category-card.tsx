import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { resolveIcon } from "./icon-resolver";

interface CategoryCardProps {
  iconName: string;
  title: string;
  description: string;
  count?: number;
  href: string;
  color: string;
}

export function CategoryCard({ iconName, title, description, count, href, color }: CategoryCardProps) {
  const Icon = resolveIcon(iconName);
  return (
    <Link href={href as any}>
      <Card className="h-full cursor-pointer border border-[#E2E8F0] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 bg-white group overflow-hidden rounded-[14px]">
        <div className="h-[3px] w-full" style={{ backgroundColor: color }} />
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div
              className="shrink-0 rounded-[10px] p-3"
              style={{ backgroundColor: `${color}14` }}
            >
              <Icon className="h-5 w-5" style={{ color }} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-[15px] font-semibold leading-snug text-[#0A1A2F]">
                {title}
              </h3>
              <p className="mt-1.5 text-sm text-[#475569] leading-relaxed line-clamp-2">
                {description}
              </p>
              {typeof count === "number" && (
                <p className="mt-3 text-xs font-medium text-[#94A3B8]">
                  {count} {count === 1 ? "setting" : "settings"}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
