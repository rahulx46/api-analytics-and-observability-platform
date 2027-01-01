import { Card, CardContent } from "./ui";
import {
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Zap,
} from "lucide-react";

function StatsGrid({ stats = {} }) {
  const totalHits = Number(stats.totalHits ?? 0);
  const avgLatency = Number(stats.avgLatency ?? 0);
  const errorRate = Number(stats.errorRate ?? 0);
  const errorHits = Number(stats.errorHits ?? 0);
  const successHits = Number(stats.successHits ?? 0);
  const uniqueServices = Number(stats.uniqueServices ?? 0);
  const uniqueEndpoints = Number(stats.uniqueEndpoints ?? 0);

  const successRate = 100 - errorRate;

  const statCards = [
    {
      title: "Total Hits",
      value: totalHits.toLocaleString(),
      subtitle: "Recorded API requests",
      icon: TrendingUp,
    },
    {
      title: "Average Latency",
      value: `${avgLatency.toFixed(2)} ms`,
      subtitle: "Response time",
      icon: Clock,
    },
    {
      title: "Error Rate",
      value: `${errorRate.toFixed(1)}%`,
      subtitle: `${errorHits.toLocaleString()} errors`,
      icon: AlertTriangle,
      valueClass: "text-red-600 dark:text-red-400",
    },
    {
      title: "Success Rate",
      value: `${successRate.toFixed(1)}%`,
      subtitle: `${successHits.toLocaleString()} successful requests`,
      icon: CheckCircle2,
      valueClass: "text-green-600 dark:text-green-400",
    },
    {
      title: "Unique Services",
      value: uniqueServices.toLocaleString(),
      subtitle: "Distinct services",
      icon: Layers,
    },
    {
      title: "Unique Endpoints",
      value: uniqueEndpoints.toLocaleString(),
      subtitle: "Distinct API endpoints",
      icon: Zap,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {statCards.map((stat) => {
        const Icon = stat.icon;

        return (
          <Card key={stat.title}>
            <CardContent className="flex items-center justify-between gap-4 px-5 pt-4 p-5">
              <div className="min-w-0 space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </p>

                <h3
                  className={`text-2xl font-semibold tracking-tight tabular-nums ${stat.valueClass ?? ""}`}
                >
                  {stat.value}
                </h3>

                <p className="text-xs text-muted-foreground">{stat.subtitle}</p>
              </div>

              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <Icon size={19} aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default StatsGrid;
