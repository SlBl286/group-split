import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/register-form";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandLogo } from "@/components/brand-logo";

export const metadata = {
  title: "Đăng ký - GroupSplit",
  description: "Tạo tài khoản GroupSplit để quản lý chi tiêu nhóm",
};

export default async function RegisterPage() {
  const session = await auth();
  if (session) redirect("/dashboard");

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-background px-3 py-12 sm:px-4 relative">
      <div className="absolute top-2 right-2 sm:top-4 sm:right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-[420px]">
        <div className="flex flex-col items-center mb-7 text-center">
          <BrandLogo size="lg" href="/" />
          <h1 className="text-2xl font-bold tracking-tight mt-5">Tạo tài khoản mới</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Miễn phí để bắt đầu chia chi tiêu cùng bạn bè
          </p>
        </div>

        <RegisterForm />

        <p className="text-center text-xs text-muted-foreground mt-4">
          Bằng việc đăng ký, bạn đồng ý với{" "}
          <Link href="/privacy" className="text-primary hover:underline">
            Chính sách quyền riêng tư
          </Link>{" "}
          của GroupSplit.
        </p>

        <p className="text-center text-sm text-muted-foreground mt-4">
          Đã có tài khoản?{" "}
          <Link
            href="/login"
            className="text-primary font-medium hover:underline"
          >
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
