import type { Scope } from "@/types/settings";

interface SettingDefault {
  key: string;
  value: string;
  type: "STRING" | "NUMBER" | "BOOLEAN" | "JSON";
  scope: Scope["type"];
  description: string;
}

export const SETTINGS_DEFAULTS: SettingDefault[] = [
  // Margin
  { key: "margin.default_percent", value: "12.5", type: "NUMBER", scope: "GLOBAL", description: "Default margin applied to supplier quotes" },
  { key: "margin.min_absolute", value: "50.00", type: "NUMBER", scope: "GLOBAL", description: "Minimum absolute margin in USD" },
  { key: "margin.min_percent", value: "5.0", type: "NUMBER", scope: "GLOBAL", description: "Minimum margin percentage" },
  { key: "margin.min_net_percent", value: "3.0", type: "NUMBER", scope: "GLOBAL", description: "Minimum net margin after costs" },
  { key: "margin.override_requires_approval", value: "true", type: "BOOLEAN", scope: "GLOBAL", description: "OPS_ADMIN approval required for margin override" },

  // Budget Analysis
  { key: "ai.model", value: "gpt-4o", type: "STRING", scope: "GLOBAL", description: "AI model for budget analysis" },
  { key: "ai.provider", value: "openai", type: "STRING", scope: "GLOBAL", description: "Provider: openai or anthropic" },
  { key: "ai.budget_prompt_template", value: "You are a procurement budget analyst. Evaluate the feasibility of the following request and provide a confidence score from 0 to 1, feasibility rating (FEASIBLE, MARGINAL, INFEASIBLE), and a brief rationale.", type: "STRING", scope: "GLOBAL", description: "System prompt template for budget feasibility" },
  { key: "ai.confidence_threshold", value: "0.7", type: "NUMBER", scope: "GLOBAL", description: "Minimum confidence for FEASIBLE result" },
  { key: "ai.max_tokens", value: "2000", type: "NUMBER", scope: "GLOBAL", description: "Max tokens per analysis" },

  // Delivery
  { key: "delivery.buffer_hours", value: "24", type: "NUMBER", scope: "GLOBAL", description: "Buffer added to estimated delivery time" },
  { key: "delivery.sla_standard", value: "72", type: "NUMBER", scope: "GLOBAL", description: "Standard delivery SLA in hours" },
  { key: "delivery.sla_express", value: "24", type: "NUMBER", scope: "GLOBAL", description: "Express delivery SLA in hours" },
  { key: "delivery.max_partner_radius_km", value: "50", type: "NUMBER", scope: "GLOBAL", description: "Max dispatch partner assignment radius" },
  { key: "delivery.allocation_percent", value: "10.0", type: "NUMBER", scope: "GLOBAL", description: "Default delivery allocation % of budget" },
  { key: "delivery.max_delivery_percent", value: "30.0", type: "NUMBER", scope: "GLOBAL", description: "Max delivery cost as % of total" },

  // Risk
  { key: "risk.buffer_percent", value: "2.0", type: "NUMBER", scope: "GLOBAL", description: "Risk buffer % of supplier cost" },

  // Approval
  { key: "approval.quote_requires_manager", value: "true", type: "BOOLEAN", scope: "GLOBAL", description: "Quotes require OPS_MANAGER approval" },
  { key: "approval.margin_override_requires_admin", value: "true", type: "BOOLEAN", scope: "GLOBAL", description: "Margin override requires OPS_ADMIN" },
  { key: "approval.dispatch_assignment_requires_manager", value: "true", type: "BOOLEAN", scope: "GLOBAL", description: "Dispatch assignment requires approval" },
  { key: "approval.auto_escalation_hours", value: "24", type: "NUMBER", scope: "GLOBAL", description: "Hours before approval auto-escalates" },

  // Risk
  { key: "risk.max_budget_variance_percent", value: "20", type: "NUMBER", scope: "GLOBAL", description: "Max acceptable budget variance from AI recommendation" },
  { key: "risk.new_supplier_hold_days", value: "7", type: "NUMBER", scope: "GLOBAL", description: "Hold period for new unverified suppliers" },
  { key: "risk.max_open_requests_per_customer", value: "10", type: "NUMBER", scope: "GLOBAL", description: "Max open requests per customer" },

  // Payments
  { key: "payment.deposit_percent", value: "30", type: "NUMBER", scope: "GLOBAL", description: "Customer deposit percentage on quote approval" },
  { key: "payment.deposit_min_percent", value: "70", type: "NUMBER", scope: "GLOBAL", description: "Minimum deposit percentage for medium-value orders" },
  { key: "payment.deposit_max_percent", value: "100", type: "NUMBER", scope: "GLOBAL", description: "Maximum deposit percentage for high-value orders" },
  { key: "payment.low_value_threshold", value: "50000", type: "NUMBER", scope: "GLOBAL", description: "Order value below which 100% upfront is required (in default currency)" },
  { key: "payment.medium_value_threshold", value: "500000", type: "NUMBER", scope: "GLOBAL", description: "Order value up to which deposit+balance model applies (in default currency)" },
  { key: "payment.high_value_deposit_percent", value: "95", type: "NUMBER", scope: "GLOBAL", description: "Deposit percentage for high-value orders above medium threshold" },
  { key: "payment.order_confirmation_required", value: "true", type: "BOOLEAN", scope: "GLOBAL", description: "Require customer confirmation of product photos before balance payment" },
  { key: "payment.balance_before_dispatch", value: "true", type: "BOOLEAN", scope: "GLOBAL", description: "Require balance payment before dispatch (not after delivery)" },
  { key: "payment.supplier_payout_schedule", value: "on_delivery", type: "STRING", scope: "GLOBAL", description: "When supplier is paid: on_delivery, on_approval" },
  { key: "payment.refund_policy_days", value: "14", type: "NUMBER", scope: "GLOBAL", description: "Refund eligibility window in days" },
  { key: "payment.currency_default", value: "USD", type: "STRING", scope: "GLOBAL", description: "Default currency" },
  { key: "payment.processing_fee_percent", value: "1.5", type: "NUMBER", scope: "GLOBAL", description: "Payment processing fee percent" },
  { key: "payment.refund_reserve_percent", value: "1.0", type: "NUMBER", scope: "GLOBAL", description: "Reserve for refunds percent" },
  { key: "payment.referral_reward_type", value: "fixed", type: "STRING", scope: "GLOBAL", description: "Referral reward type: fixed, percentage, points" },
  { key: "payment.referral_reward_amount", value: "50.00", type: "NUMBER", scope: "GLOBAL", description: "Fixed reward amount per referral in default currency" },
  { key: "payment.referral_reward_percent", value: "5.0", type: "NUMBER", scope: "GLOBAL", description: "Reward percent of referred order value" },
  { key: "payment.min_orders_for_withdrawal", value: "1", type: "NUMBER", scope: "GLOBAL", description: "Minimum completed orders before credit withdrawal" },
  { key: "payment.reward_expiry_days", value: "365", type: "NUMBER", scope: "GLOBAL", description: "Days before credits and rewards expire" },
  { key: "payment.withdrawal_enabled", value: "true", type: "BOOLEAN", scope: "GLOBAL", description: "Allow customers to withdraw available credits" },

  // Operations
  { key: "ops.overhead_per_order", value: "200", type: "NUMBER", scope: "GLOBAL", description: "Overhead allocation per order" },

  // Approval thresholds
  { key: "approval.threshold_single", value: "1000", type: "NUMBER", scope: "GLOBAL", description: "Max value for single approver" },
  { key: "approval.threshold_dual", value: "10000", type: "NUMBER", scope: "GLOBAL", description: "Max value for dual approver" },
  { key: "approval.threshold_notify", value: "50000", type: "NUMBER", scope: "GLOBAL", description: "Value at which SUPER_ADMIN is notified" },

  // Category multipliers
  { key: "category.electronics_multiplier", value: "1.3", type: "NUMBER", scope: "GLOBAL", description: "Electronics margin multiplier" },
  { key: "category.fashion_multiplier", value: "1.2", type: "NUMBER", scope: "GLOBAL", description: "Fashion margin multiplier" },
  { key: "category.groceries_multiplier", value: "1.0", type: "NUMBER", scope: "GLOBAL", description: "Groceries margin multiplier" },
  { key: "category.building_materials_multiplier", value: "1.0", type: "NUMBER", scope: "GLOBAL", description: "Building materials margin multiplier" },
  { key: "category.furniture_multiplier", value: "1.15", type: "NUMBER", scope: "GLOBAL", description: "Furniture margin multiplier" },
  { key: "category.industrial_supplies_multiplier", value: "1.25", type: "NUMBER", scope: "GLOBAL", description: "Industrial supplies margin multiplier" },

  // Budget variance
  { key: "budget.variance_warning_percent", value: "10.0", type: "NUMBER", scope: "GLOBAL", description: "Budget variance warning threshold" },
  { key: "budget.variance_critical_percent", value: "25.0", type: "NUMBER", scope: "GLOBAL", description: "Budget variance critical threshold" },

  // Notifications
  { key: "notification.email_enabled", value: "true", type: "BOOLEAN", scope: "GLOBAL", description: "Email notifications enabled" },
  { key: "notification.push_enabled", value: "false", type: "BOOLEAN", scope: "GLOBAL", description: "Push notifications enabled" },
  { key: "notification.sla_alert_hours", value: "12", type: "NUMBER", scope: "GLOBAL", description: "Hours before SLA breach to alert ops" },
  { key: "notification.digest_frequency", value: "daily", type: "STRING", scope: "GLOBAL", description: "Email digest frequency: daily, weekly, never" },

  // Audit
  { key: "audit.retention_days", value: "2555", type: "NUMBER", scope: "GLOBAL", description: "Audit log retention (7 years)" },
  { key: "audit.archive_after_days", value: "730", type: "NUMBER", scope: "GLOBAL", description: "Archive audit logs after 2 years" },

  // Platform
  { key: "platform.name", value: "Pocket Size", type: "STRING", scope: "GLOBAL", description: "Platform display name" },
  { key: "platform.support_email", value: "support@pocketsize.io", type: "STRING", scope: "GLOBAL", description: "Support contact" },
  { key: "platform.maintenance_mode", value: "false", type: "BOOLEAN", scope: "GLOBAL", description: "Global maintenance toggle" },
];
