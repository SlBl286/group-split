"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { format, subDays, subMonths, startOfMonth, endOfMonth } from "date-fns";
import { cn } from "@/lib/utils";

interface DashboardFiltersProps {
  from?: string;
  to?: string;
}

const PRESETS = [
  { id: "today", label: "Hôm nay" },
  { id: "7days", label: "7 ngày" },
  { id: "30days", label: "30 ngày" },
  { id: "thisMonth", label: "Tháng này" },
  { id: "lastMonth", label: "Tháng trước" },
];

export function DashboardFilters({ from, to }: DashboardFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const value: DateRange | undefined =
    from && to
      ? {
          from: new Date(from),
          to: new Date(to),
        }
      : undefined;

  const updateRange = (range: DateRange | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (range?.from && range?.to) {
      params.set("from", format(range.from, "yyyy-MM-dd"));
      params.set("to", format(range.to, "yyyy-MM-dd"));
    } else {
      params.delete("from");
      params.delete("to");
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  const setPreset = (preset: string) => {
    const today = new Date();
    let range: DateRange | undefined;

    switch (preset) {
      case "today":
        range = { from: today, to: today };
        break;
      case "7days":
        range = { from: subDays(today, 6), to: today };
        break;
      case "30days":
        range = { from: subDays(today, 29), to: today };
        break;
      case "thisMonth":
        range = { from: startOfMonth(today), to: endOfMonth(today) };
        break;
      case "lastMonth": {
        const lastMonth = subMonths(today, 1);
        range = { from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) };
        break;
      }
      default:
        range = undefined;
    }

    updateRange(range);
  };

  const isPresetActive = (preset: string) => {
    const today = new Date();
    let pFrom = "";
    let pTo = "";

    switch (preset) {
      case "today":
        pFrom = format(today, "yyyy-MM-dd");
        pTo = format(today, "yyyy-MM-dd");
        break;
      case "7days":
        pFrom = format(subDays(today, 6), "yyyy-MM-dd");
        pTo = format(today, "yyyy-MM-dd");
        break;
      case "30days":
        pFrom = format(subDays(today, 29), "yyyy-MM-dd");
        pTo = format(today, "yyyy-MM-dd");
        break;
      case "thisMonth":
        pFrom = format(startOfMonth(today), "yyyy-MM-dd");
        pTo = format(endOfMonth(today), "yyyy-MM-dd");
        break;
      case "lastMonth": {
        const lastMonth = subMonths(today, 1);
        pFrom = format(startOfMonth(lastMonth), "yyyy-MM-dd");
        pTo = format(endOfMonth(lastMonth), "yyyy-MM-dd");
        break;
      }
    }

    return from === pFrom && to === pTo;
  };

  return (
    <div className="flex flex-col md:flex-row gap-2.5 md:items-center">
      {/* iOS Segmented Pill Bar */}
      <div className="flex flex-wrap items-center gap-0.5 p-1 rounded-xl bg-muted/90 border border-border/60">
        {PRESETS.map((preset) => {
          const active = isPresetActive(preset.id);
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setPreset(preset.id)}
              className={cn(
                "min-h-9 grow px-2 py-1.5 xl:px-3 rounded-[9px] text-xs font-medium transition-all duration-150 cursor-pointer select-none",
                active
                  ? "bg-card text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <DateRangePicker
        value={value}
        onChange={updateRange}
        placeholder="Chọn khoảng ngày"
      />
    </div>
  );
}
