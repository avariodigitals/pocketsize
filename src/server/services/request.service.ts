import { RequestRepository } from "@/server/repositories/request.repository";
import { AuditService } from "@/server/services/audit.service";
import { StateMachineService } from "@/server/services/state-machine.service";
import { ValidationError, NotFoundError } from "@/lib/errors";

interface CreateRequestInput {
  customerId: string;
  orgId: string;
  title: string;
  description: string;
  budgetTotal: number;
  budgetCurrency?: string;
  items: { name: string; quantity: number; unit: string }[];
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  deadline?: Date;
}

export class RequestService {
  private repo = new RequestRepository();
  private audit = new AuditService();
  private stateMachine = new StateMachineService();

  async create(params: CreateRequestInput, ipAddress?: string, userAgent?: string) {
    if (!params.title || params.title.length < 3) {
      throw new ValidationError("Title must be at least 3 characters");
    }
    if (!params.description || params.description.length < 10) {
      throw new ValidationError("Description must be at least 10 characters");
    }
    if (params.budgetTotal <= 0) {
      throw new ValidationError("Budget must be greater than 0");
    }
    if (!params.items || params.items.length === 0) {
      throw new ValidationError("At least one item is required");
    }

    const request = await this.repo.create({
      customer: { connect: { id: params.customerId } },
      organization: { connect: { id: params.orgId } },
      title: params.title,
      description: params.description,
      budgetTotal: params.budgetTotal,
      budgetCurrency: params.budgetCurrency ?? "USD",
      items: params.items as any,
      priority: params.priority ?? "MEDIUM",
      status: "DRAFT",
      deadline: params.deadline,
      createdBy: params.customerId,
    });

    // Transition from DRAFT to UNDER_REVIEW via state machine
    await this.stateMachine.transition({
      entityType: "ProcurementRequest",
      entityId: request.id,
      to: "UNDER_REVIEW",
      trigger: "submit",
      actorId: params.customerId,
      actorRole: "CUSTOMER",
      actorType: "USER",
      ipAddress,
      userAgent,
    });

    return request;
  }

  async publish(requestId: string, userId: string, role: string, ipAddress?: string, userAgent?: string) {
    const existing = await this.repo.findById(requestId);
    if (!existing) throw new NotFoundError("Request");

    await this.stateMachine.transition({
      entityType: "ProcurementRequest",
      entityId: requestId,
      to: "PUBLISHED",
      trigger: "publish",
      actorId: userId,
      actorRole: role,
      actorType: "USER",
      ipAddress,
      userAgent,
    });

    return this.repo.findById(requestId);
  }

  async cancel(requestId: string, userId: string, role: string, ipAddress?: string, userAgent?: string) {
    const existing = await this.repo.findById(requestId);
    if (!existing) throw new NotFoundError("Request");

    const hasQuotes = (existing as unknown as { quotes?: unknown[] }).quotes && (existing as unknown as { quotes?: unknown[] }).quotes!.length > 0;

    await this.stateMachine.transition({
      entityType: "ProcurementRequest",
      entityId: requestId,
      to: "CANCELLED",
      trigger: "cancel",
      actorId: userId,
      actorRole: role,
      actorType: "USER",
      metadata: { hasQuotes },
      ipAddress,
      userAgent,
    });

    return this.repo.findById(requestId);
  }

  async reject(requestId: string, userId: string, role: string, ipAddress?: string, userAgent?: string) {
    const existing = await this.repo.findById(requestId);
    if (!existing) throw new NotFoundError("Request");

    await this.stateMachine.transition({
      entityType: "ProcurementRequest",
      entityId: requestId,
      to: "REJECTED",
      trigger: "reject",
      actorId: userId,
      actorRole: role,
      actorType: "USER",
      ipAddress,
      userAgent,
    });

    return this.repo.findById(requestId);
  }

  async getById(id: string) {
    const request = await this.repo.findById(id);
    if (!request) throw new NotFoundError("Request");
    return request;
  }

  async listByCustomer(customerId: string) {
    return this.repo.findByCustomer(customerId);
  }

  async listPublished() {
    return this.repo.findPublished();
  }

  async listPendingReview() {
    return this.repo.findAllPendingReview();
  }
}
