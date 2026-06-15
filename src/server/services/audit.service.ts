import { AuditLogRepository } from "@/server/repositories/audit-log.repository";

export class AuditService {
  private repository = new AuditLogRepository();

  async logAction(params: {
    actorId?: string;
    actorType: "USER" | "SYSTEM" | "AI";
    action: string;
    entityType: string;
    entityId: string;
    beforeState?: Record<string, unknown>;
    afterState?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    await this.repository.create({
      actorId: params.actorId,
      actorType: params.actorType,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      beforeState: params.beforeState as any,
      afterState: params.afterState as any,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
  }

  async getEntityHistory(entityType: string, entityId: string) {
    return this.repository.findByEntity(entityType, entityId);
  }

  async getUserActivity(actorId: string, skip = 0, take = 50) {
    return this.repository.findByActor(actorId, skip, take);
  }

  async getAll(skip = 0, take = 50) {
    return this.repository.findAll(skip, take);
  }
}
