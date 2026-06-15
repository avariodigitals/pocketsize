import { NextRequest } from "next/server";
import { QuoteService } from "@/server/services/quote.service";
import { auth } from "@/lib/auth";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";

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

    const service = new QuoteService();
    const updated = await service.withdraw(
      params.id,
      session.user.id,
      session.user.role,
      req.ip ?? undefined,
      req.headers.get("user-agent") ?? undefined
    );

    return success(updated);
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to withdraw quote"));
  }
}
