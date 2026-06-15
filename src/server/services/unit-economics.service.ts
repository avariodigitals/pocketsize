import { SettingsService } from "@/server/services/settings.service";
import { ValidationError } from "@/lib/errors";

export interface QuoteItemsInput {
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface UnitEconomicsInput {
  items: QuoteItemsInput[];
  requestBudget: number;
  category?: string;
  deliveryEstimate?: number;
}

export interface UnitEconomicsResult {
  supplierSubtotal: number;
  deliveryAllocation: number;
  riskBuffer: number;
  platformMargin: number;
  categoryMultiplier: number;
  customerTotal: number;
  grossProfit: number;
  netProfit: number;
  netMarginPercent: number;
  budgetVariancePercent: number;
  riskScore: number;
  approvalRequired: "single" | "dual" | "triple" | "override" | null;
  warnings: string[];
}

export class UnitEconomicsService {
  private settings = new SettingsService();

  private async getSetting<T>(key: string): Promise<T> {
    try {
      return await this.settings.get<T>(key);
    } catch {
      throw new ValidationError(`Missing required setting: ${key}. Financial calculation cannot proceed.`);
    }
  }

  async calculate(input: UnitEconomicsInput): Promise<UnitEconomicsResult> {
    const warnings: string[] = [];

    // 1. Supplier subtotal
    const supplierSubtotal = input.items.reduce(
      (sum, it) => sum + it.quantity * it.unitPrice,
      0
    );

    // 2. Load all settings (fail closed if missing)
    const [
      marginDefaultPercent,
      marginMinAbsolute,
      marginMinPercent,
      marginMinNetPercent,
      deliveryAllocationPercent,
      riskBufferPercent,
      processingFeePercent,
      refundReservePercent,
      opsOverhead,
      thresholdSingle,
      thresholdDual,
      thresholdNotify,
      varianceWarning,
      varianceCritical,
    ] = await Promise.all([
      this.getSetting<number>("margin.default_percent"),
      this.getSetting<number>("margin.min_absolute"),
      this.getSetting<number>("margin.min_percent"),
      this.getSetting<number>("margin.min_net_percent"),
      this.getSetting<number>("delivery.allocation_percent"),
      this.getSetting<number>("risk.buffer_percent"),
      this.getSetting<number>("payment.processing_fee_percent"),
      this.getSetting<number>("payment.refund_reserve_percent"),
      this.getSetting<number>("ops.overhead_per_order"),
      this.getSetting<number>("approval.threshold_single"),
      this.getSetting<number>("approval.threshold_dual"),
      this.getSetting<number>("approval.threshold_notify"),
      this.getSetting<number>("budget.variance_warning_percent"),
      this.getSetting<number>("budget.variance_critical_percent"),
    ]);

    // 3. Category multiplier
    const categoryKey = this.categoryToSettingKey(input.category);
    let categoryMultiplier = 1.0;
    if (categoryKey) {
      try {
        categoryMultiplier = await this.settings.get<number>(categoryKey);
      } catch {
        warnings.push(`Category multiplier not found for "${input.category}", using 1.0`);
        categoryMultiplier = 1.0;
      }
    }

    // 4. Delivery allocation
    const deliveryAllocation = input.deliveryEstimate && input.deliveryEstimate > 0
      ? input.deliveryEstimate
      : input.requestBudget * (deliveryAllocationPercent / 100);

    // 5. Risk buffer
    const riskBuffer = supplierSubtotal * (riskBufferPercent / 100);

    // 6. Platform margin (max of percent-based, min-absolute, min-percent)
    const marginFromPercent = supplierSubtotal * (marginDefaultPercent / 100);
    const marginFromMinPercent = supplierSubtotal * (marginMinPercent / 100);
    let platformMargin = Math.max(marginFromPercent, marginMinAbsolute, marginFromMinPercent);
    platformMargin = platformMargin * categoryMultiplier;

    // 7. Customer total
    const customerTotal = supplierSubtotal + deliveryAllocation + riskBuffer + platformMargin;

    // 8. Gross profit = platform margin by design
    const grossProfit = platformMargin;

    // 9. Net profit = gross - processing fees - refund reserve - ops overhead
    const processingFee = customerTotal * (processingFeePercent / 100);
    const refundReserve = customerTotal * (refundReservePercent / 100);
    const netProfit = grossProfit - processingFee - refundReserve - opsOverhead;

    // 10. Net margin percent
    const netMarginPercent = customerTotal > 0 ? (netProfit / customerTotal) * 100 : 0;

    // 11. Budget variance
    const budgetVariancePercent = input.requestBudget > 0
      ? ((customerTotal - input.requestBudget) / input.requestBudget) * 100
      : 0;

    if (budgetVariancePercent > varianceCritical) {
      warnings.push(`Budget variance ${budgetVariancePercent.toFixed(1)}% exceeds critical threshold (${varianceCritical}%)`);
    } else if (budgetVariancePercent > varianceWarning) {
      warnings.push(`Budget variance ${budgetVariancePercent.toFixed(1)}% exceeds warning threshold (${varianceWarning}%)`);
    }

    // 12. Risk score (simplified)
    const riskScore = this.calculateRiskScore({
      budgetVariancePercent,
      netMarginPercent,
      marginMinPercent,
      customerTotal,
    });

    // 13. Approval requirement
    const approvalRequired = this.determineApprovalLevel({
      customerTotal,
      netMarginPercent,
      marginMinNetPercent,
      thresholdSingle,
      thresholdDual,
      thresholdNotify,
      riskScore,
    });

    if (netProfit < 0) {
      warnings.push(`Negative net profit (${netProfit.toFixed(2)}). Quote may be blocked.`);
    }
    if (netMarginPercent < marginMinNetPercent) {
      warnings.push(`Net margin ${netMarginPercent.toFixed(1)}% below minimum ${marginMinNetPercent}%`);
    }

    return {
      supplierSubtotal,
      deliveryAllocation,
      riskBuffer,
      platformMargin,
      categoryMultiplier,
      customerTotal,
      grossProfit,
      netProfit,
      netMarginPercent,
      budgetVariancePercent,
      riskScore,
      approvalRequired,
      warnings,
    };
  }

  private categoryToSettingKey(category?: string): string | null {
    if (!category) return null;
    const normalized = category.toLowerCase().replace(/\s+/g, "_").replace(/&/g, "and");
    const map: Record<string, string> = {
      electronics: "category.electronics_multiplier",
      fashion: "category.fashion_multiplier",
      groceries: "category.groceries_multiplier",
      building_materials: "category.building_materials_multiplier",
      furniture: "category.furniture_multiplier",
      industrial_supplies: "category.industrial_supplies_multiplier",
    };
    return map[normalized] || null;
  }

  private calculateRiskScore(params: {
    budgetVariancePercent: number;
    netMarginPercent: number;
    marginMinPercent: number;
    customerTotal: number;
  }): number {
    let score = 1; // base risk

    // Budget risk
    if (params.budgetVariancePercent > 20) score += 3;
    else if (params.budgetVariancePercent > 10) score += 2;
    else if (params.budgetVariancePercent > 0) score += 1;

    // Margin risk
    if (params.netMarginPercent < 0) score += 3;
    else if (params.netMarginPercent < params.marginMinPercent) score += 2;

    // Value risk
    if (params.customerTotal > 250000) score += 2;
    else if (params.customerTotal > 50000) score += 1;

    return Math.min(score, 10);
  }

  private determineApprovalLevel(params: {
    customerTotal: number;
    netMarginPercent: number;
    marginMinNetPercent: number;
    thresholdSingle: number;
    thresholdDual: number;
    thresholdNotify: number;
    riskScore: number;
  }): "single" | "dual" | "triple" | "override" | null {
    // Auto-block conditions
    if (params.netMarginPercent < 0) return "override";
    if (params.riskScore >= 8) return "override";

    // Override if margin below minimum net but still positive
    if (params.netMarginPercent > 0 && params.netMarginPercent < params.marginMinNetPercent) {
      return "override";
    }

    // Value-based thresholds
    if (params.customerTotal > params.thresholdNotify) return "triple";
    if (params.customerTotal > params.thresholdDual) return "dual";
    if (params.riskScore >= 6) return "dual";

    return "single";
  }
}
