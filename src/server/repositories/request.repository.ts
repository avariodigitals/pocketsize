import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export class RequestRepository {
  async create(data: Prisma.ProcurementRequestCreateInput) {
    return prisma.procurementRequest.create({ data });
  }

  async findById(id: string) {
    return prisma.procurementRequest.findUnique({
      where: { id },
      include: { customer: true, organization: true, budgetAnalysis: true, quotes: true },
    });
  }

  async findByCustomer(customerId: string, skip = 0, take = 50) {
    return prisma.procurementRequest.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { budgetAnalysis: true, _count: { select: { quotes: true } } },
    });
  }

  async findPublished(skip = 0, take = 50) {
    return prisma.procurementRequest.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { customer: true, organization: true, budgetAnalysis: true },
    });
  }

  async findByOrg(orgId: string, skip = 0, take = 50) {
    return prisma.procurementRequest.findMany({
      where: { orgId },
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { customer: true, budgetAnalysis: true },
    });
  }

  async findAllPendingReview(skip = 0, take = 50) {
    return prisma.procurementRequest.findMany({
      where: { status: "UNDER_REVIEW" },
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { customer: true, organization: true, budgetAnalysis: true },
    });
  }

  async updateStatus(id: string, status: Prisma.ProcurementRequestUpdateInput["status"]) {
    return prisma.procurementRequest.update({
      where: { id },
      data: { status },
    });
  }

  async update(id: string, data: Prisma.ProcurementRequestUpdateInput) {
    return prisma.procurementRequest.update({ where: { id }, data });
  }
}
