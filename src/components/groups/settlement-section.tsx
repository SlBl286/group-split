"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatVND, formatDate, getInitials } from "@/lib/utils/format";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Check,
  Calendar,
  ArrowLeft,
  ChevronDown,
  FileText,
} from "lucide-react";
import type { DebtEntry } from "@/lib/debt-calculator";
import { DebtBreakdownDialog } from "./debt-breakdown-dialog";

interface Settlement {
  id: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amount: number;
  isConfirmed: boolean;
  createdAt: string;
  note: string | null;
}

interface Member {
  userId: string;
  user: {
    id: string;
    displayName: string;
    bankName: string | null;
    accountNumber: string | null;
    accountName: string | null;
    sepayWebhookSecret: string | null;
    avatar: string | null;
  };
}

interface SettlementSectionProps {
  debts: DebtEntry[];
  groupId: string;
  currentUserId: string;
  owner: {
    id: string;
    displayName: string;
    bankName: string | null;
    accountNumber: string | null;
    accountName: string | null;
  };
  members: Member[];
  settlements: Settlement[];
  expenses: Array<{
    id: string;
    title: string;
    amount: number;
    paidById: string;
    date: string;
    splits: Array<{
      userId: string;
      amount: number;
    }>;
    category: string;
  }>;
  fundManagerId: string | null;
  fundAllocations: Array<{
    id: string;
    amount: number;
    note: string | null;
    date: string;
    fromUserId: string;
    fromUserName: string;
    toUserId: string;
    toUserName: string;
  }>;
}

export function SettlementSection({
  debts,
  groupId,
  currentUserId,
  owner,
  members,
  settlements,
  expenses,
  fundManagerId,
  fundAllocations,
}: SettlementSectionProps) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedMemberId, setSelectedMemberId] = useState<string>("all");
  const [breakdownDebt, setBreakdownDebt] = useState<DebtEntry | null>(null);

  const visibleSettlements = (settlements || []).filter(
    (s) => !(s?.note?.startsWith("[QR_PENDING]") && !s?.isConfirmed)
  );

  const filteredSettlements = visibleSettlements.filter((s) => {
    if (!s) return false;
    if (
      selectedMemberId !== "all" &&
      s.fromUserId !== selectedMemberId &&
      s.toUserId !== selectedMemberId
    ) {
      return false;
    }
    const sTime = new Date(s.createdAt).getTime();
    if (dateRange?.from) {
      const fromTime = new Date(dateRange.from).setHours(0, 0, 0, 0);
      if (sTime < fromTime) return false;
    }
    if (dateRange?.to) {
      const toTime = new Date(dateRange.to).setHours(23, 59, 59, 999);
      if (sTime > toTime) return false;
    }
    return true;
  });

  const sortedSettlements = [...filteredSettlements].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const itemsPerPage = 10;
  const totalPages = Math.ceil(sortedSettlements.length / itemsPerPage);
  const paginatedSettlements = sortedSettlements.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const groupSettlementsByMonth = (list: Settlement[]) => {
    const groups: Record<string, Settlement[]> = {};
    for (const s of list) {
      if (!s) continue;
      const d = new Date(s.createdAt);
      const monthStr = isNaN(d.getTime())
        ? "Khác"
        : `Tháng ${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
      if (!groups[monthStr]) {
        groups[monthStr] = [];
      }
      groups[monthStr].push(s);
    }
    return groups;
  };

  const groupedSettlements = groupSettlementsByMonth(paginatedSettlements);
  const otherDebts = (debts || []).filter((d) => d && d.fromUserId !== currentUserId);

  const selectedMemberName =
    selectedMemberId !== "all"
      ? (members || []).find((m) => m?.userId === selectedMemberId)?.user?.displayName || null
      : null;

  async function confirmSettlement(settlementId: string) {
    setLoadingId(settlementId);
    const res = await fetch(`/api/settlements/${settlementId}/confirm`, {
      method: "PATCH",
    });
    setLoadingId(null);

    if (res.ok) {
      toast.success("Đã xác nhận nhận tiền!");
      router.refresh();
    } else {
      toast.error("Có lỗi xảy ra");
    }
  }

  async function rejectSettlement(settlementId: string) {
    setLoadingId(settlementId);
    try {
      const res = await fetch(`/api/settlements/${settlementId}`, {
        method: "DELETE",
      });
      setLoadingId(null);

      if (res.ok) {
        toast.success("Đã từ chối yêu cầu thanh toán!");
        router.refresh();
      } else {
        const data = await res.json();
        toast.error(data.error || "Có lỗi xảy ra");
      }
    } catch {
      setLoadingId(null);
      toast.error("Lỗi kết nối máy chủ");
    }
  }

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <Card className="p-0">
        <CardContent className="p-4 flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
          <div className="space-y-0.5">
            <h4 className="font-semibold text-sm flex items-center gap-1.5 text-foreground">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              Lọc lịch sử thanh toán
            </h4>
            <p className="text-xs text-muted-foreground">
              Theo thành viên hoặc khoảng thời gian
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto items-stretch sm:items-center">
            <div className="w-full sm:w-[185px] shrink-0">
              <Popover>
                <PopoverTrigger
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "w-full sm:w-[185px] justify-between text-left font-normal h-9 text-xs select-none cursor-pointer"
                  )}
                >
                  <span className="truncate">{selectedMemberName || "Tất cả thành viên"}</span>
                  <ChevronDown className="h-4 w-4 opacity-50 shrink-0" />
                </PopoverTrigger>
                <PopoverContent
                  className="w-[185px] p-1 z-50 bg-popover border border-border shadow-lg rounded-xl"
                  align="start"
                >
                  <div className="flex flex-col gap-0.5">
                    <button
                      onClick={() => {
                        setSelectedMemberId("all");
                        setCurrentPage(1);
                      }}
                      className={cn(
                        "flex items-center justify-between text-xs px-2.5 py-2 rounded-lg hover:bg-muted text-left transition-colors cursor-pointer w-full",
                        selectedMemberId === "all" && "bg-primary/10 text-primary font-semibold"
                      )}
                    >
                      <span>Tất cả thành viên</span>
                      {selectedMemberId === "all" && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                    {members.map((m) => (
                      <button
                        key={m.userId}
                        onClick={() => {
                          setSelectedMemberId(m.userId);
                          setCurrentPage(1);
                        }}
                        className={cn(
                          "flex items-center justify-between text-xs px-2.5 py-2 rounded-lg hover:bg-muted text-left transition-colors cursor-pointer w-full",
                          selectedMemberId === m.userId && "bg-primary/10 text-primary font-semibold"
                        )}
                      >
                        <span className="truncate pr-2">{m.user.displayName}</span>
                        {selectedMemberId === m.userId && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            <DateRangePicker
              value={dateRange}
              onChange={(range) => {
                setDateRange(range);
                setCurrentPage(1);
              }}
              placeholder="Chọn khoảng ngày"
            />

            {(dateRange || selectedMemberId !== "all") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDateRange(undefined);
                  setSelectedMemberId("all");
                  setCurrentPage(1);
                }}
                className="text-xs text-destructive hover:bg-destructive/10 shrink-0 self-start sm:self-auto"
              >
                Xóa lọc
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Pending debts among other members */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-border/60 flex items-center justify-between">
          <h3 className="font-semibold text-sm text-foreground">Các khoản cần thanh toán trong nhóm</h3>
          <Badge variant="secondary" className="text-xs font-medium tnum">
            {otherDebts.length} khoản
          </Badge>
        </div>
        <CardContent className="p-0">
          {otherDebts.length === 0 ? (
            <div className="text-center py-10 px-4">
              <CheckCircle2 className="h-9 w-9 mx-auto mb-2 text-positive opacity-60" />
              <p className="text-sm font-medium text-foreground">Mọi người đã hạch toán sạch</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Hiện không còn khoản nợ chéo nào giữa các thành viên khác.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {otherDebts.map((debt) => {
                const key = `${debt.fromUserId}-${debt.toUserId}`;
                const hasPending = visibleSettlements.some(
                  (s) =>
                    s.fromUserId === debt.fromUserId &&
                    s.toUserId === debt.toUserId &&
                    !s.isConfirmed
                );
                const fromMember = members.find((m) => m.userId === debt.fromUserId);
                const toMember = members.find((m) => m.userId === debt.toUserId);

                return (
                  <div
                    key={key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-muted/35 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <Avatar className="h-8 w-8 shrink-0 border border-border/70">
                        {fromMember?.user.avatar && (
                          <AvatarImage
                            src={fromMember.user.avatar}
                            alt={debt.fromUserName}
                            className="object-cover"
                          />
                        )}
                        <AvatarFallback className="text-xs font-semibold">
                          {getInitials(debt.fromUserName)}
                        </AvatarFallback>
                      </Avatar>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <Avatar className="h-8 w-8 shrink-0 border border-border/70">
                        {toMember?.user.avatar && (
                          <AvatarImage
                            src={toMember.user.avatar}
                            alt={debt.toUserName}
                            className="object-cover"
                          />
                        )}
                        <AvatarFallback className="text-xs font-semibold">
                          {getInitials(debt.toUserName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          <span
                            className={
                              debt.fromUserId === currentUserId
                                ? "text-primary font-semibold"
                                : "font-semibold text-foreground"
                            }
                          >
                            {debt.fromUserId === currentUserId ? "Bạn" : debt.fromUserName}
                          </span>
                          <span className="text-muted-foreground mx-1.5">→</span>
                          <span
                            className={
                              debt.toUserId === currentUserId
                                ? "text-primary font-semibold"
                                : "font-semibold text-foreground"
                            }
                          >
                            {debt.toUserId === currentUserId ? "Bạn" : debt.toUserName}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground">Cần chuyển khoản</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-end items-center gap-2.5 self-end sm:self-center shrink-0">
                      <span className="text-sm font-bold text-foreground tnum">
                        {formatVND(debt.amount)}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setBreakdownDebt(debt)}
                        className="h-8 px-2.5 text-xs gap-1"
                        title="Xem chi tiết các hóa đơn cấu thành khoản nợ"
                      >
                        <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                        Chi tiết
                      </Button>
                      {hasPending && (
                        <Badge
                          variant="secondary"
                          className="gap-1 font-semibold text-xs bg-pending/15 text-pending dark:text-pending border-none h-8 px-2.5"
                        >
                          <Clock className="h-3.5 w-3.5" />
                          Chờ duyệt
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Settlement History */}
      {filteredSettlements.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-semibold text-sm text-foreground">Lịch sử thanh toán</h3>
            <span className="text-xs text-muted-foreground tnum">
              {filteredSettlements.length} giao dịch
            </span>
          </div>

          {Object.entries(groupedSettlements).map(([monthHeader, list]) => (
            <div key={monthHeader} className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
                {monthHeader}
              </p>
              <Card className="p-0 overflow-hidden">
                <div className="divide-y divide-border/60">
                  {list.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-muted/35 transition-colors"
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div
                          className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            s.isConfirmed
                              ? "bg-positive/12 text-positive"
                              : "bg-pending/15 text-pending dark:text-pending"
                          }`}
                        >
                          {s.isConfirmed ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Clock className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            <span
                              className={
                                s.fromUserId === currentUserId
                                  ? "text-primary font-semibold"
                                  : "font-semibold"
                              }
                            >
                              {s.fromUserId === currentUserId
                                ? "Bạn"
                                : (s as any).fromUser?.displayName || s.fromUserName || "Thành viên"}
                            </span>
                            <span className="text-muted-foreground mx-1.5">→</span>
                            <span
                              className={
                                s.toUserId === currentUserId
                                  ? "text-primary font-semibold"
                                  : "font-semibold"
                              }
                            >
                              {s.toUserId === currentUserId
                                ? "Bạn"
                                : (s as any).toUser?.displayName || s.toUserName || "Thành viên"}
                            </span>
                          </p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                            <span className="tnum">{formatDate(s.createdAt)}</span>
                            {s.note && (
                              <>
                                <span>·</span>
                                <span className="truncate">
                                  {s.note.replace(/^\[QR_PENDING\]\s*/, "")}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-end items-center gap-2.5 self-end sm:self-center shrink-0">
                        <span className="text-sm font-bold text-foreground tnum">
                          {formatVND(s.amount)}
                        </span>

                        {!s.isConfirmed && s.toUserId === currentUserId && (
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              onClick={() => confirmSettlement(s.id)}
                              disabled={loadingId === s.id}
                              className="h-8 px-3 text-xs font-semibold bg-positive hover:bg-positive/90 text-white"
                            >
                              {loadingId === s.id && (
                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                              )}
                              Đã nhận
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => rejectSettlement(s.id)}
                              disabled={loadingId === s.id}
                              className="h-8 px-2.5 text-xs font-medium text-negative hover:bg-negative/10 border-negative/25"
                            >
                              Chưa nhận
                            </Button>
                          </div>
                        )}

                        {s.isConfirmed && (
                          <Badge
                            variant="secondary"
                            className="text-xs font-medium bg-positive/12 text-positive border-none"
                          >
                            Đã xác nhận
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          ))}

          {totalPages > 1 && (
            <div className="flex flex-wrap gap-2 items-center justify-between pt-2 px-1">
              <span className="text-xs text-muted-foreground tnum">
                Trang {currentPage} / {totalPages}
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

      {visibleSettlements.length > 0 && filteredSettlements.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground text-sm">
            Không tìm thấy lịch sử thanh toán khớp với bộ lọc.
          </CardContent>
        </Card>
      )}

      <DebtBreakdownDialog
        debt={breakdownDebt}
        onClose={() => setBreakdownDebt(null)}
        ownerId={owner.id}
        members={members}
        expenses={expenses as any}
        settlements={settlements as any}
        fundAllocations={fundAllocations as any}
      />
    </div>
  );
}
