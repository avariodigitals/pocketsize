/**
 * FinancialSanitizer ensures internal economics are never exposed
 * to unauthorized roles. Only OPS roles see the full breakdown.
 */

export interface RawQuote {
  id: string;
  status: string;
  totalPrice: number;
  currency: string;
  marginPercent?: number | null;
  pocketSizePrice?: number | null;
  supplierSubtotal?: number | null;
  deliveryAllocation?: number | null;
  riskBuffer?: number | null;
  categoryMultiplier?: number | null;
  netProfit?: number | null;
  netMarginPercent?: number | null;
  budgetVariancePercent?: number | null;
  riskScore?: number | null;
  approvalRequired?: string | null;
  items?: Array<{ name: string; quantity: number; unitPrice: number; totalPrice: number }>;
  supplierOrg?: { name?: string | null } | null;
  validUntil?: Date | string | null;
  createdAt?: Date | string | null;
}

export interface CustomerQuoteView {
  id: string;
  status: string;
  totalPrice: number;
  currency: string;
  itemCount: number;
  supplierName: string | null;
  validUntil: string | null;
}

export interface OpsQuoteView {
  id: string;
  status: string;
  totalPrice: number;
  currency: string;
  supplierSubtotal: number | null;
  deliveryAllocation: number | null;
  riskBuffer: number | null;
  platformMargin: number | null;
  marginPercent: number | null;
  categoryMultiplier: number | null;
  customerTotal: number;
  netProfit: number | null;
  netMarginPercent: number | null;
  budgetVariancePercent: number | null;
  riskScore: number | null;
  approvalRequired: string | null;
  items: Array<{ name: string; quantity: number; unitPrice: number; totalPrice: number }>;
  supplierName: string | null;
}

export class FinancialSanitizer {
  forCustomer(quote: RawQuote): CustomerQuoteView {
    return {
      id: quote.id,
      status: quote.status,
      totalPrice: quote.totalPrice,
      currency: quote.currency,
      itemCount: quote.items?.length ?? 0,
      supplierName: quote.supplierOrg?.name ?? null,
      validUntil: quote.validUntil ? new Date(quote.validUntil).toISOString() : null,
    };
  }

  forOps(quote: RawQuote): OpsQuoteView {
    return {
      id: quote.id,
      status: quote.status,
      totalPrice: quote.totalPrice,
      currency: quote.currency,
      supplierSubtotal: quote.supplierSubtotal ?? null,
      deliveryAllocation: quote.deliveryAllocation ?? null,
      riskBuffer: quote.riskBuffer ?? null,
      platformMargin: quote.pocketSizePrice ?? null,
      marginPercent: quote.marginPercent ?? null,
      categoryMultiplier: quote.categoryMultiplier ?? null,
      customerTotal: quote.totalPrice,
      netProfit: quote.netProfit ?? null,
      netMarginPercent: quote.netMarginPercent ?? null,
      budgetVariancePercent: quote.budgetVariancePercent ?? null,
      riskScore: quote.riskScore ?? null,
      approvalRequired: quote.approvalRequired ?? null,
      items: (quote.items ?? []).map((it) => ({
        name: it.name,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        totalPrice: it.totalPrice,
      })),
      supplierName: quote.supplierOrg?.name ?? null,
    };
  }
}
