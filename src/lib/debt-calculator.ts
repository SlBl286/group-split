/**
 * Tính toán "ai nợ ai" từ danh sách expenses
 * Gom dòng tiền qua Trưởng nhóm (Owner): mọi thành viên chỉ nợ hoặc được nợ bởi Trưởng nhóm.
 */

export type DebtEntry = {
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amount: number;
};

export type UserBalance = {
  userId: string;
  userName: string;
  balance: number; // dương = được nhận, âm = phải trả
};

export function calculateDebts(
  expenses: Array<{
    id: string;
    amount: number;
    paidById: string;
    fundingSource?: string;
    splits: Array<{
      userId: string;
      amount: number;
      isPaid: boolean;
    }>;
  }>,
  members: Array<{ userId: string; user: { id: string; displayName: string } }>,
  settlements: Array<{
    fromUserId: string;
    toUserId: string;
    amount: number;
    isConfirmed: boolean;
  }>,
  ownerId: string,
  fundAllocations?: Array<{
    fromUserId: string;
    toUserId: string;
    amount: number;
  }>
): { debts: DebtEntry[]; balances: UserBalance[] } {
  // Tính balance net cho mỗi người
  const balanceMap: Map<string, number> = new Map();
  const nameMap: Map<string, string> = new Map();

  // Khởi tạo balance = 0 cho tất cả member
  for (const member of members) {
    balanceMap.set(member.userId, 0);
    nameMap.set(member.userId, member.user.displayName);
  }

  // Cộng/trừ từ expenses
  for (const expense of expenses) {
    if (expense.fundingSource === "FUND") {
      // Chi từ Quỹ nhóm:
      // Các thành viên thụ hưởng không nợ ai (vì quỹ đài thọ).
      // Nếu thành viên khác bỏ tiền túi ra chi thay cho quỹ (paidById !== ownerId),
      // thì Trưởng nhóm (người giữ quỹ) nợ thành viên đó khoản tiền tương ứng để hoàn lại tiền túi.
      if (expense.paidById !== ownerId) {
        const creditorBalance = balanceMap.get(expense.paidById) ?? 0;
        const debtorBalance = balanceMap.get(ownerId) ?? 0;
        balanceMap.set(expense.paidById, creditorBalance + expense.amount);
        balanceMap.set(ownerId, debtorBalance - expense.amount);
      }
      continue;
    }

    for (const split of expense.splits) {
      if (split.isPaid) continue;

      if (split.userId === expense.paidById) {
        // Người trả không nợ chính mình
        continue;
      }

      // split.userId nợ paidById số tiền split.amount
      const debtorBalance = balanceMap.get(split.userId) ?? 0;
      const creditorBalance = balanceMap.get(expense.paidById) ?? 0;

      balanceMap.set(split.userId, debtorBalance - split.amount);
      balanceMap.set(expense.paidById, creditorBalance + split.amount);
    }
  }

  // Trừ đi các settlements đã confirmed
  for (const settlement of settlements) {
    if (!settlement.isConfirmed) continue;
    const fromBalance = balanceMap.get(settlement.fromUserId) ?? 0;
    balanceMap.set(settlement.fromUserId, fromBalance + settlement.amount);

    const toBalance = balanceMap.get(settlement.toUserId) ?? 0;
    balanceMap.set(settlement.toUserId, toBalance - settlement.amount);
  }

  // Điều chỉnh balance từ fundAllocations (Người quản lý quỹ cấp tiền cho thành viên)
  if (fundAllocations) {
    for (const allocation of fundAllocations) {
      // 1. Trừ tiền người phát quỹ
      const fromBalance = balanceMap.get(allocation.fromUserId) ?? 0;
      balanceMap.set(allocation.fromUserId, fromBalance - allocation.amount);

      // 2. Cộng tiền người nhận quỹ (đọc lại giá trị mới nhất để tránh đè nếu trùng ID)
      const toBalance = balanceMap.get(allocation.toUserId) ?? 0;
      balanceMap.set(allocation.toUserId, toBalance + allocation.amount);
    }
  }

  // Build balance array
  const balances: UserBalance[] = Array.from(balanceMap.entries()).map(
    ([userId, balance]) => ({
      userId,
      userName: nameMap.get(userId) ?? userId,
      balance,
    })
  );

  // Gom toàn bộ dư nợ về Trưởng nhóm (ownerId)
  const debts: DebtEntry[] = [];
  const ownerName = nameMap.get(ownerId) ?? "Trưởng nhóm";

  for (const b of balances) {
    if (b.userId === ownerId) continue;

    if (b.balance < -0.01) {
      // Thành viên b nợ Trưởng nhóm
      debts.push({
        fromUserId: b.userId,
        fromUserName: b.userName,
        toUserId: ownerId,
        toUserName: ownerName,
        amount: Math.round(Math.abs(b.balance)),
      });
    } else if (b.balance > 0.01) {
      // Trưởng nhóm nợ thành viên b
      debts.push({
        fromUserId: ownerId,
        fromUserName: ownerName,
        toUserId: b.userId,
        toUserName: b.userName,
        amount: Math.round(b.balance),
      });
    }
  }

  return { debts, balances };
}

export type LedgerItemType =
  | "EXPENSE_CONSUMED"
  | "EXPENSE_PAID_FOR_OTHERS"
  | "EXPENSE_PAID_FOR_FUND"
  | "FUND_ALLOCATION"
  | "SETTLEMENT";

export type LedgerItem = {
  id: string;
  type: LedgerItemType;
  title: string;
  date: string;
  timestamp: number;
  delta: number; // dương = tăng số dư (giảm nợ / tăng quyền thu), âm = giảm số dư (tăng nợ)
  amount: number; // giá trị tuyệt đối của biến động
  totalExpenseAmount?: number;
  ownSplitAmount?: number;
  otherCount?: number;
  counterpartyName?: string;
  category?: string;
  note?: string | null;
  direction?: "PAID" | "RECEIVED" | "GIVEN";
};

export type MemberLedgerResult = {
  items: LedgerItem[];
  totalConsumed: number;
  totalPaidForOthers: number;
  totalPaidForFund: number;
  netFundAllocation: number;
  netSettlement: number;
  netBalance: number;
};

export interface LedgerExpenseInput {
  id: string;
  title: string;
  amount: number;
  paidById: string;
  paidBy?: { id?: string; displayName?: string } | null;
  fundingSource?: string;
  date: string | Date;
  createdAt?: string | Date;
  category?: string;
  splits: Array<{
    userId: string;
    amount: number;
    isPaid?: boolean;
    user?: { id?: string; displayName?: string } | null;
  }>;
}

export interface LedgerSettlementInput {
  id: string;
  fromUserId: string;
  fromUserName?: string;
  fromUser?: { id?: string; displayName?: string } | null;
  toUserId: string;
  toUserName?: string;
  toUser?: { id?: string; displayName?: string } | null;
  amount: number;
  isConfirmed: boolean;
  createdAt: string | Date;
  note?: string | null;
}

export interface LedgerFundAllocationInput {
  id: string;
  amount: number;
  note?: string | null;
  date: string | Date;
  createdAt?: string | Date;
  fromUserId: string;
  fromUserName?: string;
  fromUser?: { id?: string; displayName?: string } | null;
  toUserId: string;
  toUserName?: string;
  toUser?: { id?: string; displayName?: string } | null;
}

function toTimestamp(value?: string | Date | null): number {
  if (!value) return 0;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function toIsoString(value?: string | Date | null): string {
  if (!value) return new Date(0).toISOString();
  if (typeof value === "string") return value;
  return value.toISOString();
}

/**
 * Xây dựng sổ cái hạch toán chi tiết cho một thành viên (không phải Trưởng nhóm)
 * Đảm bảo tổng delta khớp tuyệt đối 100% với balance của thành viên đó trong calculateDebts.
 */
export function calculateMemberLedger(
  memberId: string,
  ownerId: string,
  expenses: LedgerExpenseInput[],
  settlements: LedgerSettlementInput[],
  fundAllocations: LedgerFundAllocationInput[] = [],
  memberNameMap?: Map<string, string>
): MemberLedgerResult {
  const resolveName = (
    userId: string,
    nestedUser?: { displayName?: string } | null,
    flatName?: string,
    fallback = "Thành viên"
  ) => nestedUser?.displayName || flatName || memberNameMap?.get(userId) || fallback;

  const items: LedgerItem[] = [];
  let totalConsumed = 0;
  let totalPaidForOthers = 0;
  let totalPaidForFund = 0;
  let netFundAllocation = 0;
  let netSettlement = 0;

  // 1. Hóa đơn (chỉ truyền vào các hóa đơn APPROVED giống calculateDebts)
  for (const exp of expenses) {
    const expDateStr = toIsoString(exp.date);
    // Dùng createdAt nếu có để so sánh mốc thời gian chính xác với settlement.createdAt
    const expTimestamp = toTimestamp(exp.createdAt ?? exp.date);

    if (exp.fundingSource === "FUND") {
      // Chi từ Quỹ nhóm: nếu thành viên (khác Trưởng nhóm) tự ứng tiền chi thay quỹ -> được hoàn lại toàn bộ exp.amount
      if (exp.paidById === memberId && memberId !== ownerId && exp.amount > 0) {
        totalPaidForFund += exp.amount;
        items.push({
          id: `fund-exp-${exp.id}`,
          type: "EXPENSE_PAID_FOR_FUND",
          title: exp.title,
          date: expDateStr,
          timestamp: expTimestamp,
          delta: exp.amount,
          amount: exp.amount,
          totalExpenseAmount: exp.amount,
          category: exp.category,
          counterpartyName: "Quỹ nhóm",
        });
      }
      continue;
    }

    if (exp.paidById === memberId) {
      // Thành viên này đứng ra trả hóa đơn -> cộng phần của các thành viên khác (chưa isPaid)
      let creditAmount = 0;
      let otherCount = 0;
      let ownSplitAmount = 0;

      for (const split of exp.splits) {
        if (split.userId === memberId) {
          ownSplitAmount += split.amount;
          continue;
        }
        if (split.isPaid) continue;
        if (split.amount > 0) {
          creditAmount += split.amount;
          otherCount += 1;
        }
      }

      if (creditAmount > 0) {
        totalPaidForOthers += creditAmount;
        items.push({
          id: `paid-${exp.id}`,
          type: "EXPENSE_PAID_FOR_OTHERS",
          title: exp.title,
          date: expDateStr,
          timestamp: expTimestamp,
          delta: creditAmount,
          amount: creditAmount,
          totalExpenseAmount: exp.amount,
          ownSplitAmount,
          otherCount,
          category: exp.category,
        });
      }
    } else {
      // Người khác trả hóa đơn -> trừ phần split của thành viên này (nếu chưa isPaid)
      const mySplit = exp.splits.find((s) => s.userId === memberId);
      if (mySplit && !mySplit.isPaid && mySplit.amount > 0) {
        totalConsumed += mySplit.amount;
        items.push({
          id: `consumed-${exp.id}`,
          type: "EXPENSE_CONSUMED",
          title: exp.title,
          date: expDateStr,
          timestamp: expTimestamp,
          delta: -mySplit.amount,
          amount: mySplit.amount,
          totalExpenseAmount: exp.amount,
          counterpartyName: resolveName(exp.paidById, exp.paidBy),
          category: exp.category,
        });
      }
    }
  }

  // 2. Cấp / nhận tiền quỹ (FundAllocations)
  for (const fa of fundAllocations) {
    if (fa.fromUserId === fa.toUserId) continue;
    if (fa.toUserId !== memberId && fa.fromUserId !== memberId) continue;

    const faDateStr = toIsoString(fa.date);
    const faTimestamp = toTimestamp(fa.createdAt ?? fa.date);
    const isRecipient = fa.toUserId === memberId;
    const delta = isRecipient ? fa.amount : -fa.amount;
    netFundAllocation += delta;

    items.push({
      id: `fa-${fa.id}`,
      type: "FUND_ALLOCATION",
      title: isRecipient ? "Được cấp tiền từ Quỹ" : "Đã phát tiền Quỹ",
      date: faDateStr,
      timestamp: faTimestamp,
      delta,
      amount: fa.amount,
      note: fa.note,
      direction: isRecipient ? "RECEIVED" : "GIVEN",
      counterpartyName: isRecipient
        ? resolveName(fa.fromUserId, fa.fromUser, fa.fromUserName, "Quản lý quỹ")
        : resolveName(fa.toUserId, fa.toUser, fa.toUserName, "Thành viên"),
    });
  }

  // 3. Thanh toán bù nợ đã xác nhận (Confirmed Settlements)
  for (const s of settlements) {
    if (!s.isConfirmed) continue;
    if (s.fromUserId === s.toUserId) continue;
    if (s.fromUserId !== memberId && s.toUserId !== memberId) continue;

    const sDateStr = toIsoString(s.createdAt);
    const sTimestamp = toTimestamp(s.createdAt);
    const isPayer = s.fromUserId === memberId;
    const delta = isPayer ? s.amount : -s.amount;
    netSettlement += delta;

    items.push({
      id: `settle-${s.id}`,
      type: "SETTLEMENT",
      title: isPayer ? "Đã chuyển trả thanh toán" : "Đã nhận tiền thanh toán",
      date: sDateStr,
      timestamp: sTimestamp,
      delta,
      amount: s.amount,
      note: s.note ? s.note.replace(/^\[QR_PENDING\]\s*/, "") : null,
      direction: isPayer ? "PAID" : "RECEIVED",
      counterpartyName: isPayer
        ? resolveName(s.toUserId, s.toUser, s.toUserName)
        : resolveName(s.fromUserId, s.fromUser, s.fromUserName),
    });
  }

  // Sắp xếp mới nhất lên trước
  items.sort((a, b) => b.timestamp - a.timestamp);

  const netBalance =
    totalPaidForOthers +
    totalPaidForFund -
    totalConsumed +
    netFundAllocation +
    netSettlement;

  return {
    items,
    totalConsumed,
    totalPaidForOthers,
    totalPaidForFund,
    netFundAllocation,
    netSettlement,
    netBalance,
  };
}
