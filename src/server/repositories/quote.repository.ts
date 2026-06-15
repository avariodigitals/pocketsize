import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export class QuoteRepository {
  async create(data: Prisma.QuoteCreateInput) {
    return prisma.quote.create({ data });
  }

  async findById(id: string) {
    return prisma.quote.findUnique({
      where: { id },
      include: { request: true, supplierOrg: true, items: true },
    });
  }

  async findByRequest(requestId: string) {
    return prisma.quote.findMany({
      where: { requestId },
      include: { supplierOrg: true, items: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async findBySupplierOrg(supplierOrgId: string, skip = 0, take = 50) {
    return prisma.quote.findMany({
      where: { supplierOrgId },
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { request: true },
    });
  }

  async updateStatus(id: string, status: Prisma.QuoteUpdateInput["status"]) {
    return prisma.quote.update({
      where: { id },
      data: { status },
    });
  }

  async update(id: string, data: Prisma.QuoteUpdateInput) {
    return prisma.quote.update({ where: { id }, data });
  }
}
