import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { formatVND, formatDate } from "@/lib/utils/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress, ProgressTrack, ProgressIndicator } from "@/components/ui/progress";
import {
  TrendingUp,
  Receipt,
  Layers,
  Inbox,
  Users,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  ChevronRight,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { calculateDebts } from "@/lib/debt-calculator";
import { DashboardFilters } from "@/components/dashboard/dashboard-filters";
import { SpendingDonutChart } from "@/components/dashboard/spending-donut-chart";
import { SpendingChart } from "@/components/dashboard/spending-chart";
import { Button } from "@/components/ui/button";
import { startOfMonth, endOfMonth, format, addDays, addMonths } from "date-fns";

export const metadata = {
  title: "Tổng quan tài chính - GroupSplit",
};

interface SearchParams {
  from?: string;
  to?: string;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth();
  const userId = session!.user.id!;

  const resolvedParams = await searchParams;
  const fromStr = resolvedParams.from;
  const toStr = resolvedParams.to;

  // Xác định khoảng ngày: Mặc định là tháng hiện tại
  let startDate: Date;
  let endDate: Date;

  const today = new Date();
  if (fromStr) {
    startDate = new Date(fromStr);
    startDate.setHours(0, 0, 0, 0);
  } else {
    startDate = startOfMonth(today);
    startDate.setHours(0, 0, 0, 0);
  }

  if (toStr) {
    endDate = new Date(toStr);
    endDate.setHours(23, 59, 59, 999);
  } else {
    endDate = endOfMonth(today);
    endDate.setHours(23, 59, 59, 999);
  }

  const formattedFrom = format(startDate, "yyyy-MM-dd");
  const formattedTo = format(endDate, "yyyy-MM-dd");

  // Truy vấn danh sách hoá đơn trong khoảng thời gian đã được duyệt (APPROVED) và người dùng có phần chia (split)
  let expenses: any[] = [];
  try {
    expenses = await prisma.expense.findMany({
      where: {
        status: "APPROVED",
        date: {
          gte: startDate,
          lte: endDate,
        },
        splits: {
          some: {
            userId,
          },
        },
      },
      include: {
        group: true,
        categoryRel: true,
        paidBy: true,
        splits: {
          where: {
            userId,
          },
        },
      },
      orderBy: {
        date: "desc",
      },
    });
  } catch (err) {
    console.error("[Dashboard] Lỗi lấy danh sách expenses:", err);
    try {
      expenses = await prisma.expense.findMany({
        where: {
          status: "APPROVED",
          date: { gte: startDate, lte: endDate },
          splits: { some: { userId } },
        },
        include: {
          group: true,
          paidBy: true,
          splits: { where: { userId } },
        },
        orderBy: { date: "desc" },
      });
    } catch (e) {
      expenses = [];
    }
  }

  // 1. Tính toán các chỉ số cơ bản (Key Metrics)
  const totalSpending = expenses.reduce((sum, exp) => {
    const myShare = exp.splits[0]?.amount ?? 0;
    return sum + myShare;
  }, 0);

  const transactionCount = expenses.length;

  const daysDiff = Math.max(
    1,
    Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1
  );
  const dailyAverage = totalSpending / daysDiff;

  // 2. Thống kê theo Danh mục
  const categoryMap = new Map<string, { name: string; icon: string; amount: number }>();
  for (const expense of expenses) {
    const catId = expense.categoryId ?? expense.category ?? "Khác";
    const catName = expense.categoryRel?.name ?? expense.category ?? "Khác";
    const catIcon = expense.categoryRel?.icon ?? "📦";
    const myShare = expense.splits[0]?.amount ?? 0;

    const existing = categoryMap.get(catId) ?? {
      name: catName,
      icon: catIcon,
      amount: 0,
    };
    existing.amount += myShare;
    categoryMap.set(catId, existing);
  }

  const spendingByCategory = Array.from(categoryMap.entries())
    .map(([id, data]) => ({
      id,
      name: data.name,
      icon: data.icon,
      amount: data.amount,
      percentage: totalSpending > 0 ? (data.amount / totalSpending) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  // 3. Thống kê theo Nhóm
  const groupMap = new Map<string, { name: string; amount: number }>();
  for (const expense of expenses) {
    const groupId = expense.groupId;
    const groupName = expense.group.name;
    const myShare = expense.splits[0]?.amount ?? 0;

    const existing = groupMap.get(groupId) ?? {
      name: groupName,
      amount: 0,
    };
    existing.amount += myShare;
    groupMap.set(groupId, existing);
  }

  const spendingByGroup = Array.from(groupMap.entries())
    .map(([id, data]) => ({
      id,
      name: data.name,
      amount: data.amount,
      percentage: totalSpending > 0 ? (data.amount / totalSpending) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  // 4. Thống kê theo Thời gian (Dữ liệu biểu đồ)
  const isMonthly = daysDiff > 31;
  const timeMap = new Map<string, number>();

  if (isMonthly) {
    let current = new Date(startDate);
    while (current <= endDate) {
      const key = current.toLocaleDateString("vi-VN", {
        month: "2-digit",
        year: "numeric",
      });
      timeMap.set(key, 0);
      current = addMonths(current, 1);
    }

    for (const expense of expenses) {
      const key = new Date(expense.date).toLocaleDateString("vi-VN", {
        month: "2-digit",
        year: "numeric",
      });
      if (timeMap.has(key)) {
        const myShare = expense.splits[0]?.amount ?? 0;
        timeMap.set(key, (timeMap.get(key) ?? 0) + myShare);
      }
    }
  } else {
    let current = new Date(startDate);
    while (current <= endDate) {
      const key = current.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
      });
      timeMap.set(key, 0);
      current = addDays(current, 1);
    }

    for (const expense of expenses) {
      const key = new Date(expense.date).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
      });
      if (timeMap.has(key)) {
        const myShare = expense.splits[0]?.amount ?? 0;
        timeMap.set(key, (timeMap.get(key) ?? 0) + myShare);
      }
    }
  }

  const chartData = Array.from(timeMap.entries()).map(([label, amount]) => ({
    label,
    amount,
  }));

  // 5. Tính số tiền đang nợ hoặc cần được thanh toán theo nhóm (Lũy kế toàn thời gian)
  let allMemberships: any[] = [];
  try {
    allMemberships = await prisma.groupMember.findMany({
      where: { userId, NOT: { isLeft: true } },
      include: {
        group: {
          include: {
            members: { include: { user: true } },
            expenses: {
              where: { status: "APPROVED" },
              include: { splits: true },
            },
            settlements: { where: { isConfirmed: true } },
            fundAllocations: true,
          },
        },
      },
    });
  } catch (err) {
    console.error("[Dashboard] Lỗi query allMemberships:", err);
    try {
      allMemberships = await prisma.groupMember.findMany({
        where: { userId },
        include: {
          group: {
            include: {
              members: { include: { user: true } },
              expenses: {
                where: { status: "APPROVED" },
                include: { splits: true },
              },
              settlements: { where: { isConfirmed: true } },
              fundAllocations: true,
            },
          },
        },
      });
    } catch (e) {
      allMemberships = [];
    }
  }

  const groupBalances: Array<{
    groupId: string;
    groupName: string;
    balance: number;
  }> = [];

  for (const membership of allMemberships) {
    const { group } = membership;
    const { balances } = calculateDebts(
      group.expenses,
      group.members,
      group.settlements,
      group.ownerId,
      group.fundAllocations
    );

    const myBalance = balances.find((b) => b.userId === userId)?.balance ?? 0;
    groupBalances.push({
      groupId: group.id,
      groupName: group.name,
      balance: myBalance,
    });
  }

  // Tổng hợp vị thế tài chính ròng của người dùng trên toàn bộ các nhóm
  const totalReceivable = groupBalances.reduce(
    (sum, g) => (g.balance > 0.01 ? sum + g.balance : sum),
    0
  );
  const totalPayable = groupBalances.reduce(
    (sum, g) => (g.balance < -0.01 ? sum + Math.abs(g.balance) : sum),
    0
  );
  const netBalance = totalReceivable - totalPayable;

  // Sắp xếp nhóm có công nợ lên trước để người dùng thấy ngay nhóm cần chú ý
  const sortedGroupBalances = [...groupBalances].sort(
    (a, b) => Math.abs(b.balance) - Math.abs(a.balance)
  );
  const groupsNeedingAttention = sortedGroupBalances.filter(
    (g) => Math.abs(g.balance) > 0.01
  );

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 animate-enter">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Xin chào, {session!.user.name}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Tổng quan tài chính
          </h1>
        </div>
        <Button asChild size="default" className="self-start sm:self-auto gap-1.5 font-semibold">
          <Link href="/groups/new">
            <Plus className="h-4 w-4" />
            Tạo nhóm mới
          </Link>
        </Button>
      </div>

      {/* Hero Financial Position + Groups Needing Attention */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-enter stagger-1">
        {/* Signature Fintech Hero Card (Overall Net Balance) */}
        <div className="lg:col-span-7 rounded-[24px] fintech-hero p-4 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="relative z-10 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300/85">
                Số dư ròng toàn bộ nhóm
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md ${
                  netBalance > 0.01
                    ? "bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/25"
                    : netBalance < -0.01
                    ? "bg-rose-400/15 text-rose-300 ring-1 ring-rose-400/25"
                    : "bg-white/10 text-slate-200 ring-1 ring-white/15"
                }`}
              >
                {netBalance > 0.01 ? (
                  <>
                    <ArrowDownLeft className="h-3.5 w-3.5" />
                    Được nhận lại
                  </>
                ) : netBalance < -0.01 ? (
                  <>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Cần thanh toán
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã hạch toán sạch
                  </>
                )}
              </span>
            </div>

            <p
              className={`text-[clamp(1.25rem,6.8vw,2.5rem)] font-bold tracking-tight leading-none tnum ${
                netBalance > 0.01
                  ? "text-emerald-300"
                  : netBalance < -0.01
                  ? "text-rose-300"
                  : "text-white"
              }`}
            >
              {netBalance > 0.01 ? "+" : netBalance < -0.01 ? "-" : ""}
              {formatVND(Math.abs(netBalance))}
            </p>
            <p className="text-xs text-slate-300/80">
              {groupsNeedingAttention.length > 0
                ? `${groupsNeedingAttention.length} nhóm đang có khoản công nợ chưa quyết toán`
                : "Tất cả các nhóm của bạn hiện đã cân bằng công nợ"}
            </p>
          </div>

          {/* Frosted Receivable / Payable Split */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="rounded-2xl bg-white/[0.07] border border-white/[0.09] backdrop-blur-md p-4 flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs text-slate-300/80 font-medium">Bạn được nhận</p>
                <p className="text-lg font-bold text-emerald-300 tnum">
                  +{formatVND(totalReceivable)}
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-emerald-400/15 text-emerald-300 flex items-center justify-center shrink-0">
                <ArrowDownLeft className="h-4 w-4" />
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.07] border border-white/[0.09] backdrop-blur-md p-4 flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs text-slate-300/80 font-medium">Bạn cần trả</p>
                <p className="text-lg font-bold text-rose-300 tnum">
                  {totalPayable > 0.01 ? `-${formatVND(totalPayable)}` : formatVND(0)}
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-rose-400/15 text-rose-300 flex items-center justify-center shrink-0">
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </div>
          </div>
        </div>

        {/* Groups Balance Quick List */}
        <Card className="lg:col-span-5 rounded-[24px] p-0 flex flex-col">
          <CardHeader className="px-4 sm:px-6 pt-5 pb-3 flex flex-row flex-wrap gap-2 items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              Số dư theo nhóm
            </CardTitle>
            <Link
              href="/groups"
              className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-0.5"
            >
              Tất cả ({groupBalances.length})
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="px-3 pb-4 flex-1">
            {sortedGroupBalances.length === 0 ? (
              <div className="text-center py-10 px-4 text-muted-foreground text-xs space-y-2">
                <p>Bạn chưa tham gia nhóm chi tiêu nào.</p>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/groups/new">Tạo nhóm đầu tiên</Link>
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border/50 max-h-[240px] overflow-y-auto px-2">
                {sortedGroupBalances.slice(0, 6).map((item) => {
                  const isPos = item.balance > 0.01;
                  const isNeg = item.balance < -0.01;
                  return (
                    <Link
                      key={item.groupId}
                      href={`/groups/${item.groupId}`}
                      className="flex items-center justify-between gap-3 py-3 px-2 rounded-xl hover:bg-muted/60 transition-colors group"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                          {item.groupName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {isPos
                            ? "Bạn được nhận"
                            : isNeg
                            ? "Bạn cần trả"
                            : "Đã thanh toán xong"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`text-sm font-semibold tnum ${
                            isPos
                              ? "text-positive"
                              : isNeg
                              ? "text-negative"
                              : "text-muted-foreground"
                          }`}
                        >
                          {isPos
                            ? `+${formatVND(item.balance)}`
                            : isNeg
                            ? `-${formatVND(Math.abs(item.balance))}`
                            : "0 đ"}
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-foreground transition-colors" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Personal Spending Analytics Section */}
      <section className="space-y-5 animate-enter stagger-2">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Phân tích chi tiêu cá nhân
            </h2>
            <p className="text-xs text-muted-foreground">
              Thống kê phần chi của bạn trong {daysDiff} ngày được chọn
            </p>
          </div>
          <DashboardFilters from={formattedFrom} to={formattedTo} />
        </div>

        {/* Unified 3-Metric Strip (No loud gradient cards) */}
        <Card className="p-0 overflow-hidden">
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border/70">
            <div className="p-4 lg:p-6 space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Tổng chi tiêu cá nhân</p>
              <p className="text-xl lg:text-2xl font-bold tracking-tight text-foreground tnum">
                {formatVND(totalSpending)}
              </p>
              <p className="text-[11px] text-muted-foreground">Phần chia của bạn trong kỳ lọc</p>
            </div>
            <div className="p-4 lg:p-6 space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Trung bình mỗi ngày</p>
              <p className="text-xl lg:text-2xl font-bold tracking-tight text-foreground tnum">
                {formatVND(dailyAverage)}
              </p>
              <p className="text-[11px] text-muted-foreground">Tính trên {daysDiff} ngày</p>
            </div>
            <div className="p-4 lg:p-6 space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Số hóa đơn tham gia</p>
              <p className="text-xl lg:text-2xl font-bold tracking-tight text-foreground tnum">
                {transactionCount}
              </p>
              <p className="text-[11px] text-muted-foreground">Giao dịch đã được duyệt</p>
            </div>
          </div>
        </Card>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <Card className="lg:col-span-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                Xu hướng chi tiêu
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SpendingChart data={chartData} />
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Layers className="h-4 w-4 text-muted-foreground" />
                Cơ cấu theo danh mục
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              <SpendingDonutChart data={spendingByCategory} />
            </CardContent>
          </Card>
        </div>

        {/* Group Spending Breakdown + Grouped Transaction History */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                Chi tiêu theo nhóm
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {spendingByGroup.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground text-xs">
                  Chưa có dữ liệu chi tiêu trong khoảng thời gian này
                </div>
              ) : (
                spendingByGroup.map((item) => (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium text-foreground truncate">{item.name}</span>
                      <span className="font-semibold text-muted-foreground shrink-0 tnum">
                        {formatVND(item.amount)} · {item.percentage.toFixed(0)}%
                      </span>
                    </div>
                    <Progress value={item.percentage} className="h-1.5">
                      <ProgressTrack>
                        <ProgressIndicator className="bg-primary rounded-full" />
                      </ProgressTrack>
                    </Progress>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader className="pb-2 flex flex-row flex-wrap gap-2 items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Receipt className="h-4 w-4 text-muted-foreground" />
                Giao dịch gần đây
              </CardTitle>
              <Badge variant="secondary" className="text-xs font-medium tnum">
                {expenses.length} hóa đơn
              </Badge>
            </CardHeader>
            <CardContent>
              {expenses.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Inbox className="h-9 w-9 mx-auto mb-2.5 opacity-30" />
                  <p className="text-sm">Không có giao dịch nào trong khoảng thời gian này</p>
                </div>
              ) : (
                <div className="max-h-[380px] overflow-y-auto divide-y divide-border/60 -mx-2 px-2">
                  {expenses.map((exp) => {
                    const myShare = exp.splits[0]?.amount ?? 0;
                    const catIcon = exp.categoryRel?.icon ?? "📦";
                    const catName = exp.categoryRel?.name ?? exp.category ?? "Khác";
                    const isPaidByMe = exp.paidById === userId;

                    return (
                      <Link
                        key={exp.id}
                        href={`/groups/${exp.groupId}`}
                        className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 sm:flex sm:gap-3.5 py-3 px-2 rounded-xl hover:bg-muted/50 transition-colors"
                      >
                        <div className="w-10 h-10 rounded-2xl bg-muted/80 flex items-center justify-center text-base shrink-0">
                          {catIcon}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {exp.title}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5 text-xs text-muted-foreground flex-wrap">
                            <span className="truncate max-w-[130px] font-medium text-foreground/75">
                              {exp.group.name}
                            </span>
                            <span>·</span>
                            <span className="truncate">{catName}</span>
                            <span>·</span>
                            <span>
                              {isPaidByMe ? (
                                <span className="text-positive font-medium">Bạn trả</span>
                              ) : (
                                <span>{exp.paidBy.displayName} trả</span>
                              )}
                            </span>
                            <span>·</span>
                            <span className="tnum">{formatDate(exp.date)}</span>
                          </div>
                        </div>

                        <div className="max-sm:col-start-2 max-sm:flex max-sm:flex-wrap max-sm:items-baseline max-sm:gap-x-2 sm:shrink-0 sm:text-right">
                          <p className="text-sm font-semibold text-foreground tnum">
                            {formatVND(myShare)}
                          </p>
                          <p className="text-[11px] text-muted-foreground tnum">
                            Tổng {formatVND(exp.amount)}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
