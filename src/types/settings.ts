import { z } from "zod";

export const marginSettingsSchema = z.object({
  "margin.default_percent": z.number().min(0).max(100),
  "margin.min_absolute": z.number().min(0),
  "margin.min_percent": z.number().min(0).max(100),
  "margin.min_net_percent": z.number().min(0).max(100),
  "margin.override_requires_approval": z.boolean(),
});

export const aiSettingsSchema = z.object({
  "ai.model": z.string().min(1),
  "ai.provider": z.enum(["openai", "anthropic"]),
  "ai.budget_prompt_template": z.string().min(1),
  "ai.confidence_threshold": z.number().min(0).max(1),
  "ai.max_tokens": z.number().min(100).max(8000),
});

export const deliverySettingsSchema = z.object({
  "delivery.buffer_hours": z.number().min(0),
  "delivery.sla_standard": z.number().min(1),
  "delivery.sla_express": z.number().min(1),
  "delivery.max_partner_radius_km": z.number().min(1),
  "delivery.allocation_percent": z.number().min(0).max(100),
  "delivery.max_delivery_percent": z.number().min(0).max(100),
});

export const approvalSettingsSchema = z.object({
  "approval.quote_requires_manager": z.boolean(),
  "approval.margin_override_requires_admin": z.boolean(),
  "approval.dispatch_assignment_requires_manager": z.boolean(),
  "approval.auto_escalation_hours": z.number().min(1),
  "approval.threshold_single": z.number().min(0),
  "approval.threshold_dual": z.number().min(0),
  "approval.threshold_notify": z.number().min(0),
});

export const riskSettingsSchema = z.object({
  "risk.max_budget_variance_percent": z.number().min(0).max(100),
  "risk.new_supplier_hold_days": z.number().min(0),
  "risk.max_open_requests_per_customer": z.number().min(1),
  "risk.buffer_percent": z.number().min(0).max(100),
});

export const paymentSettingsSchema = z.object({
  "payment.deposit_percent": z.number().min(0).max(100),
  "payment.supplier_payout_schedule": z.enum(["on_delivery", "on_approval"]),
  "payment.refund_policy_days": z.number().min(0),
  "payment.currency_default": z.string().length(3),
  "payment.processing_fee_percent": z.number().min(0).max(100),
  "payment.refund_reserve_percent": z.number().min(0).max(100),
});

export const notificationSettingsSchema = z.object({
  "notification.email_enabled": z.boolean(),
  "notification.push_enabled": z.boolean(),
  "notification.sla_alert_hours": z.number().min(1),
  "notification.digest_frequency": z.enum(["daily", "weekly", "never"]),
});

export const auditSettingsSchema = z.object({
  "audit.retention_days": z.number().min(1),
  "audit.archive_after_days": z.number().min(1),
});

export const platformSettingsSchema = z.object({
  "platform.name": z.string().min(1),
  "platform.support_email": z.string().email(),
  "platform.maintenance_mode": z.boolean(),
});

export const opsSettingsSchema = z.object({
  "ops.overhead_per_order": z.number().min(0),
});

export const categorySettingsSchema = z.object({
  "category.electronics_multiplier": z.number().min(0.5).max(3.0),
  "category.fashion_multiplier": z.number().min(0.5).max(3.0),
  "category.groceries_multiplier": z.number().min(0.5).max(3.0),
  "category.building_materials_multiplier": z.number().min(0.5).max(3.0),
  "category.furniture_multiplier": z.number().min(0.5).max(3.0),
  "category.industrial_supplies_multiplier": z.number().min(0.5).max(3.0),
});

export const budgetSettingsSchema = z.object({
  "budget.variance_warning_percent": z.number().min(0).max(100),
  "budget.variance_critical_percent": z.number().min(0).max(100),
});

export const ALL_SETTINGS_SCHEMAS = {
  ...marginSettingsSchema.shape,
  ...aiSettingsSchema.shape,
  ...deliverySettingsSchema.shape,
  ...approvalSettingsSchema.shape,
  ...riskSettingsSchema.shape,
  ...paymentSettingsSchema.shape,
  ...notificationSettingsSchema.shape,
  ...auditSettingsSchema.shape,
  ...platformSettingsSchema.shape,
  ...opsSettingsSchema.shape,
  ...categorySettingsSchema.shape,
  ...budgetSettingsSchema.shape,
};

export type SettingValue = string | number | boolean | Record<string, unknown>;

export interface Scope {
  type: "GLOBAL" | "ORG" | "USER";
  id?: string;
}
