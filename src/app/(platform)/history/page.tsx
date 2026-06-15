import { auth } from "@/lib/auth";
import { EmptyState } from "@/components/layouts/empty-state";
import { History } from "lucide-react";

export default async function HistoryPage() {
  const session = await auth();
  const role = session?.user?.role;

  if (!role) return <div>Unauthorized</div>;
  if (role !== "DISPATCH") return <div>Unauthorized</div>;

  return (
    <EmptyState
      icon={History}
      title="No history yet"
      description="Your completed delivery history will appear here."
    />
  );
}
