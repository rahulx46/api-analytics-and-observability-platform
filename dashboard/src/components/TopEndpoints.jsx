import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui";

import {
  BarChart3,
  TrendingUp,
  Clock,
  AlertCircle,
  Activity,
} from "lucide-react";

import { getMethodColor } from "@/lib/utils";

function formatNumber(value, decimals = 0) {
  const number = Number(value);
  return Number.isFinite(number)
    ? number.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : (0).toFixed(decimals);
}

function TopEndpoints({ endpoints = [] }) {
  if (!endpoints.length) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <BarChart3 size={18} aria-hidden="true" />
            </div>
            <div>
              <CardTitle>Top Endpoints</CardTitle>
              <CardDescription>Most active API endpoints</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="flex min-h-60 flex-col items-center justify-center gap-2 text-center">
            <Activity
              size={28}
              className="text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm font-medium">No data available yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Endpoint statistics will appear here once traffic is recorded.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <BarChart3 size={18} aria-hidden="true" />
            </div>
            <div>
              <CardTitle>Top Endpoints</CardTitle>
              <CardDescription>
                Most active API endpoints by hit count
              </CardDescription>
            </div>
          </div>

          <Badge variant="secondary">
            <TrendingUp size={14} className="mr-1" aria-hidden="true" />
            Top {endpoints.length}
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <div className="divide-y divide-border">
          {endpoints.map((endpoint, index) => {
            const methodColor = getMethodColor(endpoint.method);

            return (
              <div
                key={`${endpoint.endpoint}-${endpoint.method}-${endpoint.serviceName ?? index}`}
                className="py-5 first:pt-0 last:pb-0"
              >
                <div className="flex items-start gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-medium text-muted-foreground">
                    {index + 1}
                  </span>

                  <div className="min-w-0 flex-1 space-y-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <code className="break-all text-sm font-medium">
                        {endpoint.endpoint || "Unknown endpoint"}
                      </code>

                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          style={{
                            backgroundColor: methodColor.background,
                            color: methodColor.color,
                            borderColor: methodColor.borderColor,
                          }}
                        >
                          {endpoint.method || "UNKNOWN"}
                        </Badge>

                        {endpoint.serviceName && (
                          <Badge variant="secondary">
                            <Activity
                              size={12}
                              className="mr-1"
                              aria-hidden="true"
                            />
                            {endpoint.serviceName}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <Metric
                        icon={TrendingUp}
                        label="Hits"
                        value={formatNumber(endpoint.totalHits)}
                      />

                      <Metric
                        icon={Clock}
                        label="Avg Latency"
                        value={`${formatNumber(endpoint.avgLatency, 2)} ms`}
                      />

                      <Metric
                        icon={AlertCircle}
                        label="Error Rate"
                        value={`${formatNumber(endpoint.errorRate, 1)}%`}
                        valueClass="text-red-600 dark:text-red-400"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function Metric({ icon: Icon, label, value, valueClass = "" }) {
  return (
    <div className="flex items-center gap-2">
      <Icon
        size={16}
        className="shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`text-sm font-medium tabular-nums ${valueClass}`}>
          {value}
        </p>
      </div>
    </div>
  );
}

export default TopEndpoints;
