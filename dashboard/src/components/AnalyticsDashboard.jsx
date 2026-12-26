import { useDashboardQuery } from "@/hooks/userDashboardQueries.js";

import StatsGrid from "@/components/StatsGrid.jsx";
import TopEndpoints from "@/components/TopEndpoints.jsx";
import { ApiHitsChart, StatusDistributionChart } from "@/components/charts";
import { PageStatus } from "@/components/ui";

export default function AnalyticsDashboard({ clientId }) {
  const { data, isPending, isError, error, refetch } = useDashboardQuery({
    clientId,
  });

  const stats = data?.data?.stats;
  const topEndpoints = data?.data?.topEndpoints ?? [];

  if (isPending || (!stats && isError)) {
    return (
      <PageStatus
        isLoading={isPending}
        error={error || (!isPending && !stats)}
        onRetry={refetch}
        loadingText="Loading dashboard..."
        errorText="Failed to load dashboard data"
      />
    );
  }

  if (!stats) {
    return (
      <PageStatus
        error={new Error("Dashboard statistics are unavailable")}
        onRetry={refetch}
        errorText="Dashboard statistics are unavailable"
      />
    );
  }

  const statusData = {
    labels: ["Success (2xx)", "Errors (4xx/5xx)"],
    values: [stats.successHits ?? 0, stats.errorHits ?? 0],
  };

  return (
    <div className="space-y-6">
      <StatsGrid stats={stats} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ApiHitsChart stats={stats} />
        <StatusDistributionChart data={statusData} />
      </div>

      <TopEndpoints endpoints={topEndpoints} />
    </div>
  );
}
