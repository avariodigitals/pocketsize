import { describe, it } from "node:test";
import assert from "node:assert";
import {
  REQUEST_TRANSITIONS,
  QUOTE_TRANSITIONS,
  isValidRole,
} from "@/server/services/state-machine.service";

function ruleExists(rules: { from: string; to: string; trigger: string; allowedRoles: string[] }[], from: string, to: string, trigger: string): boolean {
  return rules.some((r) => r.from === from && r.to === to && r.trigger === trigger);
}

function roleAllowed(rules: { from: string; to: string; trigger: string; allowedRoles: string[] }[], from: string, to: string, trigger: string, role: string): boolean {
  const rule = rules.find((r) => r.from === from && r.to === to && r.trigger === trigger);
  return rule ? rule.allowedRoles.includes(role) : false;
}

describe("StateMachineService - Transition Rules", () => {
  describe("ProcurementRequest transitions", () => {
    it("allows valid transitions", () => {
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "DRAFT", "UNDER_REVIEW", "submit", "CUSTOMER"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "UNDER_REVIEW", "PUBLISHED", "publish", "OPS_MANAGER"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "UNDER_REVIEW", "CANCELLED", "cancel", "CUSTOMER"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "PUBLISHED", "QUOTES_RECEIVED", "quote_received", "SYSTEM"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "QUOTES_RECEIVED", "QUOTE_APPROVED", "quote_approved", "OPS_MANAGER"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "QUOTE_APPROVED", "PAYMENT_HELD", "deposit_paid", "SYSTEM"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "PAYMENT_HELD", "IN_FULFILLMENT", "procurement_started", "OPS_MANAGER"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "IN_FULFILLMENT", "ORDER_CONFIRMED", "confirmation_uploaded", "OPS_MANAGER"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "ORDER_CONFIRMED", "PENDING_BALANCE", "customer_approved", "CUSTOMER"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "PENDING_BALANCE", "BALANCE_PAID", "balance_paid", "SYSTEM"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "BALANCE_PAID", "DISPATCHED", "dispatch_assigned", "OPS_MANAGER"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "DISPATCHED", "DELIVERED", "delivered", "SYSTEM"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "DELIVERED", "COMPLETED", "auto_confirm", "SYSTEM"), true);
    });

    it("blocks invalid transitions", () => {
      assert.strictEqual(ruleExists(REQUEST_TRANSITIONS, "DRAFT", "PUBLISHED", "publish"), false);
      assert.strictEqual(ruleExists(REQUEST_TRANSITIONS, "PUBLISHED", "DRAFT", "draft"), false);
      assert.strictEqual(ruleExists(REQUEST_TRANSITIONS, "COMPLETED", "CANCELLED", "cancel"), false);
      assert.strictEqual(ruleExists(REQUEST_TRANSITIONS, "CANCELLED", "PUBLISHED", "publish"), false);
    });

    it("supports cancellation and rejection", () => {
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "UNDER_REVIEW", "CANCELLED", "cancel", "CUSTOMER"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "UNDER_REVIEW", "REJECTED", "reject", "OPS_MANAGER"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "PUBLISHED", "CANCELLED", "cancel", "CUSTOMER"), true);
    });

    it("supports reopening rejected and cancelled requests", () => {
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "REJECTED", "UNDER_REVIEW", "reopen", "OPS_MANAGER"), true);
      assert.strictEqual(roleAllowed(REQUEST_TRANSITIONS, "CANCELLED", "UNDER_REVIEW", "reopen", "OPS_ADMIN"), true);
    });
  });

  describe("Quote transitions", () => {
    it("allows valid transitions", () => {
      assert.strictEqual(roleAllowed(QUOTE_TRANSITIONS, "DRAFT", "SUBMITTED", "submit", "SUPPLIER"), true);
      assert.strictEqual(roleAllowed(QUOTE_TRANSITIONS, "SUBMITTED", "UNDER_REVIEW", "system_review", "SYSTEM"), true);
      assert.strictEqual(roleAllowed(QUOTE_TRANSITIONS, "UNDER_REVIEW", "APPROVED", "approve", "OPS_MANAGER"), true);
      assert.strictEqual(roleAllowed(QUOTE_TRANSITIONS, "UNDER_REVIEW", "REJECTED", "reject", "OPS_ADMIN"), true);
      assert.strictEqual(roleAllowed(QUOTE_TRANSITIONS, "SUBMITTED", "WITHDRAWN", "withdraw", "SUPPLIER"), true);
      assert.strictEqual(roleAllowed(QUOTE_TRANSITIONS, "UNDER_REVIEW", "WITHDRAWN", "withdraw", "SUPPLIER"), true);
    });

    it("blocks invalid transitions", () => {
      assert.strictEqual(ruleExists(QUOTE_TRANSITIONS, "DRAFT", "APPROVED", "approve"), false);
      assert.strictEqual(ruleExists(QUOTE_TRANSITIONS, "APPROVED", "DRAFT", "draft"), false);
      assert.strictEqual(ruleExists(QUOTE_TRANSITIONS, "WITHDRAWN", "APPROVED", "approve"), false);
      assert.strictEqual(ruleExists(QUOTE_TRANSITIONS, "REJECTED", "APPROVED", "approve"), false);
    });
  });
});

describe("StateMachineService - Guards", () => {
  describe("ProcurementRequest cancel guard", () => {
    it("has guard on PUBLISHED to CANCELLED that blocks when quotes exist", () => {
      const rule = REQUEST_TRANSITIONS.find((r) => r.from === "PUBLISHED" && r.to === "CANCELLED" && r.trigger === "cancel");
      assert.ok(rule, "Rule should exist");
      assert.ok(rule!.guard, "Guard should exist");
      // Guard blocks when hasQuotes is true
      assert.strictEqual(rule!.guard!({ entityType: "ProcurementRequest", entityId: "r1", from: "PUBLISHED", to: "CANCELLED", trigger: "cancel", metadata: { hasQuotes: true } }), false);
      // Guard allows when hasQuotes is false
      assert.strictEqual(rule!.guard!({ entityType: "ProcurementRequest", entityId: "r1", from: "PUBLISHED", to: "CANCELLED", trigger: "cancel", metadata: { hasQuotes: false } }), true);
    });

    it("has guard on QUOTES_RECEIVED to CANCELLED that blocks with approved quote", () => {
      const rule = REQUEST_TRANSITIONS.find((r) => r.from === "QUOTES_RECEIVED" && r.to === "CANCELLED" && r.trigger === "cancel");
      assert.ok(rule, "Rule should exist");
      assert.ok(rule!.guard, "Guard should exist");
      assert.strictEqual(rule!.guard!({ entityType: "ProcurementRequest", entityId: "r1", from: "QUOTES_RECEIVED", to: "CANCELLED", trigger: "cancel", metadata: { hasApprovedQuote: true } }), false);
      assert.strictEqual(rule!.guard!({ entityType: "ProcurementRequest", entityId: "r1", from: "QUOTES_RECEIVED", to: "CANCELLED", trigger: "cancel", metadata: { hasApprovedQuote: false } }), true);
    });
  });

  describe("Quote withdraw guard", () => {
    it("allows withdrawal within 1 hour", () => {
      const rule = QUOTE_TRANSITIONS.find((r) => r.from === "SUBMITTED" && r.to === "WITHDRAWN" && r.trigger === "withdraw");
      assert.ok(rule, "Rule should exist");
      assert.ok(rule!.guard, "Guard should exist");
      const recent = new Date(Date.now() - 1000 * 60 * 30).toISOString(); // 30 min ago
      assert.strictEqual(rule!.guard!({ entityType: "Quote", entityId: "q1", from: "SUBMITTED", to: "WITHDRAWN", trigger: "withdraw", metadata: { createdAt: recent } }), true);
    });

    it("blocks withdrawal after 1 hour", () => {
      const rule = QUOTE_TRANSITIONS.find((r) => r.from === "SUBMITTED" && r.to === "WITHDRAWN" && r.trigger === "withdraw");
      assert.ok(rule, "Rule should exist");
      const old = new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(); // 2 hours ago
      assert.strictEqual(rule!.guard!({ entityType: "Quote", entityId: "q1", from: "SUBMITTED", to: "WITHDRAWN", trigger: "withdraw", metadata: { createdAt: old } }), false);
    });
  });
});

describe("StateMachineService - Role validation", () => {
  it("accepts valid roles", () => {
    assert.strictEqual(isValidRole("CUSTOMER"), true);
    assert.strictEqual(isValidRole("OPS_MANAGER"), true);
    assert.strictEqual(isValidRole("OPS_ADMIN"), true);
    assert.strictEqual(isValidRole("SUPER_ADMIN"), true);
    assert.strictEqual(isValidRole("SUPPLIER"), true);
    assert.strictEqual(isValidRole("DISPATCH"), true);
    assert.strictEqual(isValidRole("SYSTEM"), true);
  });

  it("rejects invalid roles", () => {
    assert.strictEqual(isValidRole("HACKER"), false);
    assert.strictEqual(isValidRole(""), false);
    assert.strictEqual(isValidRole("guest"), false);
  });
});
