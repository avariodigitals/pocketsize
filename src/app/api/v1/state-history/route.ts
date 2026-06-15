import { NextRequest } from "next/server";
import { StateMachineService } from "@/server/services/state-machine.service";
import { auth } from "@/lib/auth";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const { searchParams } = new URL(req.url);
    const entityType = searchParams.get("entityType");
    const entityId = searchParams.get("entityId");

    if (!entityType || !entityId) {
      return error(new ValidationError("entityType and entityId required"));
    }

    const sm = new StateMachineService();
    const history = await sm.getStateHistory(
      entityType as "ProcurementRequest" | "Quote",
      entityId
    );

    return success(history);
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to fetch state history"));
  }
}
