"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { formatVND } from "@/lib/utils/format";

interface CategoryData {
  id: string;
  name: string;
  icon: string;
  amount: number;
  percentage: number;
}

interface SpendingDonutChartProps {
  data: CategoryData[];
}

const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "#06b6d4",
  "#ec4899",
  "#14b8a6",
  "#9c5a34",
  "#64748b",
];

export function SpendingDonutChart({ data }: SpendingDonutChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
        Chưa có dữ liệu chi tiêu theo danh mục
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      {/* Donut chart */}
      <div className="h-44 w-44 shrink-0 relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              formatter={(value) => [formatVND(value as number), "Chi tiêu"]}
              contentStyle={{
                backgroundColor: "var(--popover)",
                color: "var(--popover-foreground)",
                border: "1px solid var(--border)",
                borderRadius: "12px",
                fontSize: "12px",
                boxShadow: "0 8px 24px rgba(15, 23, 42, 0.08)",
              }}
            />
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={80}
              paddingAngle={2.5}
              dataKey="amount"
              stroke="none"
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Tổng cộng
          </span>
          <span className="text-sm font-bold text-foreground truncate max-w-[110px] tnum">
            {formatVND(total)}
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="min-w-0 flex-[1_1_15rem] max-h-[185px] overflow-y-auto pr-1 space-y-2.5">
        {data.map((item, index) => {
          const color = COLORS[index % COLORS.length];
          return (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: color }}
                />
                <span className="text-sm leading-none shrink-0">{item.icon}</span>
                <span className="font-medium truncate text-foreground/85">
                  {item.name}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 tnum">
                <span className="font-semibold text-foreground">{formatVND(item.amount)}</span>
                <span className="text-muted-foreground text-[11px] w-8 text-right">
                  {item.percentage.toFixed(0)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
