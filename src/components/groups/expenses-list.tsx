"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ExpenseApproveButton } from "./expense-approve-button";
import { formatVND, formatDate, getInitials } from "@/lib/utils/format";
import {
  Receipt,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
  Check,
  Users,
} from "lucide-react";
import { ExpenseDeleteButton } from "./expense-delete-button";
import { CategoryIcon } from "@/lib/category-icon";
import { QuickAddExpense } from "@/components/expenses/quick-add-expense";
import { EditExpenseDialog } from "@/components/expenses/edit-expense-dialog";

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
  categoryId?: string | null;
  description?: string | null;
  categoryRel?: { icon?: string | null; name?: string | null } | null;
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
  members?: { userId: string; displayName: string }[];
}

const categoryEmojis: Record<string, string> = {
  "Ăn uống": "🍽️",
  "Di chuyển": "🚗",
  "Lưu trú": "🏨",
  "Vui chơi": "🎡",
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

// Màu nền icon + pill theo danh mục — tông đất (xanh rêu/nâu/mustard/terracotta), hợp theme, vẫn phân biệt được
const CATEGORY_TINTS = [
  { tile: "bg-orange-100 dark:bg-orange-500/15", pill: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300" },
  { tile: "bg-teal-100 dark:bg-teal-500/15", pill: "bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300" },
  { tile: "bg-amber-100 dark:bg-amber-500/15", pill: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" },
  { tile: "bg-green-100 dark:bg-green-500/15", pill: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300" },
  { tile: "bg-lime-100 dark:bg-lime-500/15", pill: "bg-lime-100 text-lime-800 dark:bg-lime-500/15 dark:text-lime-300" },
  { tile: "bg-stone-200 dark:bg-stone-500/15", pill: "bg-stone-200 text-stone-700 dark:bg-stone-500/15 dark:text-stone-300" },
  { tile: "bg-yellow-100 dark:bg-yellow-500/15", pill: "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300" },
  { tile: "bg-emerald-100 dark:bg-emerald-500/15", pill: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" },
];
const CATEGORY_OVERRIDE: Record<string, number> = {
  "Ăn uống": 0,
  "Di chuyển": 1,
  "Vui chơi": 2,
  "Lưu trú": 3,
  "Giải trí": 4,
  "Khác": 5,
  "Sinh hoạt": 6,
  "Mua sắm": 7,
};
function categoryStyle(cat: string) {
  if (cat in CATEGORY_OVERRIDE) return CATEGORY_TINTS[CATEGORY_OVERRIDE[cat]];
  let h = 0;
  for (let i = 0; i < cat.length; i++) h = (h * 31 + cat.charCodeAt(i)) >>> 0;
  return CATEGORY_TINTS[h % CATEGORY_TINTS.length];
}

export function ExpensesList({
  expenses,
  settlements,
  isOwner,
  groupId,
  currentUserId,
  currentUserName,
  members = [],
}: ExpensesListProps) {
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

  const filteredExpenses = expenses;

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
    const icon =
      expense.categoryRel?.icon ||
      expense.categoryIcon ||
      categoryEmojis[expense.category] ||
      "📦";
    const isPaidByMe = expense.paidBy.displayName === currentUserName;
    const shortName = (n: string) => n.trim().split(/\s+/).pop() || n;
    const splitAmounts = expense.splits.map((s) => s.amount);
    const splitsAllEqual =
      splitAmounts.length > 1 && splitAmounts.every((a) => a === splitAmounts[0]);
    const perPerson = splitAmounts[0] ?? 0;
    const catStyle = categoryStyle(expense.category);

    return (
      <div
        key={expense.id}
        className="rounded-2xl border border-border bg-card px-3 py-2.5 sm:px-3.5 sm:py-3 transition-all hover:shadow-sm"
      >
        <div className="flex items-start gap-2 sm:gap-3">
          {/* Icon danh mục (màu theo danh mục) */}
          <div
            className={cn(
              "size-9 sm:size-11 rounded-2xl flex items-center justify-center text-lg shrink-0",
              catStyle.tile
            )}
          >
            <CategoryIcon icon={icon} size={22} />
          </div>

          <div className="flex-1 min-w-0">
            {/* Hàng trên: tiêu đề + danh mục · số tiền */}
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-bold text-sm text-foreground wrap-anywhere">{expense.title}</h4>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                      catStyle.pill
                    )}
                  >
                    <CategoryIcon icon={icon} size={13} className="shrink-0" />
                    {expense.category}
                  </span>
                  {expense.fundingSource === "FUND" && (
                    <Badge
                      variant="secondary"
                      className="text-[11px] bg-pending/15 text-pending border-none font-semibold"
                    >
                      Quỹ nhóm
                    </Badge>
                  )}
                </div>

                {/* Meta: người trả + thời gian */}
                <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground flex-wrap">
                  <span>
                    <span className="font-semibold text-[#5a4428] dark:text-stone-200">
                      {isPaidByMe ? "Bạn" : expense.paidBy.displayName}
                    </span>{" "}
                    trả
                  </span>
                  <span className="inline-flex items-center gap-1 tnum">
                    <Clock className="h-3 w-3 opacity-70" />
                    {formatDate(expense.date)}
                  </span>
                  {!isPendingSection && expense.status !== "APPROVED" && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-pending/15 text-pending px-1.5 py-[2px] font-medium">
                      {statusIcon[expense.status as keyof typeof statusIcon]}
                      {statusLabel[expense.status as keyof typeof statusLabel]}
                    </span>
                  )}
                </div>
              </div>

              {/* Số tiền + /người */}
              <div className="flex flex-wrap items-baseline gap-x-2 sm:block sm:shrink-0 sm:text-right">
                <p
                  className={cn(
                    "font-extrabold text-base sm:text-lg tnum leading-tight",
                    isPendingSection ? "text-pending" : "text-foreground"
                  )}
                >
                  {formatVND(expense.amount)}
                </p>
                {splitsAllEqual && (
                  <p className="text-[11px] text-muted-foreground tnum mt-0.5">
                    {formatVND(perPerson)}/người
                  </p>
                )}
              </div>
            </div>

            {/* Hàng dưới: chia tiền · thao tác */}
            <div className="mt-2.5 pt-2.5 border-t border-border/60 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-x-2 gap-y-1 min-w-0 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground shrink-0">
                  <Users className="h-3.5 w-3.5" />
                  {expense.splitType === "EQUAL" ? "Chia đều" : "Chia riêng"}
                </span>
                <span className="h-3.5 w-px bg-border shrink-0" />
                {expense.splits.map((split) => {
                  const isCurrentUser = split.user.displayName === currentUserName;
                  const sharesLabel = split.shares && split.shares !== 1 ? ` ×${split.shares}` : "";
                  return (
                    <span
                      key={split.id}
                      className={cn(
                        "inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium tnum",
                        isCurrentUser
                          ? "bg-primary/10 text-primary"
                          : split.isPaid
                          ? "bg-positive/12 text-positive"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {isCurrentUser ? "Bạn" : shortName(split.user.displayName)}
                      {sharesLabel}
                      {!splitsAllEqual && `: ${formatVND(split.amount)}`}
                      {split.isPaid && <Check className="h-3 w-3" />}
                    </span>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 flex-wrap justify-end w-full sm:w-auto sm:shrink-0">
                {canEditExpense(expense) && (
                  <EditExpenseDialog
                    groupId={groupId}
                    currentUserId={currentUserId}
                    members={members}
                    initialExpense={{
                      id: expense.id,
                      title: expense.title,
                      description: expense.description ?? null,
                      amount: expense.amount,
                      splitType: (expense.splitType as "EQUAL" | "CUSTOM") || "EQUAL",
                      date: expense.date,
                      category: expense.category,
                      categoryId: expense.categoryId ?? null,
                      paidById: expense.paidById || expense.paidBy.id || "",
                      fundingSource: expense.fundingSource,
                      createdAt: expense.createdAt ?? expense.date,
                      splits: expense.splits.map((s) => ({
                        id: s.id,
                        userId: s.userId || s.user.id || "",
                        amount: s.amount,
                        shares: s.shares,
                      })),
                    }}
                  />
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
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Nhập nhanh hóa đơn bằng chuỗi */}
      <QuickAddExpense
        groupId={groupId}
        currentUserId={currentUserId}
        members={members}
        onAdded={() => setCurrentPage(1)}
      />

      {/* Pending approval expenses */}
      {pendingExpenses.length > 0 && (
        <Card className="p-0 overflow-hidden border-pending/50 border-l-[5px] border-l-pending bg-pending/[0.07] ring-1 ring-pending/20 shadow-md animate-enter">
          <div className="px-3 sm:px-5 py-2.5 bg-pending/10 border-b border-pending/25 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid place-items-center h-7 w-7 rounded-full bg-pending/25 text-pending shrink-0">
                <Clock className="h-4 w-4 animate-pulse" />
              </span>
              <h3 className="font-bold text-sm text-foreground">
                Hóa đơn chờ duyệt
                <span className="ml-1 text-pending">({pendingExpenses.length})</span>
              </h3>
            </div>
            {isOwner && (
              <Badge className="bg-pending text-pending-foreground border-none text-xs font-bold shadow-sm">
                Cần trưởng nhóm duyệt
              </Badge>
            )}
          </div>
          <div className="p-2.5 space-y-2">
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

              <div className="space-y-2">
                {list.map((expense) => renderExpenseRow(expense, false))}
              </div>
            </div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-wrap gap-2 items-center justify-between pt-2 px-1">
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
