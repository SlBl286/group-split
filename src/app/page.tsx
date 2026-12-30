import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandLogo } from "@/components/brand-logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils/format";
import {
  Users,
  PieChart,
  ArrowRight,
  Zap,
  QrCode,
  Coins,
  LayoutDashboard,
  Smartphone,
  Bell,
  ShieldCheck,
  Receipt,
  Check,
  FileText,
  Mail,
  ChevronRight,
} from "lucide-react";

export const metadata = {
  title: "GroupSplit - Chia tiền nhóm dễ dàng | Sắp có trên Android & iOS",
  description:
    "Ứng dụng chia tiền nhóm, quản lý quỹ và thanh toán VietQR thông minh. Sắp ra mắt phiên bản ứng dụng di động trên Google Play và App Store.",
};

export default async function LandingPage() {
  const session = await auth();
  let dbUser = null;

  if (session?.user?.id) {
    dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
    });
  }

  return (
    <div className="min-h-dvh wrap-anywhere bg-background flex flex-col selection:bg-primary/15">
      {/* Navbar */}
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 max-w-6xl mx-auto items-center justify-between px-3 sm:px-6">
          <BrandLogo size="md" className="max-[380px]:[&>span]:sr-only" href="/" />

          <div className="flex items-center gap-1 sm:gap-3">
            <Link
              href="#mobile-app"
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
            >
              <Smartphone className="h-3.5 w-3.5 text-primary" />
              Mobile App
            </Link>

            <ThemeToggle />

            {dbUser ? (
              <div className="flex items-center gap-2.5">
                <Button variant="outline" size="sm" asChild className="hidden sm:flex gap-1.5 font-semibold">
                  <Link href="/dashboard">
                    <LayoutDashboard className="h-4 w-4" />
                    Vào ứng dụng
                  </Link>
                </Button>
                <Link href="/settings">
                  <Avatar className="h-8 w-8 border border-border/80 cursor-pointer hover:opacity-85 transition-opacity">
                    {dbUser.avatar && (
                      <AvatarImage src={dbUser.avatar} alt={dbUser.displayName} className="object-cover" />
                    )}
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                      {getInitials(dbUser.displayName)}
                    </AvatarFallback>
                  </Avatar>
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-1 sm:gap-2">
                <Button variant="ghost" size="sm" asChild className="px-2 sm:px-3 font-medium text-xs sm:text-sm">
                  <Link href="/login">Đăng nhập</Link>
                </Button>
                <Button size="sm" asChild className="px-2 sm:px-3 font-semibold text-xs sm:text-sm">
                  <Link href="/register">Đăng ký</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center">
        {/* Hero Section */}
        <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-10 md:pt-24 md:pb-24 text-center">
          <div className="max-w-3xl mx-auto flex flex-col items-center animate-enter">
            <Link
              href="#mobile-app"
              className="group mb-6 inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-primary/40 transition-colors"
            >
              <span className="flex h-2 w-2 rounded-full bg-primary" />
              <span>Sắp ra mắt trên Google Play &amp; App Store</span>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>

            <h1 className="text-[clamp(1.875rem,8vw,2.25rem)] sm:text-5xl md:text-6xl font-bold tracking-tight text-foreground leading-[1.12] mb-6">
              Chia tiền nhóm minh bạch.{" "}
              <span className="text-primary">Không còn nỗi lo tính toán.</span>
            </h1>

            <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mb-9 leading-relaxed">
              Tự động phân bổ hóa đơn, quản lý quỹ chung và thanh toán chuyển khoản qua mã VietQR một chạm. Trải nghiệm liền mạch trên nền tảng Web và ứng dụng di động sắp ra mắt.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center w-full max-w-xs sm:max-w-none">
              {dbUser ? (
                <Button size="lg" asChild className="gap-2 px-7 h-12 rounded-2xl text-sm font-semibold">
                  <Link href="/dashboard">
                    Vào Dashboard ứng dụng
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button size="lg" asChild className="gap-2 px-7 h-12 rounded-2xl text-sm font-semibold">
                    <Link href="/register">
                      Bắt đầu miễn phí
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" asChild className="px-7 h-12 rounded-2xl text-sm font-semibold">
                    <Link href="/login">Đăng nhập tài khoản</Link>
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Clean Capabilities Strip */}
          <div className="mt-10 sm:mt-16 rounded-[24px] border border-border/75 bg-card p-4 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_rgba(15,23,42,0.03)] dark:shadow-none grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
            <div className="text-center space-y-1">
              <p className="text-xl sm:text-3xl font-bold tracking-tight text-foreground tnum">100%</p>
              <p className="text-xs text-muted-foreground font-medium">Minh bạch từng khoản chia</p>
            </div>
            <div className="text-center space-y-1">
              <p className="text-xl sm:text-3xl font-bold tracking-tight text-foreground tnum">0 đ</p>
              <p className="text-xs text-muted-foreground font-medium">Miễn phí sử dụng</p>
            </div>
            <div className="text-center space-y-1">
              <p className="text-xl sm:text-3xl font-bold tracking-tight text-primary">VietQR</p>
              <p className="text-xs text-muted-foreground font-medium">Chuyển khoản 1 chạm</p>
            </div>
            <div className="text-center space-y-1">
              <p className="text-xl sm:text-3xl font-bold tracking-tight text-foreground">Web &amp; App</p>
              <p className="text-xs text-muted-foreground font-medium">Đồng bộ tức thì</p>
            </div>
          </div>
        </section>

        {/* SECTION: Mobile App Showcase */}
        <section id="mobile-app" className="w-full py-20 px-4 sm:px-6 bg-card/60 border-y border-border/60">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              {/* Left Column: Text & Badges */}
              <div className="lg:col-span-7 space-y-6 text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                  <Smartphone className="h-3.5 w-3.5" />
                  Sắp có mặt trên thiết bị di động
                </div>

                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-foreground">
                  GroupSplit Mobile —{" "}
                  <span className="text-muted-foreground font-semibold">
                    Mang cả chuyến đi vào túi áo
                  </span>
                </h2>

                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed max-w-xl">
                  Không cần mở laptop hay trình duyệt, phiên bản di động cho phép bạn ghi nhanh hóa đơn ngay tại quán ăn, tự động tính tiền cho từng bạn bè và quét mã VietQR để nhận tiền trả nợ ngay lập tức.
                </p>

                {/* Mobile Feature Highlights */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                  <div className="flex items-start gap-3 p-4 rounded-2xl border border-border/70 bg-card">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <Bell className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-foreground mb-0.5">Thông báo đẩy tức thì</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Nhận tin báo ngay khi có chi tiêu mới hoặc bạn bè vừa thanh toán nợ.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-4 rounded-2xl border border-border/70 bg-card">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <QrCode className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-foreground mb-0.5">Quét VietQR 1 chạm</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Mở app ngân hàng và chuyển khoản chính xác tới từng đồng trong nháy mắt.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-4 rounded-2xl border border-border/70 bg-card">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <Zap className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-foreground mb-0.5">Nhanh &amp; Tiết kiệm pin</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Tối ưu mượt mà cho cả Android và iOS, đồng bộ dữ liệu ngay lập tức.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-4 rounded-2xl border border-border/70 bg-card">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-foreground mb-0.5">Bảo mật thiết bị</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Quản lý các thiết bị đăng nhập, thu hồi quyền từ xa an toàn.
                      </p>
                    </div>
                  </div>
                </div>

                {/* App Store / Google Play Badges */}
                <div className="pt-3 space-y-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Sắp phát hành chính thức trên
                  </p>
                  <div className="flex flex-wrap gap-3 items-center">
                    <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl border border-border/80 bg-card shadow-xs">
                      <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path fill="#4285F4" d="M3.6 1.8L13.8 12 3.6 22.2c-.4-.4-.6-.9-.6-1.5V3.3c0-.6.2-1.1.6-1.5z" />
                        <path fill="#34A853" d="M17.2 8.6L13.8 12l3.4 3.4 4.1-2.3c.7-.4.7-1.7 0-2.1l-4.1-2.4z" />
                        <path fill="#FBBC05" d="M13.8 12L3.6 1.8c.6-.4 1.4-.4 2.1 0l11.5 6.8L13.8 12z" />
                        <path fill="#EA4335" d="M13.8 12l3.4 3.4-11.5 6.8c-.7.4-1.5.4-2.1 0L13.8 12z" />
                      </svg>
                      <div className="text-left">
                        <div className="text-[10px] leading-tight text-muted-foreground font-medium">Tải trên</div>
                        <div className="text-xs sm:text-sm font-semibold leading-tight">Google Play</div>
                      </div>
                      <Badge variant="secondary" className="ml-1.5 text-[10px] font-semibold">
                        Sắp ra mắt
                      </Badge>
                    </div>

                    <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl border border-border/80 bg-card shadow-xs">
                      <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.38c.62-.75 1.04-1.8 0.93-2.85-.9.04-1.99.6-2.64 1.35-.58.65-1.09 1.72-.95 2.74 1 .08 2.04-.49 2.66-1.24z" />
                      </svg>
                      <div className="text-left">
                        <div className="text-[10px] leading-tight text-muted-foreground font-medium">Tải trên</div>
                        <div className="text-xs sm:text-sm font-semibold leading-tight">App Store</div>
                      </div>
                      <Badge variant="secondary" className="ml-1.5 text-[10px] font-semibold">
                        Sắp ra mắt
                      </Badge>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Ứng dụng đang hoàn thiện xét duyệt trên Google Play &amp; App Store. Hiện bạn có thể đăng ký và sử dụng đầy đủ tính năng trên Web.
                  </p>
                </div>
              </div>

              {/* Right Column: Clean iOS-inspired Phone Preview */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="relative w-full max-w-[300px] sm:max-w-[320px] rounded-[2.75rem] p-3 bg-neutral-900 border-[5px] border-neutral-800 shadow-[0_24px_60px_rgba(15,23,42,0.18)] animate-float">
                  {/* Dynamic Island */}
                  <div className="absolute top-5 left-1/2 -translate-x-1/2 w-24 h-5 bg-neutral-950 rounded-full z-20" />

                  {/* Phone Screen */}
                  <div className="relative rounded-[2.15rem] overflow-hidden bg-background p-4 pt-10 flex flex-col space-y-3.5 text-xs select-none">
                    {/* App Header */}
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-foreground text-xs">Chuyến Đi Đà Lạt</span>
                      <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold">
                        4 thành viên
                      </span>
                    </div>

                    {/* Balance Hero Card */}
                    <div className="rounded-2xl bg-card border border-border/75 p-3.5 space-y-2 shadow-xs">
                      <div className="text-[10px] text-muted-foreground font-medium">Bạn đang được nhận lại</div>
                      <div className="text-xl font-bold text-positive tracking-tight tnum">+420.000 đ</div>
                      <div className="flex items-center justify-between text-[10px] pt-2 border-t border-border/60 text-muted-foreground">
                        <span>Tổng chi tiêu nhóm</span>
                        <span className="font-semibold text-foreground tnum">3.250.000 đ</span>
                      </div>
                    </div>

                    {/* Grouped Transaction List */}
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1">
                        Khoản chi gần nhất
                      </div>
                      <div className="rounded-2xl bg-card border border-border/75 divide-y divide-border/60 overflow-hidden">
                        <div className="flex items-center justify-between p-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center shrink-0">
                              <Receipt className="h-3.5 w-3.5 text-foreground" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-[11px] leading-tight truncate">Lẩu gà lá é</div>
                              <div className="text-[9px] text-muted-foreground">Tuấn Anh đã trả</div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-semibold text-[11px] tnum">450.000 đ</div>
                            <div className="text-[9px] text-muted-foreground">Chia 4 người</div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between p-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center shrink-0">
                              <QrCode className="h-3.5 w-3.5 text-primary" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-[11px] leading-tight truncate">Vé cáp treo đồi chè</div>
                              <div className="text-[9px] text-muted-foreground">Minh Hoàng đã trả</div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-semibold text-[11px] tnum">320.000 đ</div>
                            <div className="text-[9px] text-primary font-medium">VietQR</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Settlement Confirmation Banner */}
                    <div className="rounded-xl bg-positive/10 border border-positive/20 p-2.5 flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-positive shrink-0" />
                      <div className="text-[10px] leading-tight text-foreground">
                        <span className="font-semibold tnum">Minh vừa chuyển 120.000 đ</span>
                        <div className="text-muted-foreground text-[9px]">Xác nhận tự động qua SePay</div>
                      </div>
                    </div>

                    {/* Bottom Action */}
                    <div className="pt-0.5">
                      <div className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-center text-[11px] flex items-center justify-center gap-1.5">
                        <QrCode className="h-3.5 w-3.5" />
                        Quét mã VietQR thanh toán
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION: Features Showcase Grid */}
        <section className="py-20 px-4 sm:px-6 max-w-6xl mx-auto w-full">
          <div className="text-center mb-12 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Thiết kế cho mọi chuyến đi và sinh hoạt nhóm
            </h2>
            <p className="text-muted-foreground text-sm max-w-lg mx-auto">
              Tập trung hoàn toàn vào sự rõ ràng, chính xác trong từng phép chia và tốc độ quyết toán.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
            <div className="rounded-[20px] border border-border/75 bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                <PieChart className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold text-base mb-2 text-foreground">Chia hóa đơn linh hoạt</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Hỗ trợ chia đều theo suất hoặc chia riêng từng người theo số tiền cụ thể và tỷ lệ phần trăm (%).
              </p>
            </div>

            <div className="rounded-[20px] border border-border/75 bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                <Coins className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold text-base mb-2 text-foreground">Quản lý quỹ nhóm</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Theo dõi đóng quỹ, cấp tiền quỹ hàng ngày và tự động cấn trừ vào công nợ minh bạch.
              </p>
            </div>

            <div className="rounded-[20px] border border-border/75 bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                <QrCode className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold text-base mb-2 text-foreground">Thanh toán VietQR</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Tự động sinh mã VietQR kèm đúng số tiền và nội dung đối soát, hỗ trợ xác nhận tự động qua SePay.
              </p>
            </div>

            <div className="rounded-[20px] border border-border/75 bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold text-base mb-2 text-foreground">Đồng bộ thời gian thực</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Cập nhật tức thì hóa đơn mới, trạng thái duyệt và xác nhận thanh toán cho toàn bộ thành viên.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION: 3 Steps How it Works */}
        <section className="py-16 px-4 sm:px-6 max-w-6xl mx-auto w-full border-t border-border/60">
          <div className="text-center mb-12 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Quy trình 3 bước
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Từ ghi hóa đơn đến quyết toán trong vài chạm
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            <div className="p-6 rounded-[20px] border border-border/75 bg-card space-y-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm tnum">
                1
              </div>
              <h3 className="font-semibold text-base text-foreground">Tạo nhóm &amp; Mời bạn bè</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tạo nhóm đi chơi, du lịch hoặc sinh hoạt chung. Gửi link mời hoặc mã nhóm để bạn bè tham gia ngay.
              </p>
            </div>

            <div className="p-6 rounded-[20px] border border-border/75 bg-card space-y-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm tnum">
                2
              </div>
              <h3 className="font-semibold text-base text-foreground">Ghi chép khoản chi</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Nhập số tiền, chọn người trả và thành viên tham gia. Hệ thống tự động phân bổ chính xác từng phần chia.
              </p>
            </div>

            <div className="p-6 rounded-[20px] border border-border/75 bg-card space-y-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm tnum">
                3
              </div>
              <h3 className="font-semibold text-base text-foreground">Quét VietQR &amp; Quyết toán</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tối ưu số lượt chuyển khoản cần thiết. Quét mã VietQR chuyển trực tiếp vào tài khoản ngân hàng người nhận.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/60 py-12 text-muted-foreground bg-card/50">
        <div className="container max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-3">
              <BrandLogo size="md" href="/" />
              <p className="text-xs max-w-sm leading-relaxed">
                GroupSplit — Ứng dụng quản lý chi tiêu nhóm, phân bổ hóa đơn ăn uống và du lịch minh bạch, hoàn toàn miễn phí.
              </p>
              <div className="flex items-center gap-2 pt-1 text-xs text-foreground font-medium">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                <span>Tuân thủ Chính sách dữ liệu người dùng Google Play</span>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <h4 className="font-semibold text-foreground uppercase tracking-wider text-[11px]">Sản phẩm</h4>
              <ul className="space-y-2">
                <li>
                  <Link href="/dashboard" className="hover:text-primary transition-colors">
                    Dashboard Web App
                  </Link>
                </li>
                <li>
                  <Link href="#mobile-app" className="hover:text-primary transition-colors inline-flex items-center gap-1.5">
                    <span>Ứng dụng Mobile</span>
                    <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                      Sắp có
                    </Badge>
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-primary transition-colors">
                    Đăng ký miễn phí
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-primary transition-colors">
                    Đăng nhập tài khoản
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 text-xs">
              <h4 className="font-semibold text-foreground uppercase tracking-wider text-[11px]">Pháp lý &amp; Quyền riêng tư</h4>
              <ul className="space-y-2">
                <li>
                  <Link href="/privacy" className="font-medium text-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-primary" />
                    Chính sách quyền riêng tư
                  </Link>
                </li>
                <li>
                  <Link href="/privacy#section-6" className="hover:text-primary transition-colors">
                    Yêu cầu xóa tài khoản &amp; Dữ liệu
                  </Link>
                </li>
                <li>
                  <a href="mailto:support@qy286.me" className="hover:text-primary transition-colors inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    support@qy286.me
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-border/60 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <p>© {new Date().getFullYear()} GroupSplit. Chia tiền nhóm rõ ràng và dễ dàng.</p>
            <div className="flex items-center gap-4">
              <Link href="/privacy" className="hover:text-foreground transition-colors">
                Chính sách bảo mật
              </Link>
              <Link href="/chinh-sach-quyen-rieng-tu" className="hover:text-foreground transition-colors">
                Bảo vệ dữ liệu
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
