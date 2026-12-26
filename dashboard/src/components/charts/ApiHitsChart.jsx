import {
  BarChart,
  Bar,
  Rectangle,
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

export function ApiHitsChart({ stats }) {
  const chartData = [
    {
      name: "Total Hits",
      hits: safeNumber(stats?.totalHits),
      fill: "#737373",
    },
    {
      name: "Success",
      hits: safeNumber(stats?.successHits),
      fill: "#16a34a",
    },
    {
      name: "Errors",
      hits: safeNumber(stats?.errorHits),
      fill: "#dc2626",
    },
  ];

  const isEmpty = chartData.every((item) => item.hits === 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>API Traffic Summary</CardTitle>
        <CardDescription>
          Total, successful and failed API requests
        </CardDescription>
      </CardHeader>

      <CardContent>
        {isEmpty ? (
          <div className="flex min-h-60 flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-medium">No traffic data available yet</p>
            <p className="text-sm text-muted-foreground">
              Data will appear once API requests are ingested.
            </p>
          </div>
        ) : (
          <div className="h-75 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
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
                  dataKey="name"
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
                  allowDecimals={false}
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
                    Number(value).toLocaleString(),
                    "Requests",
                  ]}
                />

                <Bar
                  dataKey="hits"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={64}
                  shape={(props) => (
                    <Rectangle
                      {...props}
                      fill={props.payload.fill}
                      radius={[5, 5, 0, 0]}
                    />
                  )}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
