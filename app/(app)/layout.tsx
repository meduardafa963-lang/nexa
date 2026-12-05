import { redirect } from "next/navigation";

import { AppShell } from "@/components/app/app-shell";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  if (!user.onboardingCompletedAt) {
    redirect("/boas-vindas");
  }

  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, readAt: null },
  });

  return (
    <AppShell
      unreadCount={unreadCount}
      user={{
        displayName: user.displayName,
        email: user.email,
        accountType: user.accountType,
        isPlatformAdmin: user.isPlatformAdmin,
      }}
    >
      {children}
    </AppShell>
  );
}
