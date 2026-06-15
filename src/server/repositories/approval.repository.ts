import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export class ApprovalRepository {
  async create(data: Prisma.ApprovalUncheckedCreateInput) {
    return prisma.approval.create({ data });
  }

  async findById(id: string) {
    return prisma.approval.findUnique({ where: { id } });
  }

  async findPending(skip = 0, take = 50) {
    return prisma.approval.findMany({
      where: { decision: "PENDING" },
      orderBy: { createdAt: "desc" },
      skip,
      take,
    });
  }

  async findByEntity(entityType: string, entityId: string) {
    return prisma.approval.findMany({
      where: { entityType, entityId },
      orderBy: { createdAt: "desc" },
    });
  }

  async update(id: string, data: Prisma.ApprovalUpdateInput) {
    return prisma.approval.update({ where: { id }, data });
  }
}
