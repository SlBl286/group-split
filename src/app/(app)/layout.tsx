import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Sidebar, BottomNav, FloatingCreateGroupButton } from "@/components/navigation";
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
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header */}
        <header className="sticky top-0 z-40 flex h-14 md:h-16 items-center justify-between border-b border-border/60 bg-background/80 backdrop-blur-md px-4 md:px-8">
          <div className="md:hidden flex items-center">
            <BrandLogo size="sm" href="/dashboard" />
          </div>
          <div className="hidden md:block" />
          <div className="flex items-center gap-1.5 sm:gap-2">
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
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-5 md:px-8 md:py-7 pb-28 md:pb-16">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <BottomNav />

      {/* Floating Action Button */}
      <FloatingCreateGroupButton />
    </div>
  );
}
