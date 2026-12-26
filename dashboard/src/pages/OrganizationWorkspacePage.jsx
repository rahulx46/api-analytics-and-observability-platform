import { useCurrentClientQuery } from "@/hooks/userDashboardQueries.js";

import AnalyticsDashboard from "@/components/AnalyticsDashboard.jsx";
import { PageStatus } from "@/components/ui";

export default function OrganizationWorkspacePage() {
  const { data, isPending, isError, error, refetch } = useCurrentClientQuery();

  const client = data?.data;

  if (isPending || isError || !client) {
    return (
      <PageStatus
        isLoading={isPending}
        error={error || (!isPending && !client)}
        onRetry={refetch}
        loadingText="Loading organization..."
        errorText="Failed to load organization details"
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{client.name}</h1>
      </div>

      <AnalyticsDashboard clientId={client._id} />
    </div>
  );
}
