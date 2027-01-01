import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { clientApi } from "@/api/api.js";
import {
  useDashboardQuery,
  useCurrentClientQuery,
} from "@/hooks/userDashboardQueries.js";

import StatsGrid from "@/components/StatsGrid.jsx";
import TopEndpoints from "@/components/TopEndpoints.jsx";
import { ApiHitsChart, StatusDistributionChart } from "@/components/charts";

import {
  PageStatus,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
} from "@/components/ui";

export function OverviewPage({ user }) {
  const isSuperAdmin = user?.role === "super_admin";

  // Fetch the authenticated user's organization
  const {
    data: currentClientData,
    isPending: clientPending,
    isError: clientError,
    error: currentClientError,
    refetch: refetchCurrentClient,
  } = useCurrentClientQuery({
    enabled: !isSuperAdmin,
  });

  const currentClient = currentClientData?.data;
  const clientId = currentClient?._id;

  // Fetch analytics for the authenticated user's organization
  const { data, isPending, isError, error, refetch } = useDashboardQuery({
    clientId,
    enabled: !isSuperAdmin && Boolean(clientId),
  });

  // Fetch organizations for Super Admin
  const {
    data: clientsData,
    isPending: clientsPending,
    isError: clientsError,
    refetch: refetchClients,
  } = useQuery({
    queryKey: ["clients", "overview"],
    queryFn: () => clientApi.getClients({ page: 1, limit: 5 }),
    enabled: isSuperAdmin,
  });

  const stats = data?.data?.stats;
  const topEndpoints = data?.data?.topEndpoints ?? [];

  const clients = clientsData?.data?.clients ?? [];
  const totalClients = clientsData?.data?.pagination?.total ?? clients.length;

  // Handle organization loading and errors for client users
  if (!isSuperAdmin && clientPending) {
    return (
      <PageStatus isLoading={true} loadingText="Loading organization..." />
    );
  }

  if (!isSuperAdmin && clientError) {
    return (
      <PageStatus
        error={currentClientError}
        onRetry={refetchCurrentClient}
        errorText="Failed to load organization"
      />
    );
  }

  if (!isSuperAdmin && !clientId) {
    return (
      <PageStatus
        error={new Error("Organization information is unavailable")}
        onRetry={refetchCurrentClient}
        errorText="Organization information is unavailable"
      />
    );
  }

  if (!isSuperAdmin && isPending) {
    return <PageStatus isLoading={true} loadingText="Loading dashboard..." />;
  }

  if (!isSuperAdmin && isError) {
    return (
      <PageStatus
        error={error}
        onRetry={refetch}
        errorText="Failed to load dashboard data"
      />
    );
  }

  if (!stats && !isSuperAdmin) {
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
    values: [stats?.successHits ?? 0, stats?.errorHits ?? 0],
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>

        <p className="text-sm text-muted-foreground">
          {isSuperAdmin
            ? "Monitor platform-wide API traffic and organization activity."
            : `Monitor API traffic and performance for ${currentClient.name}.`}
        </p>
      </div>

      {!isSuperAdmin && (
        <>
          <StatsGrid stats={stats} />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ApiHitsChart stats={stats} />
            <StatusDistributionChart data={statusData} />
          </div>

          <TopEndpoints endpoints={topEndpoints} />
        </>
      )}

      {isSuperAdmin && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Organizations</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                {totalClients} organizations on the platform
              </p>
            </div>

            <Link
              to="/clients"
              className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              View all
            </Link>
          </CardHeader>

          <CardContent>
            {clientsPending ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Loading organizations...
              </p>
            ) : clientsError ? (
              <div className="py-6 text-center">
                <p className="text-sm text-destructive">
                  Failed to load organizations.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => refetchClients()}
                >
                  Retry
                </Button>
              </div>
            ) : clients.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No organizations found.
              </p>
            ) : (
              <div className="divide-y">
                {clients.map((client) => (
                  <Link
                    key={client._id}
                    to={`/clients/${client._id}`}
                    className="flex flex-col gap-2 py-4 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between sm:px-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {client.name}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {client.email || "No contact email"}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">
                        {client.status || "—"}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        View →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
