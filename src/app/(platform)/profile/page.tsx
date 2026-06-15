import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { ProfileClient } from "./profile-client";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { organization: true },
  });

  if (!user) redirect("/login");

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">
          My Profile
        </h1>
        <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">
          Manage your account security and preferences.
        </p>
      </div>

      <ProfileClient
        user={{
          id: user.id,
          name: user.name || "",
          email: user.email,
          role: user.role,
          organizationName: user.organization?.name || null,
          totpEnabled: user.totpEnabled,
        }}
      />
    </div>
  );
}
