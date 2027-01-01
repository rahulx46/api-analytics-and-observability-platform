import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui";

function safeNumber(value) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

export function LatencyChart({ data }) {
  const categories = data?.categories ?? [];
  const avgLatency = data?.avgLatency ?? [];
  const p95Latency = data?.p95Latency ?? [];

  const chartData = categories.map((category, index) => ({
    time: category,
    avgLatency: safeNumber(avgLatency[index]),
    p95Latency: safeNumber(p95Latency[index]),
  }));

  const isEmpty =
    chartData.length === 0 ||
    chartData.every((item) => item.avgLatency === 0 && item.p95Latency === 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Response Time Analysis</CardTitle>
        <CardDescription>Average and P95 latency over time</CardDescription>
      </CardHeader>

      <CardContent>
        {isEmpty ? (
          <div className="flex min-h-60 flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-medium">No latency data available yet</p>
            <p className="text-sm text-muted-foreground">
              Latency metrics will appear once request data is available.
            </p>
          </div>
        ) : (
          <>
            <div className="h-75 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{
                    top: 12,
                    right: 12,
                    left: 0,
                    bottom: 4,
                  }}
                >
                  <CartesianGrid
                    stroke="var(--border)"
                    strokeDasharray="4 4"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="time"
                    tick={{
                      fill: "var(--muted-foreground)",
                      fontSize: 12,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{
                      fill: "var(--muted-foreground)",
                      fontSize: 12,
                    }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) => `${value} ms`}
                  />

                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                      color: "var(--popover-foreground)",
                      fontSize: "12px",
                    }}
                    formatter={(value, name) => [
                      `${Number(value).toFixed(2)} ms`,
                      name,
                    ]}
                  />

                  <Line
                    type="monotone"
                    dataKey="avgLatency"
                    name="Average Latency"
                    stroke="#737373"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />

                  <Line
                    type="monotone"
                    dataKey="p95Latency"
                    name="P95 Latency"
                    stroke="#d97706"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-6">
              <div className="flex items-center gap-2">
                <span className="h-0.5 w-5 bg-neutral-500" />
                <span className="text-xs text-muted-foreground">
                  Average Latency
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="h-0.5 w-5 bg-amber-600" />
                <span className="text-xs text-muted-foreground">
                  P95 Latency
                </span>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
