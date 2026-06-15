import { NextRequest } from "next/server";
import { UserService } from "@/server/services/user.service";
import { ValidationError } from "@/lib/errors";
import { error, success } from "@/lib/api-response";
import { z } from "zod";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  name: z.string().min(2).max(100),
  role: z.enum(["CUSTOMER", "SUPPLIER", "DISPATCH"]),
  organizationName: z.string().min(2).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      throw new ValidationError("Invalid registration data", {
        issues: parsed.error.issues,
      });
    }

    const service = new UserService();
    const result = await service.register({
      ...parsed.data,
      ipAddress: req.ip ?? undefined,
      userAgent: req.headers.get("user-agent") ?? undefined,
    });

    return success({ userId: result.userId, orgId: result.orgId }, 201);
  } catch (err) {
    if (err instanceof ValidationError) {
      return error(err);
    }
    if (err instanceof Error && err.message.includes("already registered")) {
      return error(new ValidationError("Email already registered"));
    }
    return error(new Error("Registration failed"));
  }
}
