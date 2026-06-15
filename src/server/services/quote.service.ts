import { QuoteRepository } from "@/server/repositories/quote.repository";
import { AuditService } from "@/server/services/audit.service";
import { SettingsService } from "@/server/services/settings.service";
import { StateMachineService } from "@/server/services/state-machine.service";
import { UnitEconomicsService } from "@/server/services/unit-economics.service";
import { FinancialProtectionService } from "@/server/services/financial-protection.service";
import { ValidationError, NotFoundError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

interface CreateQuoteInput {
  requestId: string;
  supplierId: string;
  supplierOrgId: string;
  items: { name: string; quantity: number; unitPrice: number }[];
  deliveryDays: number;
  notes?: string;
}

export class QuoteService {
  private repo = new QuoteRepository();
  private audit = new AuditService();
  private settings = new SettingsService();
  private stateMachine = new StateMachineService();
  private economics = new UnitEconomicsService();
  private financialProtection = new FinancialProtectionService();

  async create(params: CreateQuoteInput, ipAddress?: string, userAgent?: string) {
    if (!params.items || params.items.length === 0) {
      throw new ValidationError("At least one line item is required");
    }
    for (const it of params.items) {
      if (it.unitPrice <= 0) throw new ValidationError(`Item ${it.name} must have a positive unit price`);
    }

    // Fetch request budget for economics calculation
    const request = await prisma.procurementRequest.findUnique({
      where: { id: params.requestId },
      select: { budgetTotal: true, items: true },
    });
    if (!request) throw new ValidationError("Request not found");

    const requestBudget = Number(request.budgetTotal);
    const subtotal = params.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);

    // Calculate unit economics
    const econ = await this.economics.calculate({
      items: params.items,
      requestBudget,
    });

    // Run financial protection check
    const check = await this.financialProtection.checkQuote({
      quoteId: "pending", // will be set after creation
      items: params.items,
      requestBudget,
      actorId: params.supplierId,
      actorRole: "SUPPLIER",
      ipAddress,
      userAgent,
    });

    if (check.blocked) {
      throw new ValidationError(check.message);
    }

    const marginPercent = await this.settings.get<number>("margin.default_percent");
    const pocketSizePrice = subtotal * (marginPercent / 100);
    const totalPrice = subtotal + pocketSizePrice;

    const quote = await this.repo.create({
      request: { connect: { id: params.requestId } },
      supplierOrg: { connect: { id: params.supplierOrgId } },
      status: "DRAFT",
      totalPrice,
      currency: "USD",
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      marginPercent,
      pocketSizePrice,
      createdBy: params.supplierId,
      supplierId: params.supplierId,
      // Phase A2: Unit economics breakdown
      supplierSubtotal: econ.supplierSubtotal,
      deliveryAllocation: econ.deliveryAllocation,
      riskBuffer: econ.riskBuffer,
      categoryMultiplier: econ.categoryMultiplier,
      netProfit: econ.netProfit,
      netMarginPercent: econ.netMarginPercent,
      budgetVariancePercent: econ.budgetVariancePercent,
      riskScore: econ.riskScore,
      approvalRequired: check.requiresOverride ? "override" : econ.approvalRequired,
    });

    // Create quote line items
    await prisma.quoteItem.createMany({
      data: params.items.map(it => ({
        quoteId: quote.id,
        name: it.name,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        totalPrice: it.quantity * it.unitPrice,
      })),
    });

    // Transition from DRAFT to SUBMITTED via state machine
    await this.stateMachine.transition({
      entityType: "Quote",
      entityId: quote.id,
      to: "SUBMITTED",
      trigger: "submit",
      actorId: params.supplierId,
      actorRole: "SUPPLIER",
      actorType: "USER",
      ipAddress,
      userAgent,
    });

    // Auto-transition from SUBMITTED to UNDER_REVIEW
    await this.stateMachine.transition({
      entityType: "Quote",
      entityId: quote.id,
      to: "UNDER_REVIEW",
      trigger: "system_review",
      actorType: "SYSTEM",
    });

    return this.repo.findById(quote.id);
  }

  async withdraw(quoteId: string, supplierId: string, role: string, ipAddress?: string, userAgent?: string) {
    const quote = await this.repo.findById(quoteId);
    if (!quote) throw new NotFoundError("Quote");

    await this.stateMachine.transition({
      entityType: "Quote",
      entityId: quoteId,
      to: "WITHDRAWN",
      trigger: "withdraw",
      actorId: supplierId,
      actorRole: role,
      actorType: "USER",
      metadata: { createdAt: quote.createdAt },
      ipAddress,
      userAgent,
    });

    return this.repo.findById(quoteId);
  }

  async getById(id: string) {
    const quote = await this.repo.findById(id);
    if (!quote) throw new NotFoundError("Quote");
    return quote;
  }

  async listByRequest(requestId: string) {
    return this.repo.findByRequest(requestId);
  }

  async listBySupplierOrg(supplierOrgId: string) {
    return this.repo.findBySupplierOrg(supplierOrgId);
  }
}
