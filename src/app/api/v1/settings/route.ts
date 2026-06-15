import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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
    const category = searchParams.get("category");

    const where: { scope: string; key?: { startsWith?: string } } = { scope: "GLOBAL" };

    if (category) {
      where.key = { startsWith: `${category.split("-")[0]}.` };
    }

    const settings = await prisma.setting.findMany({
      where: category ? { scope: "GLOBAL", key: { startsWith: `${category.split("-")[0]}.` } } : { scope: "GLOBAL" },
      orderBy: { key: "asc" },
    });

    return success({ settings });
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to fetch settings"));
  }
}
