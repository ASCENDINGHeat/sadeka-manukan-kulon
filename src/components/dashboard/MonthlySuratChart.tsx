"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export interface MonthlySuratPoint {
  bulan: string;
  monthIndex: number;
  suratMasuk: number;
  suratKeluar: number;
}

interface MonthlySuratChartProps {
  data: MonthlySuratPoint[];
}

export function MonthlySuratChart({ data }: MonthlySuratChartProps) {
  return (
    <div className="space-y-4">
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
            barGap={4}
          >
            <CartesianGrid
              stroke="var(--chart-grid)"
              vertical={false}
            />
            <XAxis
              dataKey="bulan"
              tick={{ fontSize: 11, fill: "var(--text-muted)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "var(--text-muted)" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--bg-subtle)" }}
              contentStyle={{
                borderRadius: "0.75rem",
                border: "1px solid var(--border-subtle)",
                backgroundColor: "var(--bg-surface)",
                color: "var(--text-primary)",
                fontSize: "12px",
                boxShadow: "var(--shadow-dropdown)",
              }}
            />
            <Bar
              dataKey="suratMasuk"
              name="Surat masuk"
              fill="var(--chart-primary)"
              radius={[4, 4, 0, 0]}
              maxBarSize={16}
            />
            <Bar
              dataKey="suratKeluar"
              name="Surat keluar"
              fill="var(--chart-secondary)"
              radius={[4, 4, 0, 0]}
              maxBarSize={16}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center gap-5 text-xs text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-[3px]"
            style={{ backgroundColor: "var(--chart-primary)" }}
          />
          Surat masuk
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-[3px]"
            style={{ backgroundColor: "var(--chart-secondary)" }}
          />
          Surat keluar
        </span>
      </div>
    </div>
  );
}
