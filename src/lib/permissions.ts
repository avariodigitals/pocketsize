import { PERMISSIONS, type UserRole, type Permission } from "@/config/roles";
import { PermissionError } from "./errors";

export function hasPermission(role: UserRole, action: Permission): boolean {
  const allowed = PERMISSIONS[action] as readonly string[];
  return allowed.includes(role);
}

export function requirePermission(role: UserRole, action: Permission): void {
  if (!hasPermission(role, action)) {
    throw new PermissionError(
      `Role ${role} does not have permission: ${action}`
    );
  }
}

export function isOwner(userId: string, resourceOwnerId: string): boolean {
  return userId === resourceOwnerId;
}
