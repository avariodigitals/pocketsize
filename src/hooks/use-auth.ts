"use client";

import { useSession } from "next-auth/react";
import { hasPermission } from "@/lib/permissions";
import type { UserRole, Permission } from "@/config/roles";

interface AuthUser {
  id: string;
  email?: string | null;
  name?: string | null;
  image?: string | null;
  role: UserRole;
  organizationId?: string;
  status: string;
}

export function useAuth() {
  const { data: session, status } = useSession();
  const user = session?.user as AuthUser | undefined;
  const role = user?.role;

  return {
    user,
    role,
    isLoading: status === "loading",
    isAuthenticated: status === "authenticated",
    hasPermission: (action: Permission) =>
      role ? hasPermission(role, action) : false,
    isRole: (r: UserRole) => role === r,
  };
}
