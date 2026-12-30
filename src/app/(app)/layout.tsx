import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { TopNav, BottomNav, FloatingCreateGroupButton } from "@/components/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/user-menu";
import { BrandLogo } from "@/components/brand-logo";
import { prisma } from "@/lib/prisma";
import { NotificationBell } from "@/components/notifications/notification-bell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session) redirect("/login");

  // Lấy dữ liệu người dùng mới nhất từ DB
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { displayName: true, username: true, avatar: true },
  });

  return (
    <div className="group/shell flex min-h-dvh flex-col bg-background">
      {/* Top header with horizontal nav */}
      <header className="sticky top-0 z-40 flex h-14 md:h-16 items-center justify-between border-b border-border/60 bg-background/80 backdrop-blur-md px-3 sm:px-6 lg:px-8 gap-2 lg:gap-4">
        <div className="flex items-center gap-6 min-w-0">
          <BrandLogo size="sm" href="/dashboard" />
          <TopNav />
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <NotificationBell />
          <ThemeToggle />
          <div className="pl-1">
            <UserMenu
              user={{
                name: dbUser?.displayName || session.user.name || "",
                username: dbUser?.username || "",
                image: dbUser?.avatar,
              }}
            />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-3 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] wrap-anywhere sm:px-6 sm:pt-6 lg:px-8 lg:pt-7 lg:pb-24">
        {children}
      </main>

      {/* Mobile bottom nav */}
      <BottomNav />

      {/* Floating Action Button */}
      <FloatingCreateGroupButton />
    </div>
  );
}
