"use client";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
export default function Chart({
  points,
}: {
  points: { name: string; accuracy: number }[];
}) {
  return (
    <div className="min-w-0">
      <ResponsiveContainer
        width="100%"
        height={Math.max(150, points.length * 43)}
      >
        <BarChart
          title="Tỷ lệ đúng theo kỹ năng"
          accessibilityLayer
          data={points}
          layout="vertical"
        >
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={105}
            tick={{ fontSize: 12, fill: "var(--foreground)" }}
          />
          <Tooltip contentStyle={{ background: "var(--card)" }} />
          <Bar
            isAnimationActive={false}
            name="Tỷ lệ đúng"
            unit="%"
            dataKey="accuracy"
            fill="var(--primary)"
            radius={6}
            barSize={16}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
