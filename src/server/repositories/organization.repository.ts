import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export class OrganizationRepository {
  async findById(id: string) {
    return prisma.organization.findUnique({ where: { id } });
  }

  async findBySlug(slug: string) {
    return prisma.organization.findUnique({ where: { slug } });
  }

  async create(data: Prisma.OrganizationCreateInput) {
    return prisma.organization.create({ data });
  }

  async update(id: string, data: Prisma.OrganizationUpdateInput) {
    return prisma.organization.update({ where: { id }, data });
  }
}
