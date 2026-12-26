import {
  BarChart,
  Bar,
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

export function EndpointPerformanceChart({ data }) {
  const endpoints = data?.endpoints ?? [];
  const hits = data?.hits ?? [];

  const chartData = endpoints.map((endpoint, index) => ({
    endpoint: endpoint || "Unknown endpoint",
    hits: safeNumber(hits[index]),
  }));

  const isEmpty = chartData.length === 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Endpoints by Volume</CardTitle>
        <CardDescription>Most requested API endpoints</CardDescription>
      </CardHeader>

      <CardContent>
        {isEmpty ? (
          <div className="flex min-h-60 flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-medium">
              No endpoint data available yet
            </p>
            <p className="text-sm text-muted-foreground">
              Endpoint traffic will appear once requests are recorded.
            </p>
          </div>
        ) : (
          <div className="h-75 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{
                  top: 8,
                  right: 24,
                  left: 12,
                  bottom: 8,
                }}
              >
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="4 4"
                  horizontal={false}
                />

                <XAxis
                  type="number"
                  tick={{
                    fill: "var(--muted-foreground)",
                    fontSize: 12,
                  }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />

                <YAxis
                  type="category"
                  dataKey="endpoint"
                  width={110}
                  tick={{
                    fill: "var(--muted-foreground)",
                    fontSize: 11,
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  cursor={{
                    fill: "var(--accent)",
                    opacity: 0.5,
                  }}
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    color: "var(--popover-foreground)",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [
                    safeNumber(value).toLocaleString(),
                    "Total Hits",
                  ]}
                />

                <Bar
                  dataKey="hits"
                  fill="#737373"
                  radius={[0, 5, 5, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
