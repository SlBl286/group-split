"use client";

import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatVND, formatDate } from "@/lib/utils/format";
import {
  Receipt,
  CreditCard,
  ArrowRightLeft,
  Calculator,
  FileText,
  CheckCircle2,
  Coins,
  Clock,
  Wallet,
  ListTree,
  History,
  Info,
} from "lucide-react";
import {
  calculateMemberLedger,
  type DebtEntry,
  type LedgerExpenseInput,
  type LedgerSettlementInput,
  type LedgerFundAllocationInput,
  type LedgerItem,
} from "@/lib/debt-calculator";

interface DebtBreakdownDialogProps {
  debt: DebtEntry | null;
  onClose: () => void;
  ownerId?: string;
  members?: Array<{
    userId: string;
    user: {
      id: string;
      displayName: string;
    };
  }>;
  expenses?: LedgerExpenseInput[];
  settlements?: LedgerSettlementInput[];
  fundAllocations?: LedgerFundAllocationInput[];
}

export function DebtBreakdownDialog({
  debt,
  onClose,
  ownerId,
  members = [],
  expenses = [],
  settlements = [],
  fundAllocations = [],
}: DebtBreakdownDialogProps) {
  const [activeView, setActiveView] = useState<"CATEGORY" | "LEDGER">("CATEGORY");
  const [showAllHistory, setShowAllHistory] = useState(false);

  const memberNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members) {
      if (m?.userId && m?.user?.displayName) {
        map.set(m.userId, m.user.displayName);
      }
    }
    if (debt) {
      map.set(debt.fromUserId, debt.fromUserName);
      map.set(debt.toUserId, debt.toUserName);
    }
    return map;
  }, [members, debt]);

  const effectiveOwnerId = ownerId || debt?.toUserId || "";
  const subjectUserId = debt
    ? debt.fromUserId === effectiveOwnerId
      ? debt.toUserId
      : debt.fromUserId
    : "";
  const subjectUserName = debt
    ? debt.fromUserId === effectiveOwnerId
      ? debt.toUserName
      : debt.fromUserName
    : "";
  const ownerUserName = debt
    ? debt.fromUserId === effectiveOwnerId
      ? debt.fromUserName
      : debt.toUserName
    : "Trưởng nhóm";

  const isMemberOwesOwner = debt ? debt.fromUserId === subjectUserId : true;

  // Tính toàn bộ sổ cái của thành viên theo đúng công thức của calculateDebts
  const fullLedger = useMemo(() => {
    if (!debt || !subjectUserId) return null;
    return calculateMemberLedger(
      subjectUserId,
      effectiveOwnerId,
      expenses,
      settlements,
      fundAllocations,
      memberNameMap
    );
  }, [debt, subjectUserId, effectiveOwnerId, expenses, settlements, fundAllocations, memberNameMap]);

  // Tìm lần thanh toán đã xác nhận gần nhất có liên quan tới thành viên này
  const lastSettlement = useMemo(() => {
    if (!subjectUserId) return null;
    const confirmed = settlements
      .filter(
        (s) =>
          s.isConfirmed &&
          s.fromUserId !== s.toUserId &&
          (s.fromUserId === subjectUserId || s.toUserId === subjectUserId)
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return confirmed[0] || null;
  }, [settlements, subjectUserId]);

  const periodData = useMemo(() => {
    if (!fullLedger) return null;

    const cutoffTime = lastSettlement ? new Date(lastSettlement.createdAt).getTime() : 0;
    const useCutoff = !showAllHistory && cutoffTime > 0;

    let openingBalance = 0;
    let visibleItems: LedgerItem[] = fullLedger.items;

    if (useCutoff) {
      const beforeItems: LedgerItem[] = [];
      const afterItems: LedgerItem[] = [];
      for (const item of fullLedger.items) {
        if (item.timestamp <= cutoffTime) {
          beforeItems.push(item);
        } else {
          afterItems.push(item);
        }
      }
      openingBalance = beforeItems.reduce((sum, i) => sum + i.delta, 0);
      visibleItems = afterItems;
    }

    const consumedItems = visibleItems.filter((i) => i.type === "EXPENSE_CONSUMED");
    const paidForOthersItems = visibleItems.filter((i) => i.type === "EXPENSE_PAID_FOR_OTHERS");
    const paidForFundItems = visibleItems.filter((i) => i.type === "EXPENSE_PAID_FOR_FUND");
    const fundAllocationItems = visibleItems.filter((i) => i.type === "FUND_ALLOCATION");
    const settlementItems = visibleItems.filter((i) => i.type === "SETTLEMENT");

    const totalConsumed = consumedItems.reduce((sum, i) => sum + i.amount, 0);
    const totalPaidForOthers = paidForOthersItems.reduce((sum, i) => sum + i.amount, 0);
    const totalPaidForFund = paidForFundItems.reduce((sum, i) => sum + i.amount, 0);
    const netFundAllocation = fundAllocationItems.reduce((sum, i) => sum + i.delta, 0);
    const netSettlement = settlementItems.reduce((sum, i) => sum + i.delta, 0);

    const closingBalance =
      openingBalance +
      totalPaidForOthers +
      totalPaidForFund -
      totalConsumed +
      netFundAllocation +
      netSettlement;

    // Tính số dư lũy kế (running balance) cho chế độ Sổ cái thời gian
    const chronologicalAsc = [...visibleItems].sort((a, b) => a.timestamp - b.timestamp);
    let running = openingBalance;
    const ledgerRowsDesc = chronologicalAsc
      .map((item) => {
        running += item.delta;
        return {
          ...item,
          runningBalance: running,
        };
      })
      .reverse();

    return {
      useCutoff,
      openingBalance,
      visibleItems,
      consumedItems,
      paidForOthersItems,
      paidForFundItems,
      fundAllocationItems,
      settlementItems,
      totalConsumed,
      totalPaidForOthers,
      totalPaidForFund,
      netFundAllocation,
      netSettlement,
      closingBalance,
      ledgerRowsDesc,
    };
  }, [fullLedger, lastSettlement, showAllHistory]);

  if (!debt || !periodData) return null;

  const { fromUserName, toUserName, amount } = debt;
  const {
    useCutoff,
    openingBalance,
    consumedItems,
    paidForOthersItems,
    paidForFundItems,
    fundAllocationItems,
    settlementItems,
    totalConsumed,
    totalPaidForOthers,
    totalPaidForFund,
    netFundAllocation,
    netSettlement,
    closingBalance,
    ledgerRowsDesc,
  } = periodData;

  const roundedClosingAmount = Math.round(Math.abs(closingBalance));

  const formatSignedVND = (val: number) => {
    const rounded = Math.round(val);
    if (rounded === 0) return "0 ₫";
    if (rounded > 0) return `+${formatVND(rounded)}`;
    return `-${formatVND(Math.abs(rounded))}`;
  };

  return (
    <Dialog open={!!debt} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="p-5 pb-4 border-b bg-muted/20">
          <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider mb-1">
            <FileText className="h-4 w-4" />
            Bảng kê chi tiết hạch toán dư nợ
          </div>
          <DialogTitle className="text-lg font-bold flex items-center justify-between gap-2">
            <span className="truncate">
              {fromUserName} <span className="text-muted-foreground font-normal">➔</span> {toUserName}
            </span>
            <Badge
              variant={isMemberOwesOwner ? "destructive" : "default"}
              className={`text-sm font-extrabold px-3 py-1 shrink-0 ${
                !isMemberOwesOwner ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""
              }`}
            >
              {formatVND(amount)}
            </Badge>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground pt-1">
            {isMemberOwesOwner ? (
              <>
                Sổ hạch toán tổng hợp của <strong className="text-foreground">{subjectUserName}</strong> trong toàn nhóm (gom thanh toán về Trưởng nhóm <strong className="text-foreground">{ownerUserName}</strong>).
              </>
            ) : (
              <>
                Sổ hạch toán tổng hợp của <strong className="text-foreground">{subjectUserName}</strong> trong toàn nhóm (Trưởng nhóm <strong className="text-foreground">{ownerUserName}</strong> đại diện nhóm hoàn trả).
              </>
            )}
          </DialogDescription>

          {/* Period Filter Status Bar */}
          <div className="flex items-center justify-between bg-card border p-2 px-3 rounded-lg text-xs mt-3">
            <span className="flex items-center gap-1.5 font-medium text-foreground min-w-0">
              <Clock className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              {useCutoff && lastSettlement ? (
                <span className="truncate">
                  Phát sinh sau thanh toán gần nhất (<strong>{formatDate(new Date(lastSettlement.createdAt))}</strong>)
                </span>
              ) : (
                <span>Đang hiển thị toàn bộ lịch sử phát sinh</span>
              )}
            </span>
            {lastSettlement && (
              <button
                type="button"
                onClick={() => setShowAllHistory(!showAllHistory)}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer ml-2 shrink-0"
              >
                {showAllHistory ? "Xem từ lần trả gần nhất" : "Xem tất cả lịch sử"}
              </button>
            )}
          </div>

          {/* View Mode Toggle: Categorized vs Chronological Ledger */}
          <div className="flex p-1 bg-muted rounded-lg mt-3 gap-1">
            <button
              type="button"
              onClick={() => setActiveView("CATEGORY")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer select-none ${
                activeView === "CATEGORY"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ListTree className="h-3.5 w-3.5 text-primary" />
              Theo hạng mục
            </button>
            <button
              type="button"
              onClick={() => setActiveView("LEDGER")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer select-none ${
                activeView === "LEDGER"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <History className="h-3.5 w-3.5 text-blue-500" />
              Sổ cái thời gian ({ledgerRowsDesc.length})
            </button>
          </div>
        </DialogHeader>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 scrollbar-thin">
          {/* Summary Formula Card */}
          <Card className="bg-primary/5 dark:bg-primary/10 border-primary/20">
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-primary mb-1">
                <span className="flex items-center gap-1.5">
                  <Calculator className="h-4 w-4" />
                  Tổng hợp hạch toán của {subjectUserName}
                </span>
                <Badge variant="outline" className="text-[10px] font-normal">
                  {useCutoff ? "Kỳ hiện tại" : "Toàn bộ lịch sử"}
                </Badge>
              </div>

              <div className="space-y-1.5 text-xs">
                {/* Số dư kỳ trước mang sang (chỉ hiện khi đang cắt theo kỳ thanh toán gần nhất) */}
                {useCutoff && (
                  <div className="flex justify-between items-center pb-1 border-b border-border/50">
                    <span className="text-muted-foreground flex items-center gap-1">
                      Số dư kỳ trước mang sang:
                    </span>
                    <span
                      className={`font-semibold ${
                        Math.round(openingBalance) > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : Math.round(openingBalance) < 0
                          ? "text-rose-500"
                          : "text-muted-foreground"
                      }`}
                    >
                      {Math.round(openingBalance) === 0
                        ? "0 ₫ (Đã tất toán)"
                        : formatSignedVND(openingBalance)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">
                    • Phần tiêu dùng (từ HĐ người khác trả):
                  </span>
                  <span className="font-semibold text-rose-500">
                    {totalConsumed > 0 ? `-${formatVND(totalConsumed)}` : "0 ₫"}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">
                    • Tiền đã ứng trả hộ thành viên khác:
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {totalPaidForOthers > 0 ? `+${formatVND(totalPaidForOthers)}` : "0 ₫"}
                  </span>
                </div>

                {paidForFundItems.length > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">
                      • Tiền tự ứng chi hộ Quỹ nhóm:
                    </span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      +{formatVND(totalPaidForFund)}
                    </span>
                  </div>
                )}

                {fundAllocationItems.length > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">
                      • Cấp / phát tiền Quỹ nhóm:
                    </span>
                    <span className="font-semibold text-purple-600 dark:text-purple-400">
                      {formatSignedVND(netFundAllocation)}
                    </span>
                  </div>
                )}

                {settlementItems.length > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">
                      • Đã thanh toán / nhận bù nợ:
                    </span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">
                      {formatSignedVND(netSettlement)}
                    </span>
                  </div>
                )}

                <Separator className="my-2" />

                <div className="flex justify-between items-center font-bold text-sm">
                  <span>
                    {closingBalance < -0.01
                      ? `Chốt dư nợ cần trả cho ${ownerUserName}:`
                      : closingBalance > 0.01
                      ? `Chốt số tiền được nhận từ ${ownerUserName}:`
                      : "Đã thanh toán sòng phẳng (0 ₫)"}
                  </span>
                  {roundedClosingAmount > 0 && (
                    <span
                      className={
                        closingBalance < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }
                    >
                      {formatVND(roundedClosingAmount)}
                    </span>
                  )}
                </div>
              </div>

              {useCutoff && Math.round(openingBalance) !== 0 && (
                <div className="flex items-start gap-1.5 pt-1 text-[11px] text-muted-foreground">
                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
                  <span>
                    Kỳ trước còn dư {formatSignedVND(openingBalance)} (do thanh toán một phần hoặc có khoản phát sinh trước đó). Chọn &ldquo;Xem tất cả lịch sử&rdquo; để đối chiếu chi tiết.
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {activeView === "CATEGORY" ? (
            <div className="space-y-5">
              {/* Section 1: Phần tiêu dùng từ hóa đơn người khác trả */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wide">
                    <Receipt className="h-4 w-4 text-rose-500" />
                    1. Tham gia chia tiền ({consumedItems.length})
                  </h4>
                  <span className="text-xs font-semibold text-rose-500">
                    {totalConsumed > 0 ? `-${formatVND(totalConsumed)}` : "0 ₫"}
                  </span>
                </div>

                {consumedItems.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic bg-muted/40 p-3 rounded-lg text-center">
                    Không có khoản tham gia chia tiền nào trong kỳ này.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {consumedItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2.5 rounded-lg border bg-card text-xs hover:bg-accent/40 transition-colors"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-semibold text-foreground truncate">{item.title}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {formatDate(new Date(item.date))} • Do{" "}
                            <span className="font-medium text-foreground">{item.counterpartyName}</span> trả • Tổng HĐ:{" "}
                            {formatVND(item.totalExpenseAmount ?? 0)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-rose-500">-{formatVND(item.amount)}</p>
                          <span className="text-[10px] text-muted-foreground">Phần {subjectUserName}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 2: Hóa đơn thành viên tự ứng trả hộ người khác */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wide">
                    <CreditCard className="h-4 w-4 text-emerald-500" />
                    2. Ứng tiền trả hộ người khác ({paidForOthersItems.length})
                  </h4>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {totalPaidForOthers > 0 ? `+${formatVND(totalPaidForOthers)}` : "0 ₫"}
                  </span>
                </div>

                {paidForOthersItems.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic bg-muted/40 p-3 rounded-lg text-center">
                    Không có hóa đơn ứng trả hộ người khác nào trong kỳ này.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {paidForOthersItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2.5 rounded-lg border bg-card text-xs hover:bg-accent/40 transition-colors"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-semibold text-foreground truncate">{item.title}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {formatDate(new Date(item.date))} • Tổng HĐ: {formatVND(item.totalExpenseAmount ?? 0)}
                            {(item.ownSplitAmount ?? 0) > 0
                              ? ` • Phần bản thân: ${formatVND(item.ownSplitAmount ?? 0)}`
                              : ""}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-emerald-600 dark:text-emerald-400">
                            +{formatVND(item.amount)}
                          </p>
                          <span className="text-[10px] text-muted-foreground">
                            Trả hộ {item.otherCount} người
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 3: Chi hộ Quỹ nhóm (nếu có) */}
              {paidForFundItems.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wide">
                      <Wallet className="h-4 w-4 text-amber-500" />
                      Chi hộ Quỹ nhóm ({paidForFundItems.length})
                    </h4>
                    <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                      +{formatVND(totalPaidForFund)}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {paidForFundItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2.5 rounded-lg border bg-card text-xs hover:bg-accent/40 transition-colors"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-semibold text-foreground truncate">{item.title}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {formatDate(new Date(item.date))} • Nguồn: Quỹ nhóm (do {subjectUserName} chi ứng)
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-amber-600 dark:text-amber-400">
                            +{formatVND(item.amount)}
                          </p>
                          <span className="text-[10px] text-muted-foreground">Quỹ hoàn lại</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 4: Cấp / phát tiền quỹ (nếu có) */}
              {fundAllocationItems.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wide">
                      <Coins className="h-4 w-4 text-purple-500" />
                      Cấp / phát tiền Quỹ ({fundAllocationItems.length})
                    </h4>
                    <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                      {formatSignedVND(netFundAllocation)}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {fundAllocationItems.map((item) => {
                      const isPositive = item.delta >= 0;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2.5 rounded-lg border bg-card text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0 pr-2">
                            <Coins className="h-4 w-4 text-purple-500 shrink-0" />
                            <div className="min-w-0">
                              <p className="font-semibold truncate">
                                {item.title}{" "}
                                <span className="text-primary font-bold">
                                  ({item.counterpartyName})
                                </span>
                              </p>
                              <p className="text-[10px] text-muted-foreground truncate">
                                {formatDate(new Date(item.date))} {item.note ? `• ${item.note}` : ""}
                              </p>
                            </div>
                          </div>
                          <p
                            className={`font-bold shrink-0 ${
                              isPositive ? "text-purple-600 dark:text-purple-400" : "text-rose-500"
                            }`}
                          >
                            {formatSignedVND(item.delta)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Section 5: Thanh toán bù nợ đã xác nhận (nếu có) */}
              {settlementItems.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wide">
                      <ArrowRightLeft className="h-4 w-4 text-blue-500" />
                      Lịch sử thanh toán đã xác nhận ({settlementItems.length})
                    </h4>
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {formatSignedVND(netSettlement)}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {settlementItems.map((item) => {
                      const isPositive = item.delta >= 0;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2.5 rounded-lg border bg-card text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0 pr-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                            <div className="min-w-0">
                              <p className="font-semibold truncate">
                                {item.direction === "PAID" ? "Đã chuyển trả" : "Đã nhận tiền từ"}{" "}
                                <span className="text-primary font-bold">
                                  {item.counterpartyName}
                                </span>
                              </p>
                              <p className="text-[10px] text-muted-foreground truncate">
                                {formatDate(new Date(item.date))} {item.note ? `• ${item.note}` : ""}
                              </p>
                            </div>
                          </div>
                          <p
                            className={`font-bold shrink-0 ${
                              isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
                            }`}
                          >
                            {formatSignedVND(item.delta)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Chronological Ledger View (Sổ cái thời gian có số dư lũy kế) */
            <div className="space-y-2.5">
              {ledgerRowsDesc.length === 0 ? (
                <p className="text-xs text-muted-foreground italic bg-muted/40 p-4 rounded-lg text-center">
                  Không có giao dịch phát sinh nào trong khoảng thời gian này.
                </p>
              ) : (
                <div className="space-y-2">
                  {ledgerRowsDesc.map((row) => {
                    const isPositive = row.delta >= 0;
                    const typeBadge =
                      row.type === "EXPENSE_CONSUMED"
                        ? { label: "Tiêu dùng", cls: "bg-rose-500/10 text-rose-600 border-rose-500/20" }
                        : row.type === "EXPENSE_PAID_FOR_OTHERS"
                        ? { label: "Ứng trả hộ", cls: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" }
                        : row.type === "EXPENSE_PAID_FOR_FUND"
                        ? { label: "Chi hộ Quỹ", cls: "bg-amber-500/10 text-amber-600 border-amber-500/20" }
                        : row.type === "FUND_ALLOCATION"
                        ? { label: "Cấp quỹ", cls: "bg-purple-500/10 text-purple-600 border-purple-500/20" }
                        : { label: "Thanh toán", cls: "bg-blue-500/10 text-blue-600 border-blue-500/20" };

                    return (
                      <div
                        key={row.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg border bg-card text-xs hover:bg-accent/40 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline" className={`text-[10px] px-1.5 py-0 font-medium shrink-0 ${typeBadge.cls}`}>
                              {typeBadge.label}
                            </Badge>
                            <p className="font-semibold text-foreground truncate">{row.title}</p>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                            {formatDate(new Date(row.date))}
                            {row.counterpartyName ? ` • ${row.counterpartyName}` : ""}
                            {row.note ? ` • ${row.note}` : ""}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p
                            className={`font-bold font-mono ${
                              isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
                            }`}
                          >
                            {formatSignedVND(row.delta)}
                          </p>
                          <p className="text-[10px] text-muted-foreground font-mono">
                            Dư: {formatSignedVND(row.runningBalance)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {useCutoff && (
                <div className="flex items-center justify-between p-2.5 rounded-lg border border-dashed bg-muted/30 text-xs">
                  <span className="font-medium text-muted-foreground">
                    Số dư kỳ trước mang sang
                  </span>
                  <span className="font-bold font-mono">
                    {formatSignedVND(openingBalance)}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
