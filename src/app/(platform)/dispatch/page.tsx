import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import { Truck } from "lucide-react";

export default async function DispatchPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const role = session?.user?.role;

  if (!userId || !role) return <div>Unauthorized</div>;

  let count = 0;

  if (role === "DISPATCH") {
    count = await prisma.dispatch.count({
      where: { partnerId: userId },
    });
  } else if (role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN") {
    count = await prisma.dispatch.count();
  }

  if (count === 0) {
    return (
      <EmptyState
        icon={Truck}
        title="No deliveries yet"
        description="Deliveries will appear here once dispatch partners are assigned."
      />
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dispatch</h1>
      <div className="rounded-md border p-4 text-sm text-muted-foreground">
        {count} delivery record(s)
      </div>
    </div>
  );
}
