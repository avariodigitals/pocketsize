import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export class AuditLogRepository {
  async create(data: Prisma.AuditLogUncheckedCreateInput) {
    return prisma.auditLog.create({ data });
  }

  async findByEntity(entityType: string, entityId: string) {
    return prisma.auditLog.findMany({
      where: { entityType, entityId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findByActor(actorId: string, skip = 0, take = 50) {
    return prisma.auditLog.findMany({
      where: { actorId },
      orderBy: { createdAt: "desc" },
      skip,
      take,
    });
  }

  async findAll(skip = 0, take = 50) {
    return prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      skip,
      take,
    });
  }
}
