import { NextRequest } from "next/server";
import { QuoteService } from "@/server/services/quote.service";
import { auth } from "@/lib/auth";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";
import { z } from "zod";

const createSchema = z.object({
  requestId: z.string().min(1),
  items: z.array(
    z.object({
      name: z.string().min(1),
      quantity: z.number().int().positive(),
      unitPrice: z.number().positive(),
    })
  ).min(1),
  deliveryDays: z.number().int().positive(),
  notes: z.string().max(2000).optional(),
});

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "SUPPLIER") {
      return error(new ValidationError("Unauthorized"));
    }

    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid quote data", { issues: parsed.error.issues });
    }

    const service = new QuoteService();
    const quote = await service.create(
      {
        requestId: parsed.data.requestId,
        supplierId: session.user.id,
        supplierOrgId: session.user.organizationId ?? "",
        items: parsed.data.items,
        deliveryDays: parsed.data.deliveryDays,
        notes: parsed.data.notes,
      },
      req.ip ?? undefined,
      req.headers.get("user-agent") ?? undefined
    );

    return success(quote, 201);
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to submit quote"));
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const service = new QuoteService();
    let quotes;

    if (session.user.role === "SUPPLIER") {
      quotes = await service.listBySupplierOrg(session.user.organizationId ?? "");
    } else if (session.user.role === "CUSTOMER") {
      const { prisma } = await import("@/lib/prisma");
      const requests = await prisma.procurementRequest.findMany({
        where: { customerId: session.user.id },
        select: { id: true },
      });
      quotes = await prisma.quote.findMany({
        where: { requestId: { in: requests.map((r: { id: string }) => r.id) } },
        include: { request: true, supplierOrg: true },
      });
    } else {
      quotes = await service.listByRequest("");
    }

    return success(quotes);
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to fetch quotes"));
  }
}
