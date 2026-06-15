import { UserRepository } from "@/server/repositories/user.repository";
import { OrganizationRepository } from "@/server/repositories/organization.repository";
import { AuditService } from "@/server/services/audit.service";
import { ValidationError, ConflictError } from "@/lib/errors";
import { hash } from "bcryptjs";
import { slugify } from "@/lib/utils";

export class UserService {
  private userRepo = new UserRepository();
  private orgRepo = new OrganizationRepository();
  private audit = new AuditService();

  async register(params: {
    email: string;
    password: string;
    name: string;
    role: "CUSTOMER" | "SUPPLIER" | "DISPATCH";
    organizationName: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const existing = await this.userRepo.findByEmail(params.email);
    if (existing) {
      throw new ConflictError("Email already registered");
    }

    const orgTypeMap = {
      CUSTOMER: "CUSTOMER",
      SUPPLIER: "SUPPLIER",
      DISPATCH: "DISPATCH",
    } as const;

    const org = await this.orgRepo.create({
      type: orgTypeMap[params.role],
      name: params.organizationName,
      slug: slugify(params.organizationName) + "-" + Date.now().toString(36),
    });

    const passwordHash = await hash(params.password, 12);

    const user = await this.userRepo.create({
      email: params.email,
      passwordHash,
      name: params.name,
      role: params.role as "CUSTOMER" | "OPS_MANAGER" | "OPS_ADMIN" | "SUPPLIER" | "DISPATCH" | "SUPER_ADMIN",
      organization: { connect: { id: org.id } },
      status: "ACTIVE",
    });

    await this.audit.logAction({
      actorId: user.id,
      actorType: "USER",
      action: "USER_REGISTERED",
      entityType: "User",
      entityId: user.id,
      afterState: { email: user.email, role: user.role, orgId: org.id },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    await this.audit.logAction({
      actorId: user.id,
      actorType: "USER",
      action: "ORGANIZATION_CREATED",
      entityType: "Organization",
      entityId: org.id,
      afterState: { name: org.name, type: org.type, slug: org.slug },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { userId: user.id, orgId: org.id };
  }
}
