import { prisma } from "../src/lib/prisma";
import { SETTINGS_DEFAULTS } from "../src/config/settings.defaults";
import { hash } from "bcryptjs";

const REVIEW_PASSWORD = "ReviewPass123!";

async function seedSettings() {
  console.log("Seeding default settings...");
  for (const def of SETTINGS_DEFAULTS) {
    const existing = await prisma.setting.findFirst({
      where: { key: def.key, scope: def.scope, scopeId: null },
    });
    if (existing) {
      await prisma.setting.update({
        where: { id: existing.id },
        data: { value: def.value, type: def.type, description: def.description, updatedBy: "SYSTEM" },
      });
    } else {
      await prisma.setting.create({
        data: {
          key: def.key,
          value: def.value,
          type: def.type,
          scope: def.scope,
          scopeId: null,
          description: def.description,
          updatedBy: "SYSTEM",
        },
      });
    }
  }
  console.log(`Seeded ${SETTINGS_DEFAULTS.length} default settings.`);
}

async function seedUsers() {
  console.log("Seeding review users...");
  const passwordHash = await hash(REVIEW_PASSWORD, 12);

  // Org: Pocket Size HQ (ops)
  const opsOrg = await prisma.organization.upsert({
    where: { slug: "pocketsize-hq" },
    update: {},
    create: { type: "CUSTOMER", name: "Pocket Size HQ", slug: "pocketsize-hq", status: "VERIFIED" },
  });

  // Org: Acme Corp (client)
  const clientOrg = await prisma.organization.upsert({
    where: { slug: "acme-corp" },
    update: {},
    create: { type: "CUSTOMER", name: "Acme Corp", slug: "acme-corp", status: "VERIFIED" },
  });

  // Org: BuildRight Suppliers
  const supplierOrg = await prisma.organization.upsert({
    where: { slug: "buildright-suppliers" },
    update: {},
    create: { type: "SUPPLIER", name: "BuildRight Suppliers Ltd", slug: "buildright-suppliers", status: "VERIFIED" },
  });

  // Org: SwiftLog Dispatch
  const dispatchOrg = await prisma.organization.upsert({
    where: { slug: "swiftlog-dispatch" },
    update: {},
    create: { type: "DISPATCH", name: "SwiftLog Dispatch", slug: "swiftlog-dispatch", status: "VERIFIED" },
  });

  const users = [
    { email: "super@pocketsize.io", name: "Super Admin", role: "SUPER_ADMIN", orgId: opsOrg.id },
    { email: "ops-manager@pocketsize.io", name: "Operations Manager", role: "OPS_MANAGER", orgId: opsOrg.id },
    { email: "ops-admin@pocketsize.io", name: "Operations Admin", role: "OPS_ADMIN", orgId: opsOrg.id },
    { email: "supplier@buildright.com", name: "Supplier User", role: "SUPPLIER", orgId: supplierOrg.id },
    { email: "dispatch@swiftlog.com", name: "Dispatch Partner", role: "DISPATCH", orgId: dispatchOrg.id },
    { email: "client@acme.com", name: "Client User", role: "CUSTOMER", orgId: clientOrg.id },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        name: u.name,
        passwordHash,
        role: u.role as any,
        status: "ACTIVE",
        organizationId: u.orgId,
      },
    });
  }

  console.log(`Seeded ${users.length} review users.`);
  return { opsOrg, clientOrg, supplierOrg, dispatchOrg };
}

async function seedRequests(clientUser: { id: string }, clientOrg: { id: string }) {
  console.log("Seeding sample requests...");

  // Request 1: DRAFT (not yet published)
  const reqDraft = await prisma.procurementRequest.upsert({
    where: { id: "req-draft-001" },
    update: {},
    create: {
      id: "req-draft-001",
      customerId: clientUser.id,
      orgId: clientOrg.id,
      title: "Office Furniture — 20 Workstations",
      description: "We need 20 ergonomic desks, 20 mesh office chairs, and 4 filing cabinets for our new floor.",
      budgetTotal: 15000,
      budgetCurrency: "USD",
      items: [
        { name: "Ergonomic Desk", quantity: 20, unitPrice: 450 },
        { name: "Mesh Office Chair", quantity: 20, unitPrice: 220 },
        { name: "Filing Cabinet", quantity: 4, unitPrice: 180 },
      ] as any,
      status: "DRAFT",
      priority: "MEDIUM",
      createdBy: clientUser.id,
    },
  });

  // Request 2: QUOTES_RECEIVED (published, quotes submitted)
  const reqPublished = await prisma.procurementRequest.upsert({
    where: { id: "req-published-001" },
    update: {},
    create: {
      id: "req-published-001",
      customerId: clientUser.id,
      orgId: clientOrg.id,
      title: "Building Materials — Cement & Blocks",
      description: "Construction project requires 500 bags of cement, 2,000 concrete blocks, and 100 rebar rods.",
      budgetTotal: 50000,
      budgetCurrency: "USD",
      items: [
        { name: "Portland Cement (50kg)", quantity: 500, unitPrice: 12 },
        { name: "Concrete Block (6-inch)", quantity: 2000, unitPrice: 3.5 },
        { name: "Rebar Rod (12mm, 12ft)", quantity: 100, unitPrice: 18 },
      ] as any,
      status: "QUOTES_RECEIVED",
      priority: "HIGH",
      createdBy: clientUser.id,
    },
  });

  console.log("Seeded 2 sample requests.");
  return { reqDraft, reqPublished };
}

async function seedQuotes(
  reqPublished: { id: string },
  supplierUser: { id: string },
  supplierOrg: { id: string }
) {
  console.log("Seeding sample quotes...");

  // Quote A: UNDER_REVIEW (balanced)
  const quoteA = await prisma.quote.upsert({
    where: { id: "quote-a-001" },
    update: {},
    create: {
      id: "quote-a-001",
      requestId: reqPublished.id,
      supplierId: supplierUser.id,
      supplierOrgId: supplierOrg.id,
      status: "UNDER_REVIEW",
      totalPrice: 42000,
      currency: "USD",
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      marginPercent: 12.5,
      pocketSizePrice: 5250,
      createdBy: supplierUser.id,
      supplierSubtotal: 36750,
      deliveryAllocation: 3200,
      riskBuffer: 735,
      categoryMultiplier: 1.0,
      netProfit: 3050.50,
      netMarginPercent: 7.26,
      budgetVariancePercent: -16.0,
      riskScore: 1,
      approvalRequired: "single",
    },
  });

  // Quote B: APPROVED (higher cost but approved)
  const quoteB = await prisma.quote.upsert({
    where: { id: "quote-b-001" },
    update: {},
    create: {
      id: "quote-b-001",
      requestId: reqPublished.id,
      supplierId: supplierUser.id,
      supplierOrgId: supplierOrg.id,
      status: "APPROVED",
      totalPrice: 48000,
      currency: "USD",
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      marginPercent: 12.5,
      pocketSizePrice: 6000,
      createdBy: supplierUser.id,
      approvedAt: new Date(),
      approvedBy: "ops-manager@pocketsize.io",
      supplierSubtotal: 42000,
      deliveryAllocation: 3200,
      riskBuffer: 840,
      categoryMultiplier: 1.0,
      netProfit: 1520.00,
      netMarginPercent: 3.17,
      budgetVariancePercent: -4.0,
      riskScore: 2,
      approvalRequired: "single",
    },
  });

  // Quote C: REJECTED (too expensive)
  const quoteC = await prisma.quote.upsert({
    where: { id: "quote-c-001" },
    update: {},
    create: {
      id: "quote-c-001",
      requestId: reqPublished.id,
      supplierId: supplierUser.id,
      supplierOrgId: supplierOrg.id,
      status: "REJECTED",
      totalPrice: 58000,
      currency: "USD",
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      marginPercent: 12.5,
      pocketSizePrice: 7250,
      createdBy: supplierUser.id,
      supplierSubtotal: 50750,
      deliveryAllocation: 3200,
      riskBuffer: 1015,
      categoryMultiplier: 1.0,
      netProfit: -520.00,
      netMarginPercent: -0.90,
      budgetVariancePercent: 16.0,
      riskScore: 5,
      approvalRequired: "override",
    },
  });

  // Quote line items for each quote
  const quoteItemsA = [
    { quoteId: quoteA.id, name: "Portland Cement (50kg)", quantity: 500, unitPrice: 11.50, totalPrice: 5750 },
    { quoteId: quoteA.id, name: "Concrete Block (6-inch)", quantity: 2000, unitPrice: 3.20, totalPrice: 6400 },
    { quoteId: quoteA.id, name: "Rebar Rod (12mm, 12ft)", quantity: 100, unitPrice: 16.50, totalPrice: 1650 },
  ];
  const quoteItemsB = [
    { quoteId: quoteB.id, name: "Portland Cement (50kg)", quantity: 500, unitPrice: 13.00, totalPrice: 6500 },
    { quoteId: quoteB.id, name: "Concrete Block (6-inch)", quantity: 2000, unitPrice: 3.60, totalPrice: 7200 },
    { quoteId: quoteB.id, name: "Rebar Rod (12mm, 12ft)", quantity: 100, unitPrice: 18.00, totalPrice: 1800 },
  ];
  const quoteItemsC = [
    { quoteId: quoteC.id, name: "Portland Cement (50kg)", quantity: 500, unitPrice: 15.50, totalPrice: 7750 },
    { quoteId: quoteC.id, name: "Concrete Block (6-inch)", quantity: 2000, unitPrice: 4.20, totalPrice: 8400 },
    { quoteId: quoteC.id, name: "Rebar Rod (12mm, 12ft)", quantity: 100, unitPrice: 22.00, totalPrice: 2200 },
  ];

  for (const item of [...quoteItemsA, ...quoteItemsB, ...quoteItemsC]) {
    await prisma.quoteItem.upsert({
      where: { id: `${item.quoteId}-${item.name}` },
      update: {},
      create: { id: `${item.quoteId}-${item.name}`, ...item },
    });
  }

  console.log("Seeded 3 sample quotes with line items.");
  return { quoteA, quoteB, quoteC };
}

async function seedStateTransitions(
  reqPublished: { id: string },
  quoteA: { id: string },
  quoteB: { id: string },
  quoteC: { id: string },
  clientUser: { id: string },
  opsManager: { id: string },
  opsAdmin: { id: string },
  supplierUser: { id: string }
) {
  console.log("Seeding state transitions...");

  const now = new Date();
  const transitions = [
    // Request transitions
    { entityType: "ProcurementRequest", entityId: reqPublished.id, fromState: "DRAFT", toState: "UNDER_REVIEW", trigger: "submit", actorId: clientUser.id, actorType: "USER", createdAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
    { entityType: "ProcurementRequest", entityId: reqPublished.id, fromState: "UNDER_REVIEW", toState: "PUBLISHED", trigger: "publish", actorId: opsManager.id, actorType: "USER", createdAt: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000) },
    { entityType: "ProcurementRequest", entityId: reqPublished.id, fromState: "PUBLISHED", toState: "QUOTES_RECEIVED", trigger: "quote_received", actorId: "SYSTEM", actorType: "SYSTEM", createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000) },
    // Quote A transitions
    { entityType: "Quote", entityId: quoteA.id, fromState: "DRAFT", toState: "SUBMITTED", trigger: "submit", actorId: supplierUser.id, actorType: "USER", createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000) },
    { entityType: "Quote", entityId: quoteA.id, fromState: "SUBMITTED", toState: "UNDER_REVIEW", trigger: "system_review", actorId: "SYSTEM", actorType: "SYSTEM", createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000 + 60000) },
    // Quote B transitions
    { entityType: "Quote", entityId: quoteB.id, fromState: "DRAFT", toState: "SUBMITTED", trigger: "submit", actorId: supplierUser.id, actorType: "USER", createdAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000) },
    { entityType: "Quote", entityId: quoteB.id, fromState: "SUBMITTED", toState: "UNDER_REVIEW", trigger: "system_review", actorId: "SYSTEM", actorType: "SYSTEM", createdAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000 + 60000) },
    { entityType: "Quote", entityId: quoteB.id, fromState: "UNDER_REVIEW", toState: "APPROVED", trigger: "approve", actorId: opsManager.id, actorType: "USER", createdAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000) },
    // Quote C transitions
    { entityType: "Quote", entityId: quoteC.id, fromState: "DRAFT", toState: "SUBMITTED", trigger: "submit", actorId: supplierUser.id, actorType: "USER", createdAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000) },
    { entityType: "Quote", entityId: quoteC.id, fromState: "SUBMITTED", toState: "UNDER_REVIEW", trigger: "system_review", actorId: "SYSTEM", actorType: "SYSTEM", createdAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000 + 60000) },
    { entityType: "Quote", entityId: quoteC.id, fromState: "UNDER_REVIEW", toState: "REJECTED", trigger: "reject", actorId: opsAdmin.id, actorType: "USER", createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000) },
  ];

  for (const t of transitions) {
    await prisma.stateTransition.create({
      data: t as any,
    });
  }

  console.log(`Seeded ${transitions.length} state transitions.`);
}

async function seedFinancialDecisions(
  quoteA: { id: string },
  quoteB: { id: string },
  quoteC: { id: string },
  supplierUser: { id: string },
  opsManager: { id: string },
  opsAdmin: { id: string }
) {
  console.log("Seeding financial decisions...");

  const decisions = [
    {
      quoteId: quoteA.id,
      transactionId: "txn-margin-a",
      entityType: "Quote",
      entityId: quoteA.id,
      eventType: "MARGIN_CALCULATED",
      beforeState: {} as any,
      afterState: { supplierSubtotal: 36750, platformMargin: 5250, customerTotal: 42000, netProfit: 3050.50, netMarginPercent: 7.26 },
      actorId: supplierUser.id,
      actorRole: "SUPPLIER",
      rationale: "Quote passed financial protection checks",
    },
    {
      quoteId: quoteB.id,
      transactionId: "txn-margin-b",
      entityType: "Quote",
      entityId: quoteB.id,
      eventType: "MARGIN_CALCULATED",
      beforeState: {} as any,
      afterState: { supplierSubtotal: 42000, platformMargin: 6000, customerTotal: 48000, netProfit: 1520.00, netMarginPercent: 3.17 },
      actorId: supplierUser.id,
      actorRole: "SUPPLIER",
      rationale: "Quote passed financial protection checks",
    },
    {
      quoteId: quoteB.id,
      transactionId: "txn-approve-b",
      entityType: "Quote",
      entityId: quoteB.id,
      eventType: "QUOTE_APPROVED",
      beforeState: { status: "UNDER_REVIEW" } as any,
      afterState: { status: "APPROVED", approvedBy: opsManager.id },
      actorId: opsManager.id,
      actorRole: "OPS_MANAGER",
      rationale: "Within budget, acceptable margin",
    },
    {
      quoteId: quoteC.id,
      transactionId: "txn-margin-c",
      entityType: "Quote",
      entityId: quoteC.id,
      eventType: "MARGIN_CALCULATED",
      beforeState: {} as any,
      afterState: { supplierSubtotal: 50750, platformMargin: 7250, customerTotal: 58000, netProfit: -520, netMarginPercent: -0.90 },
      actorId: supplierUser.id,
      actorRole: "SUPPLIER",
      rationale: "Quote passed financial protection checks",
    },
    {
      quoteId: quoteC.id,
      transactionId: "txn-block-c",
      entityType: "Quote",
      entityId: quoteC.id,
      eventType: "QUOTE_BLOCKED",
      beforeState: {} as any,
      afterState: { supplierSubtotal: 50750, platformMargin: 7250, customerTotal: 58000, netProfit: -520 },
      actorId: opsAdmin.id,
      actorRole: "OPS_ADMIN",
      rationale: "Negative net profit. Not allowed under any circumstances.",
    },
  ];

  for (const d of decisions) {
    await prisma.financialDecision.upsert({
      where: { transactionId: d.transactionId },
      update: {},
      create: d as any,
    });
  }

  console.log(`Seeded ${decisions.length} financial decisions.`);
}

async function seedApprovals(
  quoteB: { id: string },
  quoteC: { id: string },
  opsManager: { id: string },
  opsAdmin: { id: string }
) {
  console.log("Seeding approval records...");

  const approvals = [
    {
      id: "approval-b-001",
      type: "QUOTE" as any,
      entityType: "Quote",
      entityId: quoteB.id,
      approverId: opsManager.id,
      decision: "APPROVED" as any,
      rationale: "Within budget, acceptable margin. Proceeding with this quote.",
    },
    {
      id: "approval-c-001",
      type: "QUOTE" as any,
      entityType: "Quote",
      entityId: quoteC.id,
      approverId: opsAdmin.id,
      decision: "REJECTED" as any,
      rationale: "Exceeds budget significantly. Negative net profit. Recommending client increase budget or reduce scope.",
    },
  ];

  for (const a of approvals) {
    await prisma.approval.upsert({
      where: { id: a.id },
      update: {},
      create: a,
    });
  }

  console.log(`Seeded ${approvals.length} approval records.`);
}

async function main() {
  await seedSettings();

  const { opsOrg, clientOrg, supplierOrg, dispatchOrg } = await seedUsers();

  const superUser = await prisma.user.findUniqueOrThrow({ where: { email: "super@pocketsize.io" } });
  const opsManager = await prisma.user.findUniqueOrThrow({ where: { email: "ops-manager@pocketsize.io" } });
  const opsAdmin = await prisma.user.findUniqueOrThrow({ where: { email: "ops-admin@pocketsize.io" } });
  const supplierUser = await prisma.user.findUniqueOrThrow({ where: { email: "supplier@buildright.com" } });
  const dispatchUser = await prisma.user.findUniqueOrThrow({ where: { email: "dispatch@swiftlog.com" } });
  const clientUser = await prisma.user.findUniqueOrThrow({ where: { email: "client@acme.com" } });

  const { reqDraft, reqPublished } = await seedRequests(clientUser, clientOrg);
  const { quoteA, quoteB, quoteC } = await seedQuotes(reqPublished, supplierUser, supplierOrg);

  await seedStateTransitions(reqPublished, quoteA, quoteB, quoteC, clientUser, opsManager, opsAdmin, supplierUser);
  await seedFinancialDecisions(quoteA, quoteB, quoteC, supplierUser, opsManager, opsAdmin);
  await seedApprovals(quoteB, quoteC, opsManager, opsAdmin);

  console.log("\n========================================");
  console.log("  REVIEW ENVIRONMENT SEED COMPLETE");
  console.log("========================================");
  console.log("  All test accounts: ReviewPass123!");
  console.log("  Client request (DRAFT):    req-draft-001");
  console.log("  Published request:         req-published-001");
  console.log("  Quote A (UNDER_REVIEW):    quote-a-001");
  console.log("  Quote B (APPROVED):        quote-b-001");
  console.log("  Quote C (REJECTED):        quote-c-001");
  console.log("========================================\n");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
