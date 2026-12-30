"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";
import {
  LayoutDashboard,
  Users,
  Plus,
  Settings,
  ShieldCheck,
  Bell,
} from "lucide-react";

export function BottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user as any;
  const isAdmin = user?.username === "qy286" || user?.role === "ADMIN";

  const items = [
    { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
    { href: "/groups", label: "Nhóm", icon: Users },
    { href: "/settings", label: "Cài đặt", icon: Settings },
    ...(isAdmin
      ? [{ href: "/admin", label: "Quản trị", icon: ShieldCheck }]
      : []),
  ];

  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/70 bg-card/90 backdrop-blur-xl supports-[backdrop-filter]:bg-card/80 lg:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div
        className={cn(
          "grid items-center justify-items-center h-16 px-1 gap-0.5 group-has-[[data-mobile-action]]/shell:pr-15",
          isAdmin ? "grid-cols-4" : "grid-cols-3"
        )}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-1.5 px-0.5 rounded-2xl transition-all duration-150 w-full min-h-[48px] active:scale-95",
                isActive
                  ? "text-primary bg-primary/10 font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60 font-medium"
              )}
            >
              <Icon className={cn("h-5 w-5 shrink-0", isActive && "stroke-[2.25]")} />
              <span className="text-[11px] leading-none tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user as any;
  const isAdmin = user?.username === "qy286" || user?.role === "ADMIN";

  const primaryItems = [
    { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
    { href: "/groups", label: "Nhóm chi tiêu", icon: Users },
    { href: "/notifications", label: "Thông báo", icon: Bell },
  ];

  const secondaryItems = [
    { href: "/settings", label: "Cài đặt", icon: Settings },
    ...(isAdmin
      ? [{ href: "/admin", label: "Quản trị Admin", icon: ShieldCheck }]
      : []),
  ];

  const renderNavItem = (item: { href: string; label: string; icon: any }) => {
    const Icon = item.icon;
    const isActive =
      pathname === item.href ||
      (item.href !== "/dashboard" && pathname.startsWith(item.href));
    return (
      <Link
        key={item.href}
        href={item.href}
        className={cn(
          "group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150",
          isActive
            ? "bg-primary/10 text-primary font-semibold"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/70 font-medium"
        )}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-primary"
          />
        )}
        <Icon
          className={cn(
            "h-[18px] w-[18px] shrink-0 transition-colors",
            isActive
              ? "text-primary stroke-[2.2]"
              : "text-muted-foreground group-hover:text-foreground"
          )}
        />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  return (
    <aside className="hidden md:flex flex-col w-64 shrink-0 min-h-screen border-r border-border/70 bg-sidebar sticky top-0 h-screen">
      <div className="flex items-center h-16 px-6 border-b border-border/60">
        <BrandLogo size="md" href="/dashboard" />
      </div>

      <nav aria-label="Điều hướng chính" className="flex-1 flex flex-col justify-between px-3 py-5 overflow-y-auto">
        <div className="space-y-1">
          <p className="px-3.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/75">
            Chính
          </p>
          {primaryItems.map(renderNavItem)}
        </div>

        <div className="space-y-1 pt-4 border-t border-border/60">
          <p className="px-3.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/75">
            Hệ thống
          </p>
          {secondaryItems.map(renderNavItem)}
        </div>
      </nav>
    </aside>
  );
}

export function TopNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user as any;
  const isAdmin = user?.username === "qy286" || user?.role === "ADMIN";

  const items = [
    { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
    { href: "/groups", label: "Nhóm chi tiêu", icon: Users },
    { href: "/notifications", label: "Thông báo", icon: Bell },
    { href: "/settings", label: "Cài đặt", icon: Settings },
    ...(isAdmin
      ? [{ href: "/admin", label: "Quản trị", icon: ShieldCheck }]
      : []),
  ];

  return (
    <nav
      aria-label="Điều hướng chính"
      className="hidden lg:flex items-center gap-1"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2 whitespace-nowrap px-2 xl:px-3 py-2 rounded-xl text-sm transition-all duration-150",
              isActive
                ? "bg-primary/10 text-primary font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/70 font-medium"
            )}
          >
            <Icon
              className={cn(
                "h-[18px] w-[18px] shrink-0",
                isActive && "stroke-[2.2]"
              )}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function FloatingCreateGroupButton() {
  const pathname = usePathname();

  if (
    pathname === "/groups/new" ||
    pathname.includes("/expenses/new") ||
    pathname.includes("/expenses/") ||
    pathname.includes("/groups/join") ||
    pathname.startsWith("/admin")
  ) {
    return null;
  }

  const groupMatch = pathname.match(/^\/groups\/([^/]+)$/);
  const isGroupDetail =
    groupMatch && groupMatch[1] !== "new" && groupMatch[1] !== "join";

  // Ở trang chi tiết nhóm, FAB "Thêm hóa đơn" (mở popup) do chính trang render,
  // nên ẩn FAB toàn cục tại đây để không điều hướng sang trang riêng.
  if (isGroupDetail) return null;

  const href = "/groups/new";
  const label = "Tạo nhóm mới";

  return (
    <Link
      href={href}
      data-mobile-action=""
      className="fixed bottom-[calc(0.5rem+env(safe-area-inset-bottom))] right-2 lg:bottom-6 lg:right-6 z-45 lg:z-30 flex items-center justify-center size-12 lg:w-auto lg:h-11 lg:px-4.5 rounded-full bg-primary text-primary-foreground shadow-[0_6px_20px_rgba(40,50,35,0.28)] hover:bg-primary/92 hover:shadow-[0_8px_24px_rgba(40,50,35,0.36)] active:scale-95 transition-all duration-150 focus:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 gap-2 group/fab"
      aria-label={label}
    >
      <Plus className="h-5 w-5 md:h-4 md:w-4 stroke-[2.5] transition-transform group-hover/fab:rotate-90 duration-200" />
      <span className="hidden lg:inline text-sm font-semibold tracking-tight">
        {label}
      </span>
    </Link>
  );
}
