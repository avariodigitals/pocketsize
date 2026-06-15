import { prisma } from "@/lib/prisma";
import { AuditService } from "@/server/services/audit.service";
import { ValidationError, PermissionError, ConflictError } from "@/lib/errors";

type EntityType = "ProcurementRequest" | "Quote";
type ActorType = "USER" | "SYSTEM";

interface TransitionRule {
  from: string;
  to: string;
  trigger: string;
  allowedRoles: string[];
  guard?: (ctx: TransitionContext) => boolean | Promise<boolean>;
  guardMessage?: string;
}

interface TransitionContext {
  entityType: EntityType;
  entityId: string;
  from: string;
  to: string;
  trigger: string;
  actorId?: string;
  actorRole?: string;
  metadata?: Record<string, unknown>;
}

interface TransitionRequest {
  entityType: EntityType;
  entityId: string;
  to: string;
  trigger: string;
  actorId?: string;
  actorRole?: string;
  actorType: ActorType;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

const OPS_ROLES = ["OPS_MANAGER", "OPS_ADMIN", "SUPER_ADMIN"];

export const REQUEST_TRANSITIONS: TransitionRule[] = [
  { from: "DRAFT", to: "UNDER_REVIEW", trigger: "submit", allowedRoles: ["CUSTOMER"] },
  { from: "UNDER_REVIEW", to: "PUBLISHED", trigger: "publish", allowedRoles: OPS_ROLES },
  { from: "UNDER_REVIEW", to: "REJECTED", trigger: "reject", allowedRoles: OPS_ROLES },
  { from: "UNDER_REVIEW", to: "CANCELLED", trigger: "cancel", allowedRoles: ["CUSTOMER", "OPS_MANAGER", "OPS_ADMIN", "SUPER_ADMIN"] },
  { from: "PUBLISHED", to: "CANCELLED", trigger: "cancel", allowedRoles: ["CUSTOMER", "OPS_MANAGER", "OPS_ADMIN", "SUPER_ADMIN"], guard: (ctx) => ctx.metadata?.hasQuotes !== true, guardMessage: "Cannot cancel request with existing quotes" },
  { from: "PUBLISHED", to: "QUOTES_RECEIVED", trigger: "quote_received", allowedRoles: ["SYSTEM"] },
  { from: "QUOTES_RECEIVED", to: "CANCELLED", trigger: "cancel", allowedRoles: ["CUSTOMER", "OPS_MANAGER", "OPS_ADMIN", "SUPER_ADMIN"], guard: (ctx) => ctx.metadata?.hasApprovedQuote !== true, guardMessage: "Cannot cancel request with approved quote" },
  { from: "QUOTES_RECEIVED", to: "QUOTE_APPROVED", trigger: "quote_approved", allowedRoles: OPS_ROLES },
  // Deposit / full payment received
  { from: "QUOTE_APPROVED", to: "PAYMENT_HELD", trigger: "deposit_paid", allowedRoles: ["SYSTEM"] },
  { from: "QUOTE_APPROVED", to: "PAYMENT_HELD", trigger: "full_payment_received", allowedRoles: ["SYSTEM"] },
  // Procurement begins
  { from: "PAYMENT_HELD", to: "IN_FULFILLMENT", trigger: "procurement_started", allowedRoles: OPS_ROLES },
  // Order confirmation stage (ops uploads evidence)
  { from: "IN_FULFILLMENT", to: "ORDER_CONFIRMED", trigger: "confirmation_uploaded", allowedRoles: OPS_ROLES },
  // Customer reviews confirmation
  { from: "ORDER_CONFIRMED", to: "PENDING_BALANCE", trigger: "customer_approved", allowedRoles: ["CUSTOMER"] },
  { from: "ORDER_CONFIRMED", to: "IN_FULFILLMENT", trigger: "clarification_needed", allowedRoles: ["CUSTOMER"] },
  // Skip confirmation if disabled in settings
  { from: "IN_FULFILLMENT", to: "PENDING_BALANCE", trigger: "confirmation_skipped", allowedRoles: OPS_ROLES },
  // Balance payment (if required)
  { from: "PENDING_BALANCE", to: "BALANCE_PAID", trigger: "balance_paid", allowedRoles: ["SYSTEM"] },
  // No balance required (e.g., 100% upfront or deposit covered it)
  { from: "IN_FULFILLMENT", to: "BALANCE_PAID", trigger: "no_balance_required", allowedRoles: OPS_ROLES },
  { from: "PENDING_BALANCE", to: "BALANCE_PAID", trigger: "balance_waived", allowedRoles: OPS_ROLES },
  // Dispatch
  { from: "BALANCE_PAID", to: "DISPATCHED", trigger: "dispatch_assigned", allowedRoles: OPS_ROLES },
  { from: "DISPATCHED", to: "DELIVERED", trigger: "delivered", allowedRoles: ["SYSTEM", "DISPATCH"] },
  { from: "DELIVERED", to: "COMPLETED", trigger: "auto_confirm", allowedRoles: ["SYSTEM"] },
  { from: "REJECTED", to: "UNDER_REVIEW", trigger: "reopen", allowedRoles: OPS_ROLES },
  { from: "CANCELLED", to: "UNDER_REVIEW", trigger: "reopen", allowedRoles: OPS_ROLES },
];

export const QUOTE_TRANSITIONS: TransitionRule[] = [
  { from: "DRAFT", to: "SUBMITTED", trigger: "submit", allowedRoles: ["SUPPLIER"] },
  { from: "SUBMITTED", to: "UNDER_REVIEW", trigger: "system_review", allowedRoles: ["SYSTEM"] },
  { from: "UNDER_REVIEW", to: "APPROVED", trigger: "approve", allowedRoles: OPS_ROLES },
  { from: "UNDER_REVIEW", to: "REJECTED", trigger: "reject", allowedRoles: OPS_ROLES },
  { from: "UNDER_REVIEW", to: "EXPIRED", trigger: "expire", allowedRoles: ["SYSTEM"] },
  { from: "SUBMITTED", to: "WITHDRAWN", trigger: "withdraw", allowedRoles: ["SUPPLIER"], guard: (ctx) => {
    const createdAt = ctx.metadata?.createdAt as string | undefined;
    if (!createdAt) return true;
    const hoursSince = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60);
    return hoursSince <= 1;
  }, guardMessage: "Quote can only be withdrawn within 1 hour of submission" },
  { from: "UNDER_REVIEW", to: "WITHDRAWN", trigger: "withdraw", allowedRoles: ["SUPPLIER"], guard: (ctx) => {
    const createdAt = ctx.metadata?.createdAt as string | undefined;
    if (!createdAt) return true;
    const hoursSince = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60);
    return hoursSince <= 1;
  }, guardMessage: "Quote can only be withdrawn within 1 hour of submission" },
];

const TRANSITION_MAP: Record<EntityType, TransitionRule[]> = {
  ProcurementRequest: REQUEST_TRANSITIONS,
  Quote: QUOTE_TRANSITIONS,
};

export function isValidRole(role: string): boolean {
  const valid = new Set([
    "CUSTOMER",
    "OPS_MANAGER",
    "OPS_ADMIN",
    "SUPER_ADMIN",
    "SUPPLIER",
    "DISPATCH",
    "SYSTEM",
    "AI",
  ]);
  return valid.has(role);
}

export class StateMachineService {
  private audit = new AuditService();

  private getRules(entityType: EntityType): TransitionRule[] {
    return TRANSITION_MAP[entityType] || [];
  }

  private findRule(entityType: EntityType, from: string, to: string, trigger: string): TransitionRule | undefined {
    return this.getRules(entityType).find(
      (r) => r.from === from && r.to === to && r.trigger === trigger
    );
  }

  async canTransition(req: TransitionRequest): Promise<{ allowed: boolean; reason?: string }> {
    const currentState = await this.getCurrentState(req.entityType, req.entityId);
    if (!currentState) return { allowed: false, reason: "Entity not found" };

    const rule = this.findRule(req.entityType, currentState, req.to, req.trigger);
    if (!rule) {
      return { allowed: false, reason: `Invalid transition: ${currentState} → ${req.to} via ${req.trigger}` };
    }

    if (req.actorType === "USER" && req.actorRole && !rule.allowedRoles.includes(req.actorRole)) {
      return { allowed: false, reason: `Role ${req.actorRole} not authorized for this transition` };
    }

    if (rule.guard) {
      const ctx: TransitionContext = {
        entityType: req.entityType,
        entityId: req.entityId,
        from: currentState,
        to: req.to,
        trigger: req.trigger,
        actorId: req.actorId,
        actorRole: req.actorRole,
        metadata: req.metadata,
      };
      const guardResult = await rule.guard(ctx);
      if (!guardResult) {
        return { allowed: false, reason: rule.guardMessage || "Guard condition not met" };
      }
    }

    return { allowed: true };
  }

  async transition(req: TransitionRequest) {
    const { allowed, reason } = await this.canTransition(req);
    if (!allowed) {
      throw new ConflictError(reason || "Transition not allowed");
    }

    const currentState = await this.getCurrentState(req.entityType, req.entityId);
    if (!currentState) throw new ValidationError("Entity not found");

    // Update entity status in DB (single source of truth)
    await this.updateEntityStatus(req.entityType, req.entityId, req.to);

    // Create StateTransition record
    await prisma.stateTransition.create({
      data: {
        entityType: req.entityType,
        entityId: req.entityId,
        fromState: currentState,
        toState: req.to,
        trigger: req.trigger,
        actorId: req.actorId,
        actorType: req.actorType,
        actorRole: req.actorRole,
        metadata: req.metadata as never,
      },
    });

    // Create TimelineEvent
    await prisma.timelineEvent.create({
      data: {
        entityType: req.entityType,
        entityId: req.entityId,
        eventType: `STATE_TRANSITION:${req.trigger}`,
        metadata: {
          fromState: currentState,
          toState: req.to,
          trigger: req.trigger,
          actorId: req.actorId,
          actorRole: req.actorRole,
        },
        createdBy: req.actorId,
      },
    });

    // Create AuditLog
    await this.audit.logAction({
      actorId: req.actorId,
      actorType: req.actorType,
      action: `${req.entityType.toUpperCase()}_${req.trigger.toUpperCase()}`,
      entityType: req.entityType,
      entityId: req.entityId,
      beforeState: { status: currentState },
      afterState: { status: req.to },
      ipAddress: req.ipAddress,
      userAgent: req.userAgent,
    });

    return {
      success: true,
      fromState: currentState,
      toState: req.to,
      trigger: req.trigger,
    };
  }

  async getValidTransitions(entityType: EntityType, entityId: string, actorRole: string): Promise<{ to: string; trigger: string }[]> {
    const currentState = await this.getCurrentState(entityType, entityId);
    if (!currentState) return [];

    const rules = this.getRules(entityType).filter(
      (r) => r.from === currentState && (r.allowedRoles.includes(actorRole) || r.allowedRoles.includes("SYSTEM"))
    );

    const results: { to: string; trigger: string }[] = [];
    for (const rule of rules) {
      if (rule.guard) {
        const ctx: TransitionContext = {
          entityType,
          entityId,
          from: currentState,
          to: rule.to,
          trigger: rule.trigger,
          actorRole,
        };
        if (await rule.guard(ctx)) {
          results.push({ to: rule.to, trigger: rule.trigger });
        }
      } else {
        results.push({ to: rule.to, trigger: rule.trigger });
      }
    }
    return results;
  }

  async getStateHistory(entityType: EntityType, entityId: string) {
    return prisma.stateTransition.findMany({
      where: { entityType, entityId },
      orderBy: { createdAt: "desc" },
    });
  }

  private async getCurrentState(entityType: EntityType, entityId: string): Promise<string | null> {
    if (entityType === "ProcurementRequest") {
      const r = await prisma.procurementRequest.findUnique({
        where: { id: entityId },
        select: { status: true },
      });
      return r?.status ?? null;
    }
    if (entityType === "Quote") {
      const q = await prisma.quote.findUnique({
        where: { id: entityId },
        select: { status: true },
      });
      return q?.status ?? null;
    }
    return null;
  }

  private async updateEntityStatus(entityType: EntityType, entityId: string, status: string) {
    if (entityType === "ProcurementRequest") {
      await prisma.procurementRequest.update({
        where: { id: entityId },
        data: { status: status as never },
      });
    } else if (entityType === "Quote") {
      await prisma.quote.update({
        where: { id: entityId },
        data: { status: status as never },
      });
    }
  }
}

// Convenience helpers for specific entity types
export async function transitionRequest(
  requestId: string,
  to: string,
  trigger: string,
  actorId: string,
  actorRole: string,
  opts?: { metadata?: Record<string, unknown>; ipAddress?: string; userAgent?: string }
) {
  const sm = new StateMachineService();
  return sm.transition({
    entityType: "ProcurementRequest",
    entityId: requestId,
    to,
    trigger,
    actorId,
    actorRole,
    actorType: "USER",
    ...opts,
  });
}

export async function transitionQuote(
  quoteId: string,
  to: string,
  trigger: string,
  actorId: string,
  actorRole: string,
  opts?: { metadata?: Record<string, unknown>; ipAddress?: string; userAgent?: string }
) {
  const sm = new StateMachineService();
  return sm.transition({
    entityType: "Quote",
    entityId: quoteId,
    to,
    trigger,
    actorId,
    actorRole,
    actorType: "USER",
    ...opts,
  });
}
