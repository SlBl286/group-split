import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandLogo } from "@/components/brand-logo";

export const metadata = {
  title: "Đăng nhập - GroupSplit",
  description: "Đăng nhập vào GroupSplit để quản lý chi tiêu nhóm",
};

export default async function LoginPage() {
  const session = await auth();
  if (session) redirect("/dashboard");

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-background px-3 py-12 sm:px-4 relative">
      <div className="absolute top-2 right-2 sm:top-4 sm:right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-[400px]">
        <div className="flex flex-col items-center mb-7 text-center">
          <BrandLogo size="lg" href="/" />
          <h1 className="text-2xl font-bold tracking-tight mt-5">Chào mừng trở lại</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Đăng nhập để quản lý chi tiêu nhóm của bạn
          </p>
        </div>

        <LoginForm />

        <p className="text-center text-sm text-muted-foreground mt-6">
          Chưa có tài khoản?{" "}
          <Link
            href="/register"
            className="text-primary font-medium hover:underline"
          >
            Đăng ký ngay
          </Link>
        </p>

        <p className="text-center text-xs text-muted-foreground mt-4">
          <Link href="/privacy" className="hover:text-primary transition-colors">
            Chính sách quyền riêng tư
          </Link>
        </p>
      </div>
    </div>
  );
}
