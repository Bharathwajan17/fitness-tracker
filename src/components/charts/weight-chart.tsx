"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface WeightPoint {
  logged_at: string;
  weight_kg: number;
}

export function WeightChart({ data }: { data: WeightPoint[] }) {
  if (!data.length) {
    return (
      <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-zinc-200 text-sm text-zinc-500 dark:border-zinc-700">
        Log weight to see your trend.
      </div>
    );
  }

  const chartData = data.map((d) => ({
    ...d,
    label: d.logged_at.slice(5),
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="wFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="oklch(0.58 0.2 250)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="oklch(0.58 0.2 250)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" className="stroke-zinc-200 dark:stroke-zinc-800" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#71717a" />
          <YAxis
            width={42}
            tick={{ fontSize: 11 }}
            stroke="#71717a"
            domain={["dataMin - 1", "dataMax + 1"]}
            tickFormatter={(v) => `${v}`}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #e4e4e7",
              background: "rgba(255,255,255,0.95)",
            }}
            labelFormatter={(_, p) => (p?.[0]?.payload as WeightPoint)?.logged_at ?? ""}
            formatter={(value: number) => [`${value} kg`, "Weight"]}
          />
          <Area
            type="monotone"
            dataKey="weight_kg"
            stroke="oklch(0.5 0.2 250)"
            fill="url(#wFill)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
