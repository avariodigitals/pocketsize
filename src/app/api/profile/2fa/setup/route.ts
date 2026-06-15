import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import * as speakeasy from "speakeasy";
import * as QRCode from "qrcode";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const secret = speakeasy.generateSecret({
    name: `Pocket Size (${session.user.email})`,
    length: 32,
  });

  const qrUrl = await QRCode.toDataURL(secret.otpauth_url || "");

  return NextResponse.json({
    qrUrl,
    secret: secret.base32,
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { code, secret } = await req.json();

  if (!code || !secret) {
    return NextResponse.json({ error: "Missing code or secret" }, { status: 400 });
  }

  const verified = speakeasy.totp.verify({
    secret,
    encoding: "base32",
    token: code,
    window: 2,
  });

  if (!verified) {
    return NextResponse.json({ error: "Invalid code. Please try again." }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      totpSecret: secret,
      totpEnabled: true,
      totpVerified: true,
    },
  });

  return NextResponse.json({ success: true });
}
