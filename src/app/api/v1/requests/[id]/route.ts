import { NextRequest } from "next/server";
import { RequestService } from "@/server/services/request.service";
import { auth } from "@/lib/auth";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const service = new RequestService();
    const request = await service.getById(params.id);
    return success(request);
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to fetch request"));
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.role) {
      return error(new ValidationError("Unauthorized"));
    }

    const body = await req.json();
    const service = new RequestService();
    const userId = session.user.id;
    const role = session.user.role;
    const ip = req.ip ?? undefined;
    const ua = req.headers.get("user-agent") ?? undefined;

    if (body.status === "PUBLISHED") {
      const updated = await service.publish(params.id, userId, role, ip, ua);
      return success(updated);
    }

    if (body.status === "CANCELLED") {
      const updated = await service.cancel(params.id, userId, role, ip, ua);
      return success(updated);
    }

    if (body.status === "REJECTED") {
      const updated = await service.reject(params.id, userId, role, ip, ua);
      return success(updated);
    }

    return error(new ValidationError("Invalid status transition"));
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to update request"));
  }
}
