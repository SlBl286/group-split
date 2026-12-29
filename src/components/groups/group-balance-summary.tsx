"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ArrowRight,
  Clock,
  Banknote,
  FileText,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import { PayDialog } from "./pay-dialog";
import { DebtBreakdownDialog } from "./debt-breakdown-dialog";
import { formatVND, getInitials } from "@/lib/utils/format";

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

interface DebtEntry {
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amount: number;
}

interface GroupBalanceSummaryProps {
  myBalance: {
    userId: string;
    balance: number;
  };
  myDebts: DebtEntry[];
  myClaims?: DebtEntry[];
  members: Member[];
  groupId: string;
  ownerId: string;
  currentUserId: string;
  settlements: any[];
  expenses?: any[];
  fundAllocations?: any[];
}

export function GroupBalanceSummary({
  myBalance,
  myDebts,
  myClaims = [],
  members,
  groupId,
  ownerId,
  currentUserId,
  settlements,
  expenses = [],
  fundAllocations = [],
}: GroupBalanceSummaryProps) {
  const [activeDebt, setActiveDebt] = useState<DebtEntry | null>(null);
  const [breakdownDebt, setBreakdownDebt] = useState<DebtEntry | null>(null);

  const hasPendingSettlement = (debt: DebtEntry) => {
    return settlements.some(
      (s) =>
        s.fromUserId === debt.fromUserId &&
        s.toUserId === debt.toUserId &&
        !s.isConfirmed &&
        !(s.note?.startsWith("[QR_PENDING]") && !s.isConfirmed)
    );
  };

  const isPositive = myBalance.balance > 0.01;
  const isNegative = myBalance.balance < -0.01;

  return (
    <div className="space-y-4 animate-enter">
      <div className="rounded-[24px] fintech-hero p-5 sm:p-7 space-y-5">
        {/* Top Balance Summary */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300/85">
              Số dư của bạn trong nhóm
            </p>
            <p
              className={`text-3xl sm:text-[2.5rem] font-bold tracking-tight leading-none tnum ${
                isPositive
                  ? "text-emerald-300"
                  : isNegative
                  ? "text-rose-300"
                  : "text-white"
              }`}
            >
              {isPositive ? "+" : isNegative ? "-" : ""}
              {formatVND(Math.abs(myBalance.balance))}
            </p>
            <p className="text-xs text-slate-300/80">
              {isPositive
                ? "Bạn đang được nhận lại tiền từ các thành viên khác"
                : isNegative
                ? "Bạn có khoản công nợ cần thanh toán trong nhóm này"
                : "Đã hạch toán sạch — không nợ ai và không ai nợ bạn"}
            </p>
          </div>

          <span
            className={`self-start sm:self-center inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md ${
              isPositive
                ? "bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/25"
                : isNegative
                ? "bg-rose-400/15 text-rose-300 ring-1 ring-rose-400/25"
                : "bg-white/10 text-slate-200 ring-1 ring-white/15"
            }`}
          >
            {isPositive ? (
              <>
                <ArrowDownLeft className="h-3.5 w-3.5" />
                Đang được nhận
              </>
            ) : isNegative ? (
              <>
                <ArrowUpRight className="h-3.5 w-3.5" />
                Cần thanh toán
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Đã cân bằng
              </>
            )}
          </span>
        </div>

        {/* List of claims to receive */}
        {myClaims.length > 0 && (
          <div className="relative z-10 pt-4 border-t border-white/10 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300/90">
              Khoản bạn sẽ nhận lại ({myClaims.length})
            </p>
            <div className="rounded-2xl bg-white/[0.06] border border-white/[0.09] backdrop-blur-md divide-y divide-white/[0.08] overflow-hidden">
              {myClaims.map((debt) => {
                const key = `${debt.fromUserId}-${debt.toUserId}`;
                const fromMember = members.find((m) => m.userId === debt.fromUserId);
                const toMember = members.find((m) => m.userId === debt.toUserId);

                return (
                  <div
                    key={key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <Avatar className="h-8 w-8 shrink-0 border border-white/20">
                        {fromMember?.user.avatar && (
                          <AvatarImage
                            src={fromMember.user.avatar}
                            alt={debt.fromUserName}
                            className="object-cover"
                          />
                        )}
                        <AvatarFallback className="text-[11px] font-semibold bg-white/15 text-white">
                          {getInitials(debt.fromUserName)}
                        </AvatarFallback>
                      </Avatar>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <Avatar className="h-8 w-8 shrink-0 border border-white/20">
                        {toMember?.user.avatar && (
                          <AvatarImage
                            src={toMember.user.avatar}
                            alt={debt.toUserName}
                            className="object-cover"
                          />
                        )}
                        <AvatarFallback className="text-[11px] font-semibold bg-primary/40 text-white">
                          {getInitials(debt.toUserName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          <span className="font-semibold">{debt.fromUserName}</span>{" "}
                          <span className="text-slate-300/80">trả cho Bạn</span>
                        </p>
                        <p className="text-xs font-semibold text-emerald-300 tnum">
                          +{formatVND(debt.amount)}
                        </p>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setBreakdownDebt(debt)}
                      className="self-end sm:self-center gap-1.5 text-xs text-slate-200 bg-white/10 hover:bg-white/18 hover:text-white border border-white/10"
                      title="Xem chi tiết các hóa đơn cấu thành khoản tiền này"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Chi tiết
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* List of user's own debts to settle */}
        {myDebts.length > 0 && (
          <div className="relative z-10 pt-4 border-t border-white/10 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-300/90">
              Khoản bạn cần thanh toán ({myDebts.length})
            </p>
            <div className="rounded-2xl bg-white/[0.06] border border-white/[0.09] backdrop-blur-md divide-y divide-white/[0.08] overflow-hidden">
              {myDebts.map((debt) => {
                const key = `${debt.fromUserId}-${debt.toUserId}`;
                const pending = hasPendingSettlement(debt);
                const fromMember = members.find((m) => m.userId === debt.fromUserId);
                const toMember = members.find((m) => m.userId === debt.toUserId);

                return (
                  <div
                    key={key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <Avatar className="h-8 w-8 shrink-0 border border-white/20">
                        {fromMember?.user.avatar && (
                          <AvatarImage
                            src={fromMember.user.avatar}
                            alt={debt.fromUserName}
                            className="object-cover"
                          />
                        )}
                        <AvatarFallback className="text-[11px] font-semibold bg-primary/40 text-white">
                          {getInitials(debt.fromUserName)}
                        </AvatarFallback>
                      </Avatar>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <Avatar className="h-8 w-8 shrink-0 border border-white/20">
                        {toMember?.user.avatar && (
                          <AvatarImage
                            src={toMember.user.avatar}
                            alt={debt.toUserName}
                            className="object-cover"
                          />
                        )}
                        <AvatarFallback className="text-[11px] font-semibold bg-white/15 text-white">
                          {getInitials(debt.toUserName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          <span className="text-slate-300/80">Trả cho </span>
                          <span className="font-semibold">{debt.toUserName}</span>
                        </p>
                        <p className="text-xs font-semibold text-rose-300 tnum">
                          -{formatVND(debt.amount)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setBreakdownDebt(debt)}
                        className="gap-1.5 text-xs text-slate-200 bg-white/10 hover:bg-white/18 hover:text-white border border-white/10"
                        title="Xem chi tiết các hóa đơn cấu thành khoản nợ"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Chi tiết
                      </Button>

                      {pending ? (
                        <Badge
                          variant="secondary"
                          className="gap-1.5 font-semibold text-xs bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/30 border-none h-8 px-3"
                        >
                          <Clock className="h-3.5 w-3.5 animate-pulse" />
                          Chờ duyệt
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => setActiveDebt(debt)}
                          className="gap-1.5 font-semibold text-xs bg-white text-slate-900 hover:bg-slate-100 shadow-sm"
                        >
                          <Banknote className="h-3.5 w-3.5" />
                          Thanh toán
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <PayDialog
        debt={activeDebt}
        onClose={() => setActiveDebt(null)}
        groupId={groupId}
        members={members}
        currentUserId={currentUserId}
      />

      <DebtBreakdownDialog
        debt={breakdownDebt}
        onClose={() => setBreakdownDebt(null)}
        ownerId={ownerId}
        members={members}
        expenses={expenses}
        settlements={settlements}
        fundAllocations={fundAllocations}
      />
    </div>
  );
}
