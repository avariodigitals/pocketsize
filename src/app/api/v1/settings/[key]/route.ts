import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SettingsService } from "@/server/services/settings.service";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";
import { canEditSetting } from "@/lib/settings-display-config";

export const runtime = "nodejs";

export async function PUT(
  req: NextRequest,
  { params }: { params: { key: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const role = session.user.role;
    const key = decodeURIComponent(params.key);

    if (!canEditSetting(key, role)) {
      return error(new ValidationError("You do not have permission to edit this setting"));
    }

    const body = await req.json();
    const { value, reason } = body;

    if (value === undefined) {
      return error(new ValidationError("Value is required"));
    }
    if (!reason || reason.length < 10) {
      return error(new ValidationError("A detailed reason (min 10 characters) is required"));
    }

    const service = new SettingsService();
    await service.set(key, value, { type: "GLOBAL" }, session.user.id);

    return success({ key, value, updatedBy: session.user.id });
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to update setting"));
  }
}
