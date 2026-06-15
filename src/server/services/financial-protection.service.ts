import { UnitEconomicsService, type UnitEconomicsResult } from "@/server/services/unit-economics.service";
import { AuditService } from "@/server/services/audit.service";
import { ValidationError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export interface FinancialCheckInput {
  quoteId: string;
  items: { name: string; quantity: number; unitPrice: number }[];
  requestBudget: number;
  category?: string;
  deliveryEstimate?: number;
  actorId: string;
  actorRole: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface FinancialCheckResult {
  passed: boolean;
  economics: UnitEconomicsResult;
  blocked: boolean;
  requiresOverride: boolean;
  overrideReason?: string;
  message: string;
}

export interface OverrideInput {
  quoteId: string;
  actorId: string;
  actorRole: string;
  reason: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface PaymentRuleResult {
  depositPercent: number;
  balancePercent: number;
  depositAmount: number;
  balanceAmount: number;
  requiresConfirmation: boolean;
  requiresBalanceBeforeDispatch: boolean;
  paymentModel: "full_upfront" | "deposit_balance" | "high_value_deposit";
  message: string;
}

export class FinancialProtectionService {
  private economics = new UnitEconomicsService();
  private audit = new AuditService();

  async checkQuote(input: FinancialCheckInput): Promise<FinancialCheckResult> {
    const economics = await this.economics.calculate({
      items: input.items,
      requestBudget: input.requestBudget,
      category: input.category,
      deliveryEstimate: input.deliveryEstimate,
    });

    // Hard blocks
    if (economics.netProfit < 0) {
      await this.logFinancialDecision({
        quoteId: input.quoteId,
        eventType: "QUOTE_BLOCKED",
        actorId: input.actorId,
        actorRole: input.actorRole,
        beforeState: {},
        afterState: economics as unknown as Record<string, unknown>,
        rationale: "Negative net profit",
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      });
      return {
        passed: false,
        economics,
        blocked: true,
        requiresOverride: false,
        message: `Quote blocked: negative net profit (${economics.netProfit.toFixed(2)}). Not allowed under any circumstances.`,
      };
    }

    // Margin below floor (hard block)
    if (economics.platformMargin <= 0) {
      await this.logFinancialDecision({
        quoteId: input.quoteId,
        eventType: "QUOTE_BLOCKED",
        actorId: input.actorId,
        actorRole: input.actorRole,
        beforeState: {},
        afterState: economics as unknown as Record<string, unknown>,
        rationale: "Non-positive platform margin",
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      });
      return {
        passed: false,
        economics,
        blocked: true,
        requiresOverride: false,
        message: "Quote blocked: platform margin must be positive.",
      };
    }

    // Override required
    if (economics.approvalRequired === "override") {
      await this.logFinancialDecision({
        quoteId: input.quoteId,
        eventType: "MARGIN_OVERRIDE_REQUIRED",
        actorId: input.actorId,
        actorRole: input.actorRole,
        beforeState: {},
        afterState: economics as unknown as Record<string, unknown>,
        rationale: economics.warnings.join("; ") || "Margin or risk below thresholds",
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      });
      return {
        passed: false,
        economics,
        blocked: false,
        requiresOverride: true,
        message: `Quote requires manager override: ${economics.warnings.join("; ")}`,
      };
    }

    // Passed
    await this.logFinancialDecision({
      quoteId: input.quoteId,
      eventType: "MARGIN_CALCULATED",
      actorId: input.actorId,
      actorRole: input.actorRole,
      beforeState: {},
      afterState: economics as unknown as Record<string, unknown>,
      rationale: "Quote passed financial protection checks",
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });

    return {
      passed: true,
      economics,
      blocked: false,
      requiresOverride: false,
      message: "Quote passed financial protection checks.",
    };
  }

  async approveOverride(input: OverrideInput): Promise<void> {
    if (!input.reason || input.reason.trim().length < 10) {
      throw new ValidationError("Override reason must be at least 10 characters");
    }

    const allowedRoles = ["OPS_ADMIN", "SUPER_ADMIN"];
    if (!allowedRoles.includes(input.actorRole)) {
      throw new ValidationError(`Role ${input.actorRole} not authorized for margin override`);
    }

    const quote = await prisma.quote.findUnique({ where: { id: input.quoteId } });
    if (!quote) throw new ValidationError("Quote not found");

    // Update quote with override
    await prisma.quote.update({
      where: { id: input.quoteId },
      data: {
        overrideReason: input.reason,
        overriddenBy: input.actorId,
        overriddenAt: new Date(),
        approvalRequired: "override_approved",
      },
    });

    await this.logFinancialDecision({
      quoteId: input.quoteId,
      eventType: "OVERRIDE_APPROVED",
      actorId: input.actorId,
      actorRole: input.actorRole,
      beforeState: { approvalRequired: quote.approvalRequired },
      afterState: { approvalRequired: "override_approved", overrideReason: input.reason },
      rationale: input.reason,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
  }

  async canApprove(quoteId: string, actorRole: string, actorId: string): Promise<{ allowed: boolean; reason?: string; requiresDual?: boolean }> {
    const quote = await prisma.quote.findUnique({ where: { id: quoteId } });
    if (!quote) return { allowed: false, reason: "Quote not found" };

    const total = Number(quote.totalPrice);
    const thresholdSingle = await this.safeGetSetting<number>("approval.threshold_single", 1000);
    const thresholdDual = await this.safeGetSetting<number>("approval.threshold_dual", 10000);

    // Check if override is required and not yet approved
    if (quote.approvalRequired === "override") {
      return { allowed: false, reason: "Quote requires margin override before approval" };
    }

    // Single approval
    if (total <= thresholdSingle) {
      const allowed = ["OPS_MANAGER", "OPS_ADMIN", "SUPER_ADMIN"].includes(actorRole);
      return {
        allowed,
        reason: allowed ? undefined : "Single approval requires OPS_MANAGER or higher",
        requiresDual: false,
      };
    }

    // Dual approval required
    if (total <= thresholdDual) {
      const allowed = ["OPS_MANAGER", "OPS_ADMIN", "SUPER_ADMIN"].includes(actorRole);
      return {
        allowed,
        reason: allowed ? undefined : "Dual approval requires OPS_MANAGER or higher",
        requiresDual: true,
      };
    }

    // Triple approval (notify threshold)
    const allowed = ["OPS_ADMIN", "SUPER_ADMIN"].includes(actorRole);
    return {
      allowed,
      reason: allowed ? undefined : "High-value quote requires OPS_ADMIN or SUPER_ADMIN",
      requiresDual: true,
    };
  }

  private async safeGetSetting<T>(key: string, fallback: T): Promise<T> {
    try {
      const { SettingsService } = await import("@/server/services/settings.service");
      const svc = new SettingsService();
      return await svc.get<T>(key);
    } catch {
      return fallback;
    }
  }

  /**
   * Calculate payment rules (deposit %, balance %, confirmation requirement)
   * based on order value and configurable settings.
   */
  async calculatePaymentRules(orderValue: number, currency: string = "USD"): Promise<PaymentRuleResult> {
    const lowThreshold = await this.safeGetSetting<number>("payment.low_value_threshold", 50000);
    const mediumThreshold = await this.safeGetSetting<number>("payment.medium_value_threshold", 500000);
    const highValueDeposit = await this.safeGetSetting<number>("payment.high_value_deposit_percent", 95);
    const depositMin = await this.safeGetSetting<number>("payment.deposit_min_percent", 70);
    const depositDefault = await this.safeGetSetting<number>("payment.deposit_percent", 30);
    const confirmationRequired = await this.safeGetSetting<boolean>("payment.order_confirmation_required", true);
    const balanceBeforeDispatch = await this.safeGetSetting<boolean>("payment.balance_before_dispatch", true);

    if (orderValue <= lowThreshold) {
      // Low value: 100% upfront
      return {
        depositPercent: 100,
        balancePercent: 0,
        depositAmount: orderValue,
        balanceAmount: 0,
        requiresConfirmation: confirmationRequired,
        requiresBalanceBeforeDispatch: balanceBeforeDispatch,
        paymentModel: "full_upfront",
        message: `Orders below ${currency}${lowThreshold.toLocaleString()} require 100% upfront payment.`,
      };
    }

    if (orderValue <= mediumThreshold) {
      // Medium value: deposit + balance
      return {
        depositPercent: depositMin,
        balancePercent: 100 - depositMin,
        depositAmount: Math.round(orderValue * (depositMin / 100)),
        balanceAmount: Math.round(orderValue * ((100 - depositMin) / 100)),
        requiresConfirmation: confirmationRequired,
        requiresBalanceBeforeDispatch: balanceBeforeDispatch,
        paymentModel: "deposit_balance",
        message: `Deposit of ${depositMin}% required. Balance of ${100 - depositMin}% due before dispatch.`,
      };
    }

    // High value: high deposit percentage
    return {
      depositPercent: highValueDeposit,
      balancePercent: 100 - highValueDeposit,
      depositAmount: Math.round(orderValue * (highValueDeposit / 100)),
      balanceAmount: Math.round(orderValue * ((100 - highValueDeposit) / 100)),
      requiresConfirmation: confirmationRequired,
      requiresBalanceBeforeDispatch: balanceBeforeDispatch,
      paymentModel: "high_value_deposit",
      message: `High-value order: ${highValueDeposit}% deposit required. Balance of ${100 - highValueDeposit}% due before dispatch.`,
    };
  }

  /**
   * Check if balance payment has been received before allowing dispatch.
   * Enforced by state machine guards.
   */
  async canDispatch(quoteId: string): Promise<{ allowed: boolean; reason?: string }> {
    const quote = await prisma.quote.findUnique({
      where: { id: quoteId },
      include: { request: true },
    });
    if (!quote) return { allowed: false, reason: "Quote not found" };

    const rules = await this.calculatePaymentRules(Number(quote.totalPrice), quote.currency);

    if (!rules.requiresBalanceBeforeDispatch) {
      return { allowed: true };
    }

    // Check request status
    const requestStatus = quote.request?.status;
    if (requestStatus === "BALANCE_PAID") {
      return { allowed: true };
    }

    // If no balance required (100% upfront or deposit was full amount)
    if (rules.balancePercent === 0) {
      return { allowed: true };
    }

    // Check if balance payment exists
    const balancePayment = await prisma.orderPayment.findFirst({
      where: { quoteId, type: "BALANCE", status: { in: ["SUCCESSFUL", "FULLY_PAID"] } },
    });

    if (balancePayment) {
      return { allowed: true };
    }

    return {
      allowed: false,
      reason: `Balance payment of ${rules.balancePercent}% (${quote.currency}${rules.balanceAmount.toLocaleString()}) must be received before dispatch.`,
    };
  }

  private async logFinancialDecision(params: {
    quoteId: string;
    eventType: string;
    actorId: string;
    actorRole: string;
    beforeState: Record<string, unknown>;
    afterState: Record<string, unknown>;
    rationale?: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    await prisma.financialDecision.create({
      data: {
        quoteId: params.quoteId,
        transactionId: crypto.randomUUID(),
        entityType: "Quote",
        entityId: params.quoteId,
        eventType: params.eventType,
        beforeState: params.beforeState as any,
        afterState: params.afterState as any,
        actorId: params.actorId,
        actorRole: params.actorRole,
        rationale: params.rationale,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
    });

    // Also log to audit service
    await this.audit.logAction({
      actorId: params.actorId,
      actorType: "USER",
      action: params.eventType,
      entityType: "Quote",
      entityId: params.quoteId,
      afterState: params.afterState,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
  }
}
