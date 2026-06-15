import { type DefaultSession, type DefaultUser } from "next-auth";
import type { UserRole } from "@/config/roles";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      organizationId?: string;
      status: string;
    } & DefaultSession["user"];
  }

  interface User extends DefaultUser {
    role: UserRole;
    organizationId?: string;
    status: string;
  }

  interface AdapterUser {
    role: UserRole;
    organizationId?: string;
    status: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: UserRole;
    organizationId?: string;
    status?: string;
  }
}
