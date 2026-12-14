"use client";
import type { TooltipProps } from "recharts";
import type { PieChartDataPoint } from "../../../types/DTO/Account.Analytics.DTO";

type PieTooltipProps = TooltipProps<number, string> & {
  payload?: Array<{ payload: PieChartDataPoint }>;
};

export default function PieChartTooltip({
  active,
  payload,
}: PieTooltipProps) {
  if (!active || !payload?.length) return null;

  const data = payload[0].payload;
  return (
    <div className="glass-menu rounded-lg border p-3 backdrop-blur-3xl">
      <p className="mb-1 text-sm font-medium text-white">{data.name}</p>
      <p className="text-xs text-stone-300">
        Amount: {data.currency === "USD" ? "$" : "₹"}
        {data.value.toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </p>
      <p className="mt-1 text-xs text-stone-400">
        {data.percentage.toFixed(1)}% of total
      </p>
    </div>
  );
}
