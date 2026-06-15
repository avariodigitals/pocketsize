import { auth } from "@/lib/auth";
import { EmptyState } from "@/components/layouts/empty-state";
import { Users } from "lucide-react";

export default async function UsersPage() {
  const session = await auth();
  const role = session?.user?.role;

  if (!role) return <div>Unauthorized</div>;

  const isAdmin = role === "OPS_ADMIN" || role === "SUPER_ADMIN";
  if (!isAdmin) return <div>Unauthorized</div>;

  return (
    <EmptyState
      icon={Users}
      title="User management"
      description="Invite and manage team members from your organization here."
    />
  );
}
