import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import { CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

export default async function ApprovalsPage() {
  const session = await auth();
  const role = session?.user?.role;

  if (!role) return <div>Unauthorized</div>;

  const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
  if (!isOps) return <div>Unauthorized</div>;

  const approvals = await prisma.approval.findMany({
    where: { decision: "PENDING" },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  if (approvals.length === 0) {
    return (
      <EmptyState
        icon={CheckCircle}
        title="No pending approvals"
        description="All approvals have been processed. New ones will appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Approvals</h1>
      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="px-4 py-2 text-left">Entity</th>
              <th className="px-4 py-2 text-left">Status</th>
              <th className="px-4 py-2 text-left">Created</th>
            </tr>
          </thead>
          <tbody>
            {approvals.map((a: { id: string; entityType: string; entityId: string; decision: string; createdAt: Date }) => (
              <tr key={a.id} className="border-t">
                <td className="px-4 py-2">
                  <Link href={`/quotes/${a.entityId}` as unknown as "/dashboard"} className="hover:underline">{a.entityType}:{a.entityId.slice(0, 8)}</Link>
                </td>
                <td className="px-4 py-2"><Badge variant="outline">{a.decision}</Badge></td>
                <td className="px-4 py-2 text-muted-foreground">{formatDate(a.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
