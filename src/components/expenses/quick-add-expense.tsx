"use client";

import { useId, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, CornerDownLeft, Loader2, Sparkles } from "lucide-react";
import { parseQuickExpense, type QuickMember } from "@/lib/quick-expense";
import { formatVND } from "@/lib/utils/format";

interface QuickAddExpenseProps {
  groupId: string;
  currentUserId: string;
  members: QuickMember[];
  onAdded?: () => void;
}

export function QuickAddExpense({
  groupId,
  currentUserId,
  members,
  onAdded,
}: QuickAddExpenseProps) {
  const router = useRouter();
  const hintId = useId();
  const messageInput = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);

  const { expense, error, payerName } = useMemo(
    () => parseQuickExpense(value, members, currentUserId),
    [value, members, currentUserId]
  );
  const showError = !expense && /\d/.test(value);
  const example = members.find((m) => m.userId !== currentUserId)?.displayName;
  const names = useMemo(
    () => new Map(members.map((m) => [m.userId, m.displayName])),
    [members]
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || !expense) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/groups/${groupId}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(expense),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.id) {
        toast.error(data?.error || "Không thể thêm hóa đơn. Vui lòng kiểm tra lại.");
        return;
      }
      toast.success(
        data.status === "APPROVED"
          ? "Đã thêm hóa đơn!"
          : "Đã thêm hóa đơn, đang chờ trưởng nhóm duyệt."
      );
      setValue("");
      messageInput.current?.focus();
      onAdded?.();
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối, vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      aria-label="Thêm nhanh hóa đơn"
      aria-busy={loading}
      onSubmit={handleSubmit}
      className="space-y-2 rounded-2xl border border-border bg-card p-3 sm:p-3.5"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <div className="relative min-w-0">
          <Sparkles aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-primary" />
          <input
            ref={messageInput}
            aria-label="Nhập nhanh hóa đơn"
            aria-describedby={hintId}
            aria-invalid={showError}
            value={value}
            readOnly={loading}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Ví dụ: Cà phê 50k"
            className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/60 aria-invalid:border-negative/70"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !expense}
          className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <CornerDownLeft className="size-4" />}
          Thêm
        </button>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 px-1 text-xs leading-5 text-muted-foreground">
        <div id={hintId} aria-live="polite" className="min-w-0 flex-1 basis-48 wrap-anywhere">
          {expense ? (
            <details>
              <summary className="group cursor-pointer list-none">
                <strong className="text-foreground">{expense.title}</strong>
                {" · "}<strong className="text-primary tabular-nums">{formatVND(expense.amount)}</strong>
                {" · "}{payerName} trả{" · "}
                <span className="inline-flex items-center gap-0.5 font-medium text-primary">
                  Chia đều {expense.splits.length} người
                  <ChevronDown className="size-3.5 group-open:rotate-180" />
                </span>
              </summary>
              <ul className="mt-2 grid gap-x-6 gap-y-1 border-t border-border pt-2 sm:grid-cols-2">
                {expense.splits.map((split) => (
                  <li key={split.userId} className="flex justify-between gap-2">
                    <span>{names.get(split.userId)}{split.userId === currentUserId && " (bạn)"}</span>
                    <span className="shrink-0 font-medium text-foreground tabular-nums">{formatVND(split.amount)}</span>
                  </li>
                ))}
              </ul>
            </details>
          ) : showError ? (
            <span className="text-negative">{error}</span>
          ) : (
            <>Mặc định bạn trả, chia đều cả nhóm.</>
          )}
        </div>
        <details className="group max-w-full open:basis-full">
          <summary className="flex cursor-pointer list-none items-center gap-1 font-medium text-primary">
            Cách nhập <ChevronDown className="size-3.5 group-open:rotate-180" />
          </summary>
          <div className="mt-1 space-y-1 rounded-xl bg-muted px-3 py-2 wrap-anywhere">
            <p>Nhập tên và số tiền trong cùng một câu, rồi nhấn Enter để thêm.</p>
            <p>50k = 50.000 ₫ · 1,5tr = 1.500.000 ₫</p>
            {example && (
              <>
                <p>Đổi người trả · <strong>Ăn trưa 200k {example} trả</strong></p>
                <p>Chọn người chia · <strong>Taxi 90k chia cho mình, {example}</strong></p>
                <p>Loại một người · <strong>Cà phê 50k trừ {example}</strong></p>
              </>
            )}
          </div>
        </details>
      </div>
    </form>
  );
}
