import { PieChart, Pie, Sector, Tooltip, ResponsiveContainer } from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui";

const COLORS = ["#16a34a", "#dc2626"];

function safeNumber(value) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export function StatusDistributionChart({ data }) {
  const chartData = (data?.labels ?? []).map((label, index) => ({
    name: label,
    value: safeNumber(data?.values?.[index]),
  }));

  const isEmpty =
    chartData.length === 0 || chartData.every((item) => item.value === 0);

  const totalRequests = chartData.reduce(
    (total, item) => total + item.value,
    0,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Request Success Distribution</CardTitle>
        <CardDescription>Successful and failed API requests</CardDescription>
      </CardHeader>

      <CardContent>
        {isEmpty ? (
          <div className="flex min-h-60 flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-medium">No request data available yet</p>
            <p className="text-sm text-muted-foreground">
              Data will appear once API requests are ingested.
            </p>
          </div>
        ) : (
          <div className="relative h-75 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="65%"
                  outerRadius="85%"
                  paddingAngle={3}
                  stroke="none"
                  shape={(props) => (
                    <Sector
                      {...props}
                      fill={COLORS[props.index % COLORS.length]}
                    />
                  )}
                />

                <Tooltip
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
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold tabular-nums">
                {totalRequests.toLocaleString()}
              </span>
              <span className="text-xs text-muted-foreground">
                Total Requests
              </span>
            </div>
          </div>
        )}

        {!isEmpty && (
          <div className="mt-2 flex flex-wrap justify-center gap-5">
            {chartData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-2">
                <span
                  className="size-2.5 rounded-full"
                  style={{
                    backgroundColor: COLORS[index % COLORS.length],
                  }}
                />

                <span className="text-xs text-muted-foreground">
                  {entry.name}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
