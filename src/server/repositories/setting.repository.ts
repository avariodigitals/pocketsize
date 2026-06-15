import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export class SettingRepository {
  async findByKeyAndScope(key: string, scope: string, scopeId?: string | null) {
    return prisma.setting.findFirst({
      where: {
        key,
        scope: scope as "GLOBAL" | "ORG" | "USER",
        scopeId: scopeId ?? null,
      },
    });
  }

  async findAllByScope(scope: string, scopeId?: string | null) {
    return prisma.setting.findMany({
      where: {
        scope: scope as "GLOBAL" | "ORG" | "USER",
        scopeId: scopeId ?? null,
      },
    });
  }

  async upsert(data: {
    key: string;
    value: string;
    type: Prisma.SettingCreateInput["type"];
    scope: Prisma.SettingCreateInput["scope"];
    scopeId?: string | null;
    description?: string | null;
    isEncrypted?: boolean;
    updatedBy: string;
  }) {
    const existing = await prisma.setting.findFirst({
      where: {
        key: data.key,
        scope: data.scope,
        scopeId: data.scopeId ?? null,
      },
    });

    if (existing) {
      return prisma.setting.update({
        where: { id: existing.id },
        data: {
          value: data.value,
          type: data.type,
          description: data.description,
          isEncrypted: data.isEncrypted,
          updatedBy: data.updatedBy,
        },
      });
    }

    return prisma.setting.create({ data: data as Prisma.SettingCreateInput });
  }

  async findAll() {
    return prisma.setting.findMany({ orderBy: { key: "asc" } });
  }
}
