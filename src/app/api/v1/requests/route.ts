import { NextRequest } from "next/server";
import { RequestService } from "@/server/services/request.service";
import { AiService } from "@/server/services/ai.service";
import { auth } from "@/lib/auth";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";
import { z } from "zod";
import type { Prisma } from "@prisma/client";

const createSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(5000),
  budgetTotal: z.number().positive(),
  budgetCurrency: z.string().length(3).optional().default("USD"),
  items: z.array(
    z.object({
      name: z.string().min(1),
      quantity: z.number().int().positive(),
      unit: z.string().min(1),
    })
  ).min(1),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional().default("MEDIUM"),
  deadline: z.string().datetime().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid request data", { issues: parsed.error.issues });
    }

    const service = new RequestService();
    const request = await service.create(
      {
        customerId: session.user.id,
        orgId: session.user.organizationId ?? "",
        title: parsed.data.title,
        description: parsed.data.description,
        budgetTotal: parsed.data.budgetTotal,
        budgetCurrency: parsed.data.budgetCurrency,
        items: parsed.data.items,
        priority: parsed.data.priority,
        deadline: parsed.data.deadline ? new Date(parsed.data.deadline) : undefined,
      },
      req.ip ?? undefined,
      req.headers.get("user-agent") ?? undefined
    );

    // Trigger AI budget analysis asynchronously
    try {
      const ai = new AiService();
      const analysis = await ai.analyzeBudget({
        requestId: request.id,
        title: request.title,
        description: request.description,
        budgetTotal: Number(request.budgetTotal),
        budgetCurrency: request.budgetCurrency,
        items: parsed.data.items,
      });

      // Store analysis result
      const { prisma } = await import("@/lib/prisma");
      await prisma.budgetAnalysis.create({
        data: {
          request: { connect: { id: request.id } },
          feasibility: analysis.feasibility,
          confidence: analysis.confidence,
          riskFlags: analysis.riskFlags as Prisma.InputJsonValue,
          recommendedBudget: analysis.recommendedBudget,
          aiRationale: analysis.rationale,
          modelVersion: "gpt-4o",
          createdBy: "SYSTEM",
        },
      });
    } catch (aiErr) {
      console.error("AI analysis failed:", aiErr);
      // Don't fail the request creation if AI analysis fails
    }

    return success(request, 201);
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to create request"));
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const role = session.user.role;
    const service = new RequestService();

    let requests: unknown[] = [];
    if (role === "CUSTOMER") {
      requests = await service.listByCustomer(session.user.id);
    } else if (role === "SUPPLIER") {
      requests = await service.listPublished();
    } else if (role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN") {
      requests = await service.listPendingReview();
    } else {
      requests = [];
    }

    return success(requests);
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to fetch requests"));
  }
}
