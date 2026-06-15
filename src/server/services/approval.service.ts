import { ApprovalRepository } from "@/server/repositories/approval.repository";
import { AuditService } from "@/server/services/audit.service";
import { StateMachineService } from "@/server/services/state-machine.service";
import { FinancialProtectionService } from "@/server/services/financial-protection.service";
import { ValidationError, NotFoundError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

interface ApproveQuoteInput {
  quoteId: string;
  approverId: string;
  approverRole: string;
  decision: "APPROVED" | "REJECTED";
  notes?: string;
}

export class ApprovalService {
  private repo = new ApprovalRepository();
  private audit = new AuditService();
  private stateMachine = new StateMachineService();
  private financialProtection = new FinancialProtectionService();

  async approveQuote(params: ApproveQuoteInput, ipAddress?: string, userAgent?: string) {
    const quote = await prisma.quote.findUnique({
      where: { id: params.quoteId },
      include: { request: true },
    });
    if (!quote) throw new NotFoundError("Quote");
    if (quote.status !== "UNDER_REVIEW") {
      throw new ValidationError("Quote is not pending review");
    }

    // Financial protection check for APPROVAL only
    if (params.decision === "APPROVED") {
      const canApprove = await this.financialProtection.canApprove(
        params.quoteId,
        params.approverRole,
        params.approverId
      );
      if (!canApprove.allowed) {
        throw new ValidationError(canApprove.reason || "Quote cannot be approved due to financial protection rules");
      }

      // If quote requires override and hasn't been overridden, block
      if (quote.approvalRequired === "override" && !quote.overrideReason) {
        throw new ValidationError("Quote requires margin override approval before it can be approved");
      }
    }

    // Use state machine for quote status transition
    const trigger = params.decision === "APPROVED" ? "approve" : "reject";
    await this.stateMachine.transition({
      entityType: "Quote",
      entityId: params.quoteId,
      to: params.decision,
      trigger,
      actorId: params.approverId,
      actorRole: params.approverRole,
      actorType: "USER",
      metadata: { rationale: params.notes },
      ipAddress,
      userAgent,
    });

    // Create approval record
    const approval = await this.repo.create({
      type: "QUOTE",
      entityType: "Quote",
      entityId: params.quoteId,
      approverId: params.approverId,
      decision: params.decision,
      rationale: params.notes,
    });

    // Update approvedAt/approvedBy if approved
    if (params.decision === "APPROVED") {
      await prisma.quote.update({
        where: { id: params.quoteId },
        data: { approvedAt: new Date(), approvedBy: params.approverId },
      });
    }

    return approval;
  }

  async approveOverride(quoteId: string, actorId: string, actorRole: string, reason: string, ipAddress?: string, userAgent?: string) {
    await this.financialProtection.approveOverride({
      quoteId,
      actorId,
      actorRole,
      reason,
      ipAddress,
      userAgent,
    });
  }

  async listPending() {
    return this.repo.findPending();
  }
}
