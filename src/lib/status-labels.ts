/**
 * Status label mapping for customer-facing displays.
 * Internal operational language must never be shown to customers.
 */

export const CUSTOMER_REQUEST_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Reviewing Your Request",
  PUBLISHED: "Sourcing Quotes",
  QUOTES_RECEIVED: "Quotes Ready",
  QUOTE_APPROVED: "Approved — Deposit Required",
  PAYMENT_HELD: "Deposit Received",
  IN_FULFILLMENT: "Order Being Prepared",
  ORDER_CONFIRMED: "Ready for Your Review",
  PENDING_BALANCE: "Balance Payment Required",
  BALANCE_PAID: "Payment Complete — Ready for Delivery",
  DISPATCHED: "On Its Way",
  DELIVERED: "Delivered — Confirm & Rate",
  COMPLETED: "Completed",
  REJECTED: "Unable to Fulfill",
  CANCELLED: "Cancelled",
};

export const CUSTOMER_QUOTE_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Quote Received",
  UNDER_REVIEW: "Under Review",
  APPROVED: "Approved",
  REJECTED: "Not Selected",
  EXPIRED: "Expired",
  WITHDRAWN: "Withdrawn",
};

export const OPS_REQUEST_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under Review",
  PUBLISHED: "Published",
  QUOTES_RECEIVED: "Quotes Received",
  QUOTE_APPROVED: "Quote Approved",
  PAYMENT_HELD: "Deposit Received",
  IN_FULFILLMENT: "Procurement in Progress",
  ORDER_CONFIRMED: "Order Confirmation Pending",
  PENDING_BALANCE: "Balance Payment Pending",
  BALANCE_PAID: "Balance Paid — Ready for Dispatch",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  COMPLETED: "Completed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

export function getCustomerRequestLabel(status: string): string {
  return CUSTOMER_REQUEST_LABELS[status] || status;
}

export function getCustomerQuoteLabel(status: string): string {
  return CUSTOMER_QUOTE_LABELS[status] || status;
}

export function getOpsRequestLabel(status: string): string {
  return OPS_REQUEST_LABELS[status] || status;
}
