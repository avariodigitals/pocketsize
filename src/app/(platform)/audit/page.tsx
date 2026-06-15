import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import { Shield } from "lucide-react";

export default async function AuditPage() {
  const session = await auth();
  const role = session?.user?.role;

  if (!role) return <div>Unauthorized</div>;

  const isAdmin = role === "OPS_ADMIN" || role === "SUPER_ADMIN";
  if (!isAdmin) return <div>Unauthorized</div>;

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Audit Logs</h1>
      {logs.length === 0 ? (
        <EmptyState
          icon={Shield}
          title="No audit logs yet"
          description="Audit logs will appear here once system activity is recorded."
        />
      ) : (
        <div className="rounded-md border">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-2 text-left">Action</th>
                <th className="px-4 py-2 text-left">Entity</th>
                <th className="px-4 py-2 text-left">Actor</th>
                <th className="px-4 py-2 text-left">Time</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log: { id: string; action: string; entityType: string; entityId: string; actorType: string; createdAt: Date }) => (
                <tr key={log.id} className="border-t">
                  <td className="px-4 py-2">{log.action}</td>
                  <td className="px-4 py-2">{log.entityType}:{log.entityId.slice(0, 8)}</td>
                  <td className="px-4 py-2">{log.actorType}</td>
                  <td className="px-4 py-2">{log.createdAt.toISOString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
