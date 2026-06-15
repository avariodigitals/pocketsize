import { NextRequest } from "next/server";
import { ApprovalService } from "@/server/services/approval.service";
import { auth } from "@/lib/auth";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";
import { z } from "zod";

const approveSchema = z.object({
  quoteId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  notes: z.string().max(2000).optional(),
});

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const role = session.user.role;
    const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
    if (!isOps) {
      return error(new ValidationError("Unauthorized"));
    }

    const body = await req.json();
    const parsed = approveSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid approval data", { issues: parsed.error.issues });
    }

    const service = new ApprovalService();
    const approval = await service.approveQuote(
      {
        quoteId: parsed.data.quoteId,
        approverId: session.user.id,
        approverRole: role,
        decision: parsed.data.decision,
        notes: parsed.data.notes,
      },
      req.ip ?? undefined,
      req.headers.get("user-agent") ?? undefined
    );

    return success(approval, 201);
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to process approval"));
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const role = session.user.role;
    const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
    if (!isOps) {
      return error(new ValidationError("Unauthorized"));
    }

    const service = new ApprovalService();
    const approvals = await service.listPending();
    return success(approvals);
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to fetch approvals"));
  }
}
