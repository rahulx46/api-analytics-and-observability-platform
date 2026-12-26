import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Building2 } from "lucide-react";

import { clientApi } from "@/api/api.js";
import AnalyticsDashboard from "@/components/AnalyticsDashboard.jsx";
import { PageStatus } from "@/components/ui";

const CLIENTS_QUERY_KEY = ["clients"];

function OrganizationDetailsPage() {
  const { clientId } = useParams();
  const navigate = useNavigate();

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: [...CLIENTS_QUERY_KEY, "super-admin-overview"],
    queryFn: () => clientApi.getClients({ page: 1, limit: 50 }),
  });

  const clients = data?.data?.clients ?? [];
  const client = clients.find((organization) => organization._id === clientId);

  if (isPending || (isError && !data)) {
    return (
      <PageStatus
        isLoading={isPending}
        error={error}
        onRetry={refetch}
        loadingText="Loading organization..."
        errorText="Failed to load organization details"
      />
    );
  }

  if (!client) {
    return (
      <PageStatus
        error={new Error("Organization not found")}
        onRetry={refetch}
        errorText="Organization not found."
      />
    );
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate("/")}
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to Organizations
      </button>

      <div className="flex items-center gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted">
          <Building2
            size={24}
            className="text-muted-foreground"
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">
            {client.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organization overview
          </p>
        </div>

        <span
          className={
            client.isActive
              ? "ml-auto w-fit rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600"
              : "ml-auto w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
          }
        >
          {client.isActive ? "Active" : "Inactive"}
        </span>
      </div>

      <AnalyticsDashboard clientId={clientId} />
    </div>
  );
}

export default OrganizationDetailsPage;
