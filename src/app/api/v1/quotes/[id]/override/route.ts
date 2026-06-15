import { NextRequest } from "next/server";
import { ApprovalService } from "@/server/services/approval.service";
import { auth } from "@/lib/auth";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";
import { z } from "zod";

const overrideSchema = z.object({
  reason: z.string().min(10).max(2000),
});

export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.role) {
      return error(new ValidationError("Unauthorized"));
    }

    const role = session.user.role;
    const allowed = ["OPS_ADMIN", "SUPER_ADMIN"];
    if (!allowed.includes(role)) {
      return error(new ValidationError("Only OPS_ADMIN or SUPER_ADMIN can approve overrides"));
    }

    const body = await req.json();
    const parsed = overrideSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid override data", { issues: parsed.error.issues });
    }

    const service = new ApprovalService();
    await service.approveOverride(
      params.id,
      session.user.id,
      role,
      parsed.data.reason,
      req.ip ?? undefined,
      req.headers.get("user-agent") ?? undefined
    );

    return success({ message: "Override approved" });
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to process override"));
  }
}
