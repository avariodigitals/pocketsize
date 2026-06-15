
export type SettingCategory =
  | "financial-rules" | "approval-rules" | "delivery-rules" | "ai-engine"
  | "supplier-management" | "dispatch-management" | "payment-settings"
  | "notifications" | "website-seo" | "integrations" | "security"
  | "audit-compliance" | "system";

export interface SettingDisplayConfig {
  key: string;
  displayName: string;
  description: string;
  category: SettingCategory;
  group: string;
  format: "percent" | "currency" | "hours" | "days" | "boolean" | "multiplier" | "string" | "number";
  editableBy: ("SUPER_ADMIN" | "OPS_ADMIN" | "OPS_MANAGER")[];
  visibleTo: ("SUPER_ADMIN" | "OPS_ADMIN" | "OPS_MANAGER")[];
  impactWarnings: string[];
  iconName?: string;
}

export interface CategoryConfig {
  id: SettingCategory;
  title: string;
  description: string;
  iconName: string;
  color: string;
}

export const CATEGORY_CONFIG: Record<SettingCategory, CategoryConfig> = {
  "financial-rules": { id: "financial-rules", title: "Financial Rules", description: "Manage margins, buffers, profitability and quote controls.", iconName: "dollar-sign", color: "#00B8A9" }, 
  "approval-rules": { id: "approval-rules", title: "Approval Rules", description: "Configure approval thresholds and escalation paths.", iconName: "shield-check", color: "#0A1A2F" }, 
  "delivery-rules": { id: "delivery-rules", title: "Delivery Rules", description: "Manage dispatch allocations, SLA targets and logistics controls.", iconName: "truck", color: "#00B8A9" }, 
  "ai-engine": { id: "ai-engine", title: "Budget Analysis", description: "Manage how budget feasibility is evaluated and recommended.", iconName: "brain", color: "#0A1A2F" }, 
  "supplier-management": { id: "supplier-management", title: "Supplier Management", description: "Configure supplier verification and sourcing rules.", iconName: "package", color: "#475569" }, 
  "dispatch-management": { id: "dispatch-management", title: "Dispatch Management", description: "Control dispatch partner operations.", iconName: "map-pin", color: "#00B8A9" }, 
  "payment-settings": { id: "payment-settings", title: "Payment Settings", description: "Manage deposits, refunds and payout behavior.", iconName: "credit-card", color: "#0A1A2F" }, 
  notifications: { id: "notifications", title: "Notifications", description: "Manage email and communication settings.", iconName: "bell", color: "#00B8A9" }, 
  "website-seo": { id: "website-seo", title: "Website & SEO", description: "Configure public website and search settings.", iconName: "globe", color: "#475569" }, 
  integrations: { id: "integrations", title: "Integrations", description: "Connect third-party services and APIs.", iconName: "plug", color: "#00B8A9" }, 
  security: { id: "security", title: "Security", description: "Access control, auditing and retention policies.", iconName: "lock", color: "#0A1A2F" }, 
  "audit-compliance": { id: "audit-compliance", title: "Audit & Compliance", description: "Audit log retention and compliance controls.", iconName: "clipboard-list", color: "#475569" }, 
  system: { id: "system", title: "System", description: "Platform name, maintenance mode and core controls.", iconName: "settings", color: "#0A1A2F" }, 
};

export const SETTING_DISPLAY_CONFIG: Record<string, SettingDisplayConfig> = {};

export function registerSetting(config: SettingDisplayConfig) {
  SETTING_DISPLAY_CONFIG[config.key] = config;
}

export function getCategorySettings(category: SettingCategory): SettingDisplayConfig[] {
  return Object.values(SETTING_DISPLAY_CONFIG).filter((s) => s.category === category);
}

export function getSettingDisplayConfig(key: string): SettingDisplayConfig | undefined {
  return SETTING_DISPLAY_CONFIG[key];
}

export function getAllSettings(): SettingDisplayConfig[] {
  return Object.values(SETTING_DISPLAY_CONFIG);
}

export function canEditSetting(key: string, role: string): boolean {
  const config = SETTING_DISPLAY_CONFIG[key];
  if (!config) return false;
  return config.editableBy.includes(role as any);
}

export function canViewSetting(key: string, role: string): boolean {
  const config = SETTING_DISPLAY_CONFIG[key];
  if (!config) return true; // Default visible if no config
  return config.visibleTo.includes(role as any);
}

export function formatSettingValue(value: string | number | boolean, format: SettingDisplayConfig["format"]): string {
  if (typeof value === "boolean") return value ? "Enabled" : "Disabled";
  switch (format) {
    case "percent": return `${value}%`;
    case "currency": return `$${Number(value).toLocaleString()}`;
    case "hours": return `${value} hours`;
    case "days": return `${value} days`;
    case "multiplier": return `${value}x`;
    case "number": return String(value);
    default: return String(value);
  }
}

export function getCategoryCount(category: SettingCategory): number {
  return getCategorySettings(category).length;
}

export function searchSettings(query: string): SettingDisplayConfig[] {
  const q = query.toLowerCase();
  return getAllSettings().filter(
    (s) =>
      s.displayName.toLowerCase().includes(q) ||
      s.key.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      CATEGORY_CONFIG[s.category].title.toLowerCase().includes(q)
  );
}

// ── Register all settings ──

// Financial Rules
registerSetting({ key: "margin.default_percent", displayName: "Default Margin", description: "Default platform margin applied during quote calculations.", category: "financial-rules", group: "Margins", format: "percent", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes", "Existing quotes remain unchanged"], iconName: "percent" });
registerSetting({ key: "margin.min_absolute", displayName: "Minimum Absolute Margin", description: "Lowest absolute margin amount allowed before a quote is blocked.", category: "financial-rules", group: "Margins", format: "currency", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes", "Low values increase quote acceptance risk"], iconName: "dollar-sign" });
registerSetting({ key: "margin.min_percent", displayName: "Minimum Margin", description: "Lowest allowed margin percentage before quote approval is blocked.", category: "financial-rules", group: "Margins", format: "percent", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes"], iconName: "percent" });
registerSetting({ key: "margin.min_net_percent", displayName: "Minimum Net Margin", description: "Minimum net margin after all operational costs are deducted.", category: "financial-rules", group: "Margins", format: "percent", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes", "Below 3% may require frequent overrides"], iconName: "percent" });
registerSetting({ key: "margin.override_requires_approval", displayName: "Override Requires Approval", description: "Require OPS_ADMIN approval for any margin override.", category: "financial-rules", group: "Margins", format: "boolean", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Disabling removes override safeguards"], iconName: "shield-check" });
registerSetting({ key: "risk.buffer_percent", displayName: "Risk Buffer", description: "Safety margin added to protect against pricing fluctuations.", category: "financial-rules", group: "Risk & Buffers", format: "percent", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes"], iconName: "alert-triangle" });
registerSetting({ key: "ops.overhead_per_order", displayName: "Overhead Per Order", description: "Fixed overhead cost allocated to each order.", category: "financial-rules", group: "Operations", format: "currency", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects net profit calculation on all future quotes"], iconName: "dollar-sign" });
registerSetting({ key: "category.electronics_multiplier", displayName: "Electronics", description: "Margin multiplier for electronics category.", category: "financial-rules", group: "Category Multipliers", format: "multiplier", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes in Electronics category"], iconName: "hash" });
registerSetting({ key: "category.fashion_multiplier", displayName: "Fashion", description: "Margin multiplier for fashion category.", category: "financial-rules", group: "Category Multipliers", format: "multiplier", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes in Fashion category"], iconName: "hash" });
registerSetting({ key: "category.groceries_multiplier", displayName: "Groceries", description: "Margin multiplier for groceries category.", category: "financial-rules", group: "Category Multipliers", format: "multiplier", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes in Groceries category"], iconName: "hash" });
registerSetting({ key: "category.building_materials_multiplier", displayName: "Building Materials", description: "Margin multiplier for building materials category.", category: "financial-rules", group: "Category Multipliers", format: "multiplier", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes in Building Materials category"], iconName: "hash" });
registerSetting({ key: "category.furniture_multiplier", displayName: "Furniture", description: "Margin multiplier for furniture category.", category: "financial-rules", group: "Category Multipliers", format: "multiplier", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes in Furniture category"], iconName: "hash" });
registerSetting({ key: "category.industrial_supplies_multiplier", displayName: "Industrial Supplies", description: "Margin multiplier for industrial supplies category.", category: "financial-rules", group: "Category Multipliers", format: "multiplier", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes in Industrial Supplies category"], iconName: "hash" });
registerSetting({ key: "budget.variance_warning_percent", displayName: "Budget Variance Warning", description: "Threshold at which a budget variance warning is triggered.", category: "financial-rules", group: "Budget", format: "percent", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects risk scoring on future quotes"], iconName: "alert-triangle" });
registerSetting({ key: "budget.variance_critical_percent", displayName: "Budget Variance Critical", description: "Threshold at which a budget variance is flagged as critical.", category: "financial-rules", group: "Budget", format: "percent", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects risk scoring and approval requirements"], iconName: "alert-triangle" });

// Approval Rules
registerSetting({ key: "approval.quote_requires_manager", displayName: "Quote Requires Manager Approval", description: "All quotes must be approved by an Operations Manager.", category: "approval-rules", group: "Approval Requirements", format: "boolean", editableBy: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Changes approval routing immediately"], iconName: "toggle-left" });
registerSetting({ key: "approval.margin_override_requires_admin", displayName: "Margin Override Requires Admin", description: "Margin overrides must be approved by an Operations Admin.", category: "approval-rules", group: "Approval Requirements", format: "boolean", editableBy: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Changes override authority immediately"], iconName: "toggle-left" });
registerSetting({ key: "approval.dispatch_assignment_requires_manager", displayName: "Dispatch Assignment Requires Manager", description: "Dispatch partner assignments require manager approval.", category: "approval-rules", group: "Approval Requirements", format: "boolean", editableBy: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Changes dispatch workflow immediately"], iconName: "toggle-left" });
registerSetting({ key: "approval.auto_escalation_hours", displayName: "Auto Escalation Hours", description: "Hours before a pending approval is automatically escalated.", category: "approval-rules", group: "Escalation", format: "hours", editableBy: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all pending approvals"], iconName: "clock" });
registerSetting({ key: "approval.threshold_single", displayName: "Single Approval Threshold", description: "Maximum quote value that can be approved by a single manager.", category: "approval-rules", group: "Thresholds", format: "currency", editableBy: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Changes approval requirements on future quotes"], iconName: "dollar-sign" });
registerSetting({ key: "approval.threshold_dual", displayName: "Dual Approval Threshold", description: "Maximum quote value that requires dual approval.", category: "approval-rules", group: "Thresholds", format: "currency", editableBy: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Changes approval requirements on future quotes"], iconName: "dollar-sign" });
registerSetting({ key: "approval.threshold_notify", displayName: "Super Admin Notify Threshold", description: "Quote value at which the Super Admin is automatically notified.", category: "approval-rules", group: "Thresholds", format: "currency", editableBy: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Changes notification behavior immediately"], iconName: "dollar-sign" });

// Delivery Rules
registerSetting({ key: "delivery.buffer_hours", displayName: "Delivery Buffer Hours", description: "Buffer time added to estimated delivery schedules.", category: "delivery-rules", group: "Scheduling", format: "hours", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects estimated delivery times"], iconName: "clock" });
registerSetting({ key: "delivery.sla_standard", displayName: "Standard Delivery SLA", description: "Standard delivery service level agreement in hours.", category: "delivery-rules", group: "SLA", format: "hours", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects SLA compliance tracking"], iconName: "clock" });
registerSetting({ key: "delivery.sla_express", displayName: "Express Delivery SLA", description: "Express delivery service level agreement in hours.", category: "delivery-rules", group: "SLA", format: "hours", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects express delivery pricing and tracking"], iconName: "clock" });
registerSetting({ key: "delivery.max_partner_radius_km", displayName: "Max Partner Radius", description: "Maximum distance in kilometers for dispatch partner assignment.", category: "delivery-rules", group: "Coverage", format: "number", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects dispatch partner pool availability"], iconName: "map-pin" });
registerSetting({ key: "delivery.allocation_percent", displayName: "Delivery Allocation", description: "Percentage of budget reserved for logistics and delivery costs.", category: "delivery-rules", group: "Cost", format: "percent", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects quote economics and customer totals"], iconName: "percent" });
registerSetting({ key: "delivery.max_delivery_percent", displayName: "Max Delivery Percent", description: "Maximum delivery cost as a percentage of total quote value.", category: "delivery-rules", group: "Cost", format: "percent", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects quote blocking logic"], iconName: "percent" });

// AI Engine
registerSetting({ key: "ai.model", displayName: "Analysis Engine", description: "The engine used to analyze budget feasibility and recommend options.", category: "ai-engine", group: "Engine", format: "string", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["May change analysis quality and response style", "Different engines have different costs"], iconName: "brain" });
registerSetting({ key: "ai.provider", displayName: "Analysis Service", description: "The service that powers budget feasibility checks.", category: "ai-engine", group: "Engine", format: "string", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["May change analysis behavior", "Requires valid service credentials"], iconName: "plug" });
registerSetting({ key: "ai.budget_prompt_template", displayName: "Budget Analysis Approach", description: "The approach used when evaluating if a budget is realistic for a given request.", category: "ai-engine", group: "Configuration", format: "string", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Alters analysis output and recommendations"], iconName: "type" });
registerSetting({ key: "ai.confidence_threshold", displayName: "Feasibility Threshold", description: "Minimum confidence level before a budget is marked as feasible.", category: "ai-engine", group: "Configuration", format: "percent", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Higher values make approval stricter"], iconName: "alert-triangle" });
registerSetting({ key: "ai.max_tokens", displayName: "Response Length Limit", description: "Maximum length of each budget analysis response.", category: "ai-engine", group: "Configuration", format: "number", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects analysis detail and service cost"], iconName: "hash" });

// Payment Settings
registerSetting({ key: "payment.deposit_percent", displayName: "Deposit Percentage", description: "Customer deposit percentage required on quote approval.", category: "payment-settings", group: "Deposits", format: "percent", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Impacts customer payment requirements", "High values may reduce conversion"], iconName: "percent" });
registerSetting({ key: "payment.deposit_min_percent", displayName: "Minimum Deposit Percentage", description: "Minimum deposit for medium-value orders (between low and medium thresholds).", category: "payment-settings", group: "Deposits", format: "percent", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects medium-value orders"], iconName: "percent" });
registerSetting({ key: "payment.deposit_max_percent", displayName: "Maximum Deposit Percentage", description: "Maximum deposit percentage required for any order.", category: "payment-settings", group: "Deposits", format: "percent", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Upper bound on all deposits"], iconName: "percent" });
registerSetting({ key: "payment.low_value_threshold", displayName: "Low Value Threshold", description: "Order value below which 100% upfront payment is required.", category: "payment-settings", group: "Thresholds", format: "currency", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Changes payment model for small orders"], iconName: "dollar-sign" });
registerSetting({ key: "payment.medium_value_threshold", displayName: "Medium Value Threshold", description: "Order value ceiling for deposit+balance payment model.", category: "payment-settings", group: "Thresholds", format: "currency", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Above this, high-value deposit rules apply"], iconName: "dollar-sign" });
registerSetting({ key: "payment.high_value_deposit_percent", displayName: "High Value Deposit", description: "Deposit percentage for orders above the medium value threshold.", category: "payment-settings", group: "Deposits", format: "percent", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects high-value orders"], iconName: "percent" });
registerSetting({ key: "payment.order_confirmation_required", displayName: "Order Confirmation Required", description: "Require customer confirmation of product photos before balance payment.", category: "payment-settings", group: "Order Flow", format: "boolean", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Disabling skips the confirmation stage"], iconName: "check-circle" });
registerSetting({ key: "payment.balance_before_dispatch", displayName: "Balance Before Dispatch", description: "Require balance payment before dispatch (not after delivery).", category: "payment-settings", group: "Order Flow", format: "boolean", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Disabling changes financial risk profile"], iconName: "truck" });
registerSetting({ key: "payment.supplier_payout_schedule", displayName: "Supplier Payout Schedule", description: "When suppliers receive payment: on delivery or on approval.", category: "payment-settings", group: "Payouts", format: "string", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Changes supplier cash flow", "Requires supplier communication"], iconName: "clock" });
registerSetting({ key: "payment.refund_policy_days", displayName: "Refund Policy Days", description: "Number of days customers have to request a refund.", category: "payment-settings", group: "Refunds", format: "days", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects customer terms and refund reserve calculations"], iconName: "clock" });
registerSetting({ key: "payment.currency_default", displayName: "Default Currency", description: "Default currency for all transactions and quotes.", category: "payment-settings", group: "General", format: "string", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects all future quotes", "Does not convert existing quotes"], iconName: "dollar-sign" });
registerSetting({ key: "payment.processing_fee_percent", displayName: "Processing Fee", description: "Payment processor fee percentage.", category: "payment-settings", group: "Fees", format: "percent", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects net profit calculation"], iconName: "percent" });
registerSetting({ key: "payment.refund_reserve_percent", displayName: "Refund Reserve", description: "Percentage held in reserve for potential refunds.", category: "payment-settings", group: "Reserves", format: "percent", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects net profit calculation"], iconName: "percent" });
registerSetting({ key: "payment.referral_reward_type", displayName: "Referral Reward Type", description: "Type of reward given for successful referrals: fixed amount, percentage, or points.", category: "payment-settings", group: "Referrals", format: "string", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Changes referral program behavior"], iconName: "gift" });
registerSetting({ key: "payment.referral_reward_amount", displayName: "Referral Reward Amount", description: "Fixed reward amount per successful referral (when reward type is fixed).", category: "payment-settings", group: "Referrals", format: "currency", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Directly impacts referral program cost"], iconName: "dollar-sign" });
registerSetting({ key: "payment.referral_reward_percent", displayName: "Referral Reward Percent", description: "Percentage of order value given as referral reward (when reward type is percentage).", category: "payment-settings", group: "Referrals", format: "percent", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["High percentages increase referral program cost"], iconName: "percent" });
registerSetting({ key: "payment.min_orders_for_withdrawal", displayName: "Min Orders for Withdrawal", description: "Minimum number of completed orders a customer must have before withdrawing credits.", category: "payment-settings", group: "Withdrawals", format: "number", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Higher values reduce fraud risk but may discourage referrals"], iconName: "lock" });
registerSetting({ key: "payment.reward_expiry_days", displayName: "Reward Expiry Days", description: "Number of days before unused credits and rewards expire.", category: "payment-settings", group: "Withdrawals", format: "days", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Short expiry may frustrate customers"], iconName: "clock" });
registerSetting({ key: "payment.withdrawal_enabled", displayName: "Enable Withdrawals", description: "Allow customers to withdraw available credits to their bank or mobile money.", category: "payment-settings", group: "Withdrawals", format: "boolean", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Disabling stops all withdrawal requests"], iconName: "toggle-left" });

// Notifications
registerSetting({ key: "notification.email_enabled", displayName: "Email Notifications", description: "Enable or disable email notifications system-wide.", category: "notifications", group: "Channels", format: "boolean", editableBy: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Disabling stops all email communications"], iconName: "bell" });
registerSetting({ key: "notification.push_enabled", displayName: "Push Notifications", description: "Enable or disable push notifications system-wide.", category: "notifications", group: "Channels", format: "boolean", editableBy: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Disabling stops all push notifications"], iconName: "bell" });
registerSetting({ key: "notification.sla_alert_hours", displayName: "SLA Alert Hours", description: "Hours before an SLA breach to alert operations.", category: "notifications", group: "Alerts", format: "hours", editableBy: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects operations response timing"], iconName: "clock" });
registerSetting({ key: "notification.digest_frequency", displayName: "Digest Frequency", description: "How often digest emails are sent.", category: "notifications", group: "Digest", format: "string", editableBy: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Affects email volume to users"], iconName: "bell" });

// Audit & Compliance
registerSetting({ key: "audit.retention_days", displayName: "Audit Retention", description: "Number of days audit logs are retained before archiving.", category: "audit-compliance", group: "Retention", format: "days", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Reducing retention deletes older logs"], iconName: "clock" });
registerSetting({ key: "audit.archive_after_days", displayName: "Archive After", description: "Number of days after which audit logs are archived.", category: "audit-compliance", group: "Retention", format: "days", editableBy: ["SUPER_ADMIN", "OPS_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Archiving moves logs to cold storage"], iconName: "clock" });

// System
registerSetting({ key: "platform.name", displayName: "Platform Name", description: "Display name used across the platform.", category: "system", group: "Identity", format: "string", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Updates branding across the application"], iconName: "globe" });
registerSetting({ key: "platform.support_email", displayName: "Support Email", description: "Primary support contact email displayed to users.", category: "system", group: "Identity", format: "string", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Updates contact info across the application"], iconName: "mail" });
registerSetting({ key: "platform.maintenance_mode", displayName: "Maintenance Mode", description: "Place the platform in maintenance mode.", category: "system", group: "Controls", format: "boolean", editableBy: ["SUPER_ADMIN"], visibleTo: ["SUPER_ADMIN", "OPS_ADMIN", "OPS_MANAGER"], impactWarnings: ["Blocks all non-admin access immediately", "Use with caution"], iconName: "alert-triangle" });

