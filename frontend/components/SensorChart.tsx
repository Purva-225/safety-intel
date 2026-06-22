"use client";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export type ChartPoint = {
  t: string;
  co: number;
  h2s: number;
  temp: number;
};

export default function SensorChart({
  zoneName,
  zoneId,
  data,
}: {
  zoneName: string;
  zoneId: string;
  data: ChartPoint[];
}) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide">
          Live telemetry
          <span className="ml-2 font-mono text-[11px] font-normal text-muted">
            {zoneId} · {zoneName}
          </span>
        </h2>
        <span className="flex items-center gap-1.5 font-mono text-[10px] text-safe">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-safe" />
          streaming
        </span>
      </div>
      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="#262636" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="t"
              tick={{ fill: "#8d8da8", fontSize: 10, fontFamily: "monospace" }}
              tickLine={false}
              axisLine={{ stroke: "#262636" }}
            />
            <YAxis
              tick={{ fill: "#8d8da8", fontSize: 10, fontFamily: "monospace" }}
              tickLine={false}
              axisLine={{ stroke: "#262636" }}
            />
            <Tooltip
              contentStyle={{
                background: "#12121f",
                border: "1px solid #262636",
                borderRadius: 8,
                fontSize: 12,
              }}
              labelStyle={{ color: "#8d8da8" }}
            />
            <Line
              type="monotone"
              dataKey="co"
              name="CO (ppm)"
              stroke="#ff4d5e"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="h2s"
              name="H₂S (ppm)"
              stroke="#f5b13d"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="temp"
              name="Temp (°C)"
              stroke="#7c5cff"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex gap-4 font-mono text-[11px]">
        <span className="text-crit">— CO</span>
        <span className="text-warn">— H₂S</span>
        <span className="text-violet">— Temp</span>
      </div>
    </div>
  );
}
