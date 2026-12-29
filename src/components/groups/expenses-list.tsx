"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { ExpenseApproveButton } from "./expense-approve-button";
import { formatVND, formatDate } from "@/lib/utils/format";
import {
  Receipt,
  Calendar,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
  Pencil,
} from "lucide-react";
import Link from "next/link";
import { ExpenseDeleteButton } from "./expense-delete-button";

interface Settlement {
  id: string;
  amount: number;
  isConfirmed: boolean;
  createdAt: string | Date;
  fromUserId: string;
  toUserId: string;
}

interface Split {
  id: string;
  amount: number;
  shares?: number;
  isPaid: boolean;
  userId?: string;
  user: {
    id?: string;
    displayName: string;
  };
}

interface Expense {
  id: string;
  title: string;
  amount: number;
  splitType: string;
  status: string;
  date: string;
  fundingSource?: string;
  createdAt?: string | Date;
  createdById?: string;
  paidById?: string;
  category: string;
  categoryIcon?: string;
  paidBy: {
    id?: string;
    displayName: string;
  };
  splits: Split[];
}

interface ExpensesListProps {
  expenses: Expense[];
  settlements?: Settlement[];
  isOwner: boolean;
  groupId: string;
  currentUserId: string;
  currentUserName: string;
}

const categoryEmojis: Record<string, string> = {
  "Ăn uống": "🍽️",
  "Di chuyển": "🚗",
  "Mua sắm": "🛒",
  "Giải trí": "🎉",
  "Sinh hoạt": "🏠",
  "Khác": "📦",
};

const statusIcon = {
  APPROVED: <CheckCircle2 className="h-3.5 w-3.5 text-positive" />,
  PENDING: <Clock className="h-3.5 w-3.5 text-pending" />,
  REJECTED: <XCircle className="h-3.5 w-3.5 text-negative" />,
};

const statusLabel = {
  APPROVED: "Đã duyệt",
  PENDING: "Chờ duyệt",
  REJECTED: "Từ chối",
};

export function ExpensesList({
  expenses,
  settlements,
  isOwner,
  groupId,
  currentUserId,
  currentUserName,
}: ExpensesListProps) {
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);

  const isExpenseLocked = (expense: Expense) => {
    if (!settlements || settlements.length === 0) return false;
    const payerId = expense.paidById || (expense.paidBy as any)?.id;
    if (!payerId) return false;

    const debtorIds = expense.splits
      .map((s) => s.userId || (s as any).user?.id)
      .filter((id) => id && id !== payerId);

    if (debtorIds.length === 0) return false;

    const expenseCreatedTime = new Date(expense.createdAt || expense.date).getTime();

    return settlements.some((s) => {
      if (!s.isConfirmed) return false;
      const sTime = new Date(s.createdAt).getTime();
      if (sTime < expenseCreatedTime) return false;
      return (
        (s.fromUserId === payerId && debtorIds.includes(s.toUserId)) ||
        (s.toUserId === payerId && debtorIds.includes(s.fromUserId))
      );
    });
  };

  const canEditExpense = (expense: Expense) => {
    const isLocked = isExpenseLocked(expense);
    const canUser = expense.createdById === currentUserId || isOwner;
    return !isLocked && canUser;
  };

  const canDeleteExpense = (expense: Expense) => {
    const isLocked = isExpenseLocked(expense);
    return !isLocked && isOwner;
  };

  const filteredExpenses = expenses.filter((e) => {
    const eTime = new Date(e.date).getTime();
    if (dateRange?.from) {
      const fromTime = new Date(dateRange.from).setHours(0, 0, 0, 0);
      if (eTime < fromTime) return false;
    }
    if (dateRange?.to) {
      const toTime = new Date(dateRange.to).setHours(23, 59, 59, 999);
      if (eTime > toTime) return false;
    }
    return true;
  });

  const pendingExpenses = filteredExpenses.filter((e) => e.status === "PENDING");
  const processedExpenses = filteredExpenses.filter((e) => e.status !== "PENDING");

  const sortedExpenses = [...processedExpenses].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const itemsPerPage = 10;
  const totalPages = Math.ceil(sortedExpenses.length / itemsPerPage);
  const paginatedExpenses = sortedExpenses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleDateRangeChange = (range: DateRange | undefined) => {
    setDateRange(range);
    setCurrentPage(1);
  };

  const groupExpensesByMonth = (list: Expense[]) => {
    const groups: Record<string, Expense[]> = {};
    for (const exp of list) {
      const d = new Date(exp.date);
      const monthStr = `Tháng ${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
      if (!groups[monthStr]) {
        groups[monthStr] = [];
      }
      groups[monthStr].push(exp);
    }
    return groups;
  };

  const groupedExpenses = groupExpensesByMonth(paginatedExpenses);

  const renderExpenseRow = (expense: Expense, isPendingSection = false) => {
    const icon = expense.categoryIcon || categoryEmojis[expense.category] || "📦";
    const isPaidByMe = expense.paidBy.displayName === currentUserName;

    return (
      <div
        key={expense.id}
        className="flex items-start gap-3.5 px-4 sm:px-5 py-4 hover:bg-muted/35 transition-colors"
      >
        {/* Category Icon */}
        <div className="w-10 h-10 rounded-2xl bg-muted/80 flex items-center justify-center text-base shrink-0 mt-0.5">
          {icon}
        </div>

        {/* Main Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-semibold text-sm text-foreground">{expense.title}</h4>
                {expense.fundingSource === "FUND" && (
                  <Badge
                    variant="secondary"
                    className="text-[11px] bg-pending/15 text-amber-700 dark:text-amber-300 border-none font-semibold"
                  >
                    Quỹ nhóm
                  </Badge>
                )}
                <span className="text-[11px] text-muted-foreground">
                  {expense.splitType === "EQUAL" ? "Chia đều" : "Chia riêng"}
                </span>
              </div>

              <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground flex-wrap">
                <span>
                  {isPaidByMe ? (
                    <span className="font-semibold text-primary">Bạn trả</span>
                  ) : (
                    <span>
                      <span className="font-medium text-foreground/85">{expense.paidBy.displayName}</span> trả
                    </span>
                  )}
                </span>
                <span>·</span>
                <span>{expense.category}</span>
                <span>·</span>
                <span className="tnum">{formatDate(expense.date)}</span>
                {!isPendingSection && expense.status !== "APPROVED" && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      {statusIcon[expense.status as keyof typeof statusIcon]}
                      {statusLabel[expense.status as keyof typeof statusLabel]}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Amount + Actions */}
            <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
              <p
                className={cn(
                  "font-bold text-base tnum",
                  isPendingSection ? "text-amber-700 dark:text-amber-300" : "text-foreground"
                )}
              >
                {formatVND(expense.amount)}
              </p>
              <div className="flex items-center gap-1">
                {canEditExpense(expense) && (
                  <Link
                    href={`/groups/${groupId}/expenses/${expense.id}/edit`}
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "xs" }),
                      "text-muted-foreground hover:text-foreground gap-1 cursor-pointer"
                    )}
                  >
                    <Pencil className="h-3 w-3" />
                    Sửa
                  </Link>
                )}
                {canDeleteExpense(expense) && (
                  <ExpenseDeleteButton
                    expenseId={expense.id}
                    expenseTitle={expense.title}
                    amount={expense.amount}
                  />
                )}
                {isOwner && expense.status === "PENDING" && (
                  <ExpenseApproveButton expenseId={expense.id} />
                )}
              </div>
            </div>
          </div>

          {/* Participant split pills */}
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {expense.splits.map((split) => {
              const isCurrentUser = split.user.displayName === currentUserName;
              const sharesLabel = split.shares && split.shares !== 1 ? ` ×${split.shares}` : "";
              return (
                <span
                  key={split.id}
                  className={cn(
                    "inline-flex items-center text-[11px] px-2.5 py-0.5 rounded-full font-medium tnum",
                    isCurrentUser
                      ? "bg-primary/10 text-primary"
                      : split.isPaid
                      ? "bg-positive/10 text-positive"
                      : "bg-muted/80 text-muted-foreground"
                  )}
                >
                  {isCurrentUser ? "Bạn" : split.user.displayName}
                  {sharesLabel}: {formatVND(split.amount)}
                  {split.isPaid && " ✓"}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Date range filter */}
      <Card className="p-0">
        <CardContent className="p-4 flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
          <div className="space-y-0.5">
            <h4 className="font-semibold text-sm flex items-center gap-1.5 text-foreground">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              Lọc theo thời gian
            </h4>
            <p className="text-xs text-muted-foreground">
              Hiển thị {filteredExpenses.length} hóa đơn của nhóm
            </p>
          </div>
          <div className="w-full md:w-auto flex items-stretch md:items-center justify-start md:justify-end">
            <DateRangePicker
              value={dateRange}
              onChange={handleDateRangeChange}
              placeholder="Chọn khoảng ngày"
            />
          </div>
        </CardContent>
      </Card>

      {/* Pending approval expenses */}
      {pendingExpenses.length > 0 && (
        <Card className="p-0 overflow-hidden border-amber-500/35 bg-amber-500/[0.03]">
          <div className="px-5 py-3.5 border-b border-amber-500/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h3 className="font-semibold text-sm text-amber-900 dark:text-amber-200">
                Hóa đơn chờ duyệt ({pendingExpenses.length})
              </h3>
            </div>
            {isOwner && (
              <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-none text-xs font-semibold">
                Cần trưởng nhóm duyệt
              </Badge>
            )}
          </div>
          <div className="divide-y divide-amber-500/15 bg-card/70">
            {pendingExpenses.map((expense) => renderExpenseRow(expense, true))}
          </div>
        </Card>
      )}

      {/* Processed expenses grouped by month */}
      {filteredExpenses.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-14 text-center">
            <Receipt className="h-9 w-9 mx-auto mb-2.5 text-muted-foreground/35" />
            <p className="text-sm font-medium text-foreground">Chưa có hóa đơn nào</p>
            <p className="text-xs text-muted-foreground mt-1">
              Không tìm thấy hóa đơn khớp với khoảng thời gian đang chọn.
            </p>
          </CardContent>
        </Card>
      ) : processedExpenses.length === 0 && pendingExpenses.length > 0 ? (
        <p className="text-xs text-center text-muted-foreground py-4">
          Tất cả hóa đơn hiện tại đang chờ duyệt ở mục phía trên.
        </p>
      ) : (
        <div className="space-y-5">
          {Object.entries(groupedExpenses).map(([monthHeader, list]) => (
            <div key={monthHeader} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {monthHeader}
                </p>
                <span className="text-xs text-muted-foreground tnum">
                  {list.length} hóa đơn
                </span>
              </div>

              <Card className="p-0 overflow-hidden">
                <div className="divide-y divide-border/60">
                  {list.map((expense) => renderExpenseRow(expense, false))}
                </div>
              </Card>
            </div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 px-1">
              <span className="text-xs text-muted-foreground tnum">
                Trang {currentPage} / {totalPages} ({processedExpenses.length} hóa đơn)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="gap-1 text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Trước
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="gap-1 text-xs"
                >
                  Sau
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
