import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import { AlertCircle } from "lucide-react";

export default async function ComplaintsPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const role = session?.user?.role;

  if (!userId || !role) return <div>Unauthorized</div>;

  let count = 0;

  if (role === "CUSTOMER" || role === "SUPPLIER" || role === "DISPATCH") {
    count = await prisma.complaint.count({
      where: { reporterId: userId },
    });
  } else if (role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN") {
    count = await prisma.complaint.count();
  }

  if (count === 0) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="No complaints"
        description="Complaints will appear here if any are filed."
      />
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Complaints</h1>
      <div className="rounded-md border p-4 text-sm text-muted-foreground">
        {count} complaint(s)
      </div>
    </div>
  );
}
