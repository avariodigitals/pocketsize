// Client Journey — translates internal states into customer-friendly language.
// Never expose backend statuses to the customer.

export type JourneyStage =
  | "REQUEST_RECEIVED"
  | "REVIEW_IN_PROGRESS"
  | "PREPARING_QUOTE"
  | "QUOTE_READY"
  | "DEPOSIT_REQUIRED"
  | "DEPOSIT_RECEIVED"
  | "ORDER_BEING_PREPARED"
  | "ORDER_READY_FOR_REVIEW"
  | "BALANCE_PAYMENT_REQUIRED"
  | "READY_FOR_DELIVERY"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "COMPLETED"
  | "NEEDS_CLARIFICATION"
  | "PAYMENT_FAILED"
  | "ORDER_DELAYED"
  | "COMPLAINT_OPEN"
  | "REQUEST_CANCELLED";

export interface JourneyStageConfig {
  label: string;
  description: string;
  color: string;
  bg: string;
  border: string;
  textColor?: string;
  icon: string; // lucide icon name (consumed client-side)
  action?: {
    label: string;
    href?: string;
  };
}

export const JOURNEY_STAGES: Record<JourneyStage, JourneyStageConfig> = {
  REQUEST_RECEIVED: {
    label: "Request Received",
    description: "We've received your request and our team is reviewing it.",
    color: "#2563EB",
    bg: "bg-[#EFF6FF]",
    border: "border-[#BFDBFE]",
    icon: "Inbox",
  },
  REVIEW_IN_PROGRESS: {
    label: "Review in Progress",
    description: "We're evaluating your request, budget, and delivery requirements.",
    color: "#2563EB",
    bg: "bg-[#EFF6FF]",
    border: "border-[#BFDBFE]",
    icon: "Search",
  },
  PREPARING_QUOTE: {
    label: "Preparing Your Quote",
    description: "We're checking availability and preparing the best option for you.",
    color: "#F59E0B",
    bg: "bg-[#FFFBEB]",
    border: "border-[#FEF3C7]",
    icon: "Loader2",
  },
  QUOTE_READY: {
    label: "Quote Ready",
    description: "Your quote is ready for review and approval.",
    color: "#059669",
    bg: "bg-[#ECFDF5]",
    border: "border-[#D1FAE5]",
    icon: "FileCheck",
    action: { label: "Review Quote", href: "/quotes" },
  },
  DEPOSIT_REQUIRED: {
    label: "Deposit Required",
    description: "Your quote has been accepted. A deposit is required to begin procurement.",
    color: "#F59E0B",
    bg: "bg-[#FFFBEB]",
    border: "border-[#FEF3C7]",
    icon: "CreditCard",
    action: { label: "Pay Deposit", href: "/payments" },
  },
  DEPOSIT_RECEIVED: {
    label: "Deposit Received",
    description: "Deposit confirmed. We're now sourcing and preparing your order.",
    color: "#059669",
    bg: "bg-[#ECFDF5]",
    border: "border-[#D1FAE5]",
    icon: "CheckCircle2",
  },
  ORDER_BEING_PREPARED: {
    label: "Order Being Prepared",
    description: "We're purchasing and preparing your order.",
    color: "#2563EB",
    bg: "bg-[#EFF6FF]",
    border: "border-[#BFDBFE]",
    icon: "Package",
  },
  ORDER_READY_FOR_REVIEW: {
    label: "Order Ready for Review",
    description: "Your order is ready. Please review and confirm before delivery.",
    color: "#7C3AED",
    bg: "bg-[#F5F3FF]",
    border: "border-[#DDD6FE]",
    icon: "Eye",
    action: { label: "Review Order" },
  },
  BALANCE_PAYMENT_REQUIRED: {
    label: "Balance Payment Required",
    description: "Please complete the balance payment to proceed with delivery.",
    color: "#F59E0B",
    bg: "bg-[#FFFBEB]",
    border: "border-[#FEF3C7]",
    icon: "CreditCard",
    action: { label: "Pay Balance", href: "/payments" },
  },
  READY_FOR_DELIVERY: {
    label: "Ready for Delivery",
    description: "Payment complete. Your order is being assigned for delivery.",
    color: "#059669",
    bg: "bg-[#ECFDF5]",
    border: "border-[#D1FAE5]",
    icon: "Truck",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for Delivery",
    description: "Your order is on the way.",
    color: "#7C3AED",
    bg: "bg-[#F5F3FF]",
    border: "border-[#DDD6FE]",
    icon: "Truck",
    action: { label: "Track Delivery" },
  },
  DELIVERED: {
    label: "Delivered",
    description: "Your order has been delivered successfully.",
    color: "#059669",
    bg: "bg-[#ECFDF5]",
    border: "border-[#D1FAE5]",
    icon: "CheckCircle2",
    action: { label: "Confirm Receipt" },
  },
  COMPLETED: {
    label: "Completed",
    description: "Your order has been completed. Thank you for using Pocket Size!",
    color: "#059669",
    bg: "bg-[#ECFDF5]",
    border: "border-[#D1FAE5]",
    icon: "Star",
  },
  NEEDS_CLARIFICATION: {
    label: "Request Needs Clarification",
    description: "We need additional information to proceed.",
    color: "#EA580C",
    bg: "bg-[#FFF7ED]",
    border: "border-[#FED7AA]",
    icon: "HelpCircle",
    action: { label: "Provide Information" },
  },
  PAYMENT_FAILED: {
    label: "Payment Failed",
    description: "We couldn't process your payment.",
    color: "#EF4444",
    bg: "bg-[#FEF2F2]",
    border: "border-[#FEE2E2]",
    icon: "AlertCircle",
    action: { label: "Retry Payment", href: "/payments" },
  },
  ORDER_DELAYED: {
    label: "Order Delayed",
    description: "Your order is taking longer than expected.",
    color: "#F59E0B",
    bg: "bg-[#FFFBEB]",
    border: "border-[#FEF3C7]",
    icon: "Clock",
    action: { label: "View Update" },
  },
  COMPLAINT_OPEN: {
    label: "Complaint Open",
    description: "Your concern is being reviewed.",
    color: "#EA580C",
    bg: "bg-[#FFF7ED]",
    border: "border-[#FED7AA]",
    icon: "MessageSquareWarning",
    action: { label: "View Complaint", href: "/complaints" },
  },
  REQUEST_CANCELLED: {
    label: "Request Cancelled",
    description: "This request has been cancelled.",
    color: "#94A3B8",
    bg: "bg-[#F1F5F9]",
    border: "border-[#E2E8F0]",
    icon: "XCircle",
    action: { label: "Create New Request", href: "/requests/new" },
  },
};

/** Primary stages in order (for timeline display) */
export const PRIMARY_STAGES: JourneyStage[] = [
  "REQUEST_RECEIVED",
  "REVIEW_IN_PROGRESS",
  "PREPARING_QUOTE",
  "QUOTE_READY",
  "DEPOSIT_REQUIRED",
  "ORDER_BEING_PREPARED",
  "ORDER_READY_FOR_REVIEW",
  "BALANCE_PAYMENT_REQUIRED",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "COMPLETED",
];

/**
 * Determine the customer-facing journey stage from internal request status
 * and related entity states.
 */
export function getJourneyStage(
  requestStatus: string,
  opts?: {
    hasApprovedQuote?: boolean;
    paymentStatus?: string;
    dispatchStatus?: string;
    hasComplaint?: boolean;
  }
): JourneyStage {
  // Exception states first
  if (requestStatus === "CANCELLED") return "REQUEST_CANCELLED";
  if (requestStatus === "REJECTED") return "NEEDS_CLARIFICATION";
  if (opts?.hasComplaint) return "COMPLAINT_OPEN";

  // Payment failed exception
  if (opts?.paymentStatus === "FAILED") return "PAYMENT_FAILED";

  // Main journey mapping
  switch (requestStatus) {
    case "DRAFT":
    case "SUBMITTED":
      return "REQUEST_RECEIVED";
    case "UNDER_REVIEW":
      return "REVIEW_IN_PROGRESS";
    case "PUBLISHED":
    case "QUOTES_RECEIVED":
      return "PREPARING_QUOTE";
    case "QUOTE_APPROVED":
      // Quote is approved, customer needs to pay deposit
      return "DEPOSIT_REQUIRED";
    case "PAYMENT_HELD":
      // Deposit paid but procurement not yet started
      return "DEPOSIT_RECEIVED";
    case "IN_FULFILLMENT":
      return "ORDER_BEING_PREPARED";
    case "ORDER_CONFIRMED":
      return "ORDER_READY_FOR_REVIEW";
    case "PENDING_BALANCE":
      return "BALANCE_PAYMENT_REQUIRED";
    case "BALANCE_PAID":
      return "READY_FOR_DELIVERY";
    case "DISPATCHED": {
      if (opts?.dispatchStatus === "IN_TRANSIT") return "OUT_FOR_DELIVERY";
      return "READY_FOR_DELIVERY";
    }
    case "DELIVERED":
      return "DELIVERED";
    case "COMPLETED":
      return "COMPLETED";
    default:
      return "REVIEW_IN_PROGRESS";
  }
}

/**
 * Returns true if the stage requires customer action.
 */
export function needsAttention(stage: JourneyStage): boolean {
  return [
    "QUOTE_READY",
    "DEPOSIT_REQUIRED",
    "ORDER_READY_FOR_REVIEW",
    "BALANCE_PAYMENT_REQUIRED",
    "NEEDS_CLARIFICATION",
    "PAYMENT_FAILED",
    "ORDER_DELAYED",
    "COMPLAINT_OPEN",
    "DELIVERED", // confirm receipt
  ].includes(stage);
}

/**
 * Human-friendly description of what happens next.
 */
export function getNextStepDescription(currentStage: JourneyStage): string {
  const nextMap: Record<JourneyStage, string> = {
    REQUEST_RECEIVED: "Our team will review your request and get back to you shortly.",
    REVIEW_IN_PROGRESS: "We'll prepare options based on your budget and requirements.",
    PREPARING_QUOTE: "Your quote will be ready soon for your review.",
    QUOTE_READY: "Once you approve, we'll proceed with your order.",
    DEPOSIT_REQUIRED: "After deposit, we'll begin sourcing and preparing your order.",
    DEPOSIT_RECEIVED: "We're now purchasing and preparing your items.",
    ORDER_BEING_PREPARED: "Your order will be ready for review soon.",
    ORDER_READY_FOR_REVIEW: "Please review the confirmation details and approve to proceed.",
    BALANCE_PAYMENT_REQUIRED: "After balance payment, we'll dispatch your order for delivery.",
    READY_FOR_DELIVERY: "Your order is being assigned to a dispatch partner.",
    OUT_FOR_DELIVERY: "You'll receive your order shortly. Please confirm receipt.",
    DELIVERED: "Your order has been delivered. Please confirm receipt.",
    COMPLETED: "Your order has been completed. Thank you for using Pocket Size!",
    NEEDS_CLARIFICATION: "Once you provide the requested details, we'll resume processing.",
    PAYMENT_FAILED: "Once payment is resolved, we'll continue with your order.",
    ORDER_DELAYED: "We're working to resolve the delay and will update you shortly.",
    COMPLAINT_OPEN: "Our team is reviewing your concern and will reach out soon.",
    REQUEST_CANCELLED: "You can create a new request anytime.",
  };
  return nextMap[currentStage] || "We're processing your request.";
}

/**
 * Timeline step completion for a given stage.
 */
export function getCompletedStages(currentStage: JourneyStage): JourneyStage[] {
  const idx = PRIMARY_STAGES.indexOf(currentStage);
  if (idx === -1) return [];
  return PRIMARY_STAGES.slice(0, idx + 1);
}
