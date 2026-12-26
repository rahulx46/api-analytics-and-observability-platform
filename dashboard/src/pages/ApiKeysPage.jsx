import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Copy, KeyRound, Plus, RefreshCw } from "lucide-react";

import { clientApi } from "@/api/api.js";
import { useCurrentClientQuery } from "@/hooks/userDashboardQueries.js";
import { useToast } from "@/contexts/ToastContext.jsx";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Button,
  Input,
  PageStatus,
} from "@/components/ui";

const initialForm = {
  name: "",
  description: "",
  environment: "production",
};

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

export function ApiKeysPage() {
  const { clientId: routeClientId } = useParams();
  const navigate = useNavigate();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState("");

  const toast = useToast();
  const queryClient = useQueryClient();

  const {
    data: clientData,
    isPending: isClientPending,
    isError: isClientError,
    error: clientError,
    refetch: refetchClient,
  } = useCurrentClientQuery({
    enabled: !routeClientId,
  });

  const clientId = routeClientId || clientData?.data?._id;

  const API_KEYS_QUERY_KEY = ["clientApiKeys", clientId];

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: API_KEYS_QUERY_KEY,
    queryFn: () => clientApi.getClientApiKeys(clientId),
    enabled: Boolean(clientId),
  });

  const apiKeys = data?.data ?? [];

  const createMutation = useMutation({
    mutationFn: (keyData) => clientApi.createApiKey(clientId, keyData),

    onSuccess: async (response) => {
      const createdKey = response?.data?.keyValue;

      setNewlyCreatedKey(createdKey || "");
      setForm(initialForm);
      setShowForm(false);

      toast("API key created successfully.", "success");

      await queryClient.invalidateQueries({
        queryKey: API_KEYS_QUERY_KEY,
      });
    },

    onError: (error) => {
      toast(getErrorMessage(error), "error");
    },
  });

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleFormToggle = () => {
    if (createMutation.isPending) return;

    if (showForm) {
      setForm(initialForm);
    }

    setShowForm((previous) => !previous);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    createMutation.mutate({
      name: form.name.trim(),
      description: form.description.trim(),
      environment: form.environment,
    });
  };

  const handleCopyKey = async () => {
    try {
      await navigator.clipboard.writeText(newlyCreatedKey);
      toast("API key copied to clipboard.", "success");
    } catch {
      toast("Unable to copy the API key.", "error");
    }
  };

  const isLoading =
    (!routeClientId && isClientPending) || (Boolean(clientId) && isPending);

  const pageError =
    !routeClientId && isClientError
      ? clientError
      : isError && !data
        ? error
        : null;

  if (isLoading || pageError) {
    return (
      <PageStatus
        isLoading={isLoading}
        error={pageError}
        onRetry={() => {
          if (!routeClientId && isClientError) {
            refetchClient();
          } else {
            refetch();
          }
        }}
        loadingText="Loading API keys..."
        errorText="Failed to load API keys"
      />
    );
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() =>
          navigate(routeClientId ? `/clients/${routeClientId}` : "/")
        }
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to Overview
      </button>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">API Keys</h1>
          <p className="text-sm text-muted-foreground">
            Create and manage API keys for your organization.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Refresh API keys"
          >
            <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
          </Button>

          <Button
            onClick={handleFormToggle}
            disabled={createMutation.isPending}
            variant={showForm ? "outline" : "default"}
          >
            {showForm ? <ArrowLeft size={16} /> : <Plus size={16} />}
            {showForm ? "Back" : "Create API Key"}
          </Button>
        </div>
      </div>

      {newlyCreatedKey && (
        <Card>
          <CardHeader>
            <CardTitle>API key created</CardTitle>
            <CardDescription>
              Copy and securely store this key now. It will not be shown again.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="flex flex-col gap-3 sm:flex-row">
              <code className="min-w-0 flex-1 break-all rounded-md bg-muted p-3 text-sm">
                {newlyCreatedKey}
              </code>

              <Button onClick={handleCopyKey} variant="outline">
                <Copy size={16} />
                Copy key
              </Button>
            </div>

            <div className="mt-3 flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setNewlyCreatedKey("")}
              >
                Dismiss
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Create an API key</CardTitle>
            <CardDescription>
              Generate a key for an instrumented application or service.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="key-name" className="text-sm font-medium">
                    Key name *
                  </label>
                  <Input
                    id="key-name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g. Production Backend"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="key-environment"
                    className="text-sm font-medium"
                  >
                    Environment *
                  </label>
                  <select
                    id="key-environment"
                    name="environment"
                    value={form.environment}
                    onChange={handleChange}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="development">Development</option>
                    <option value="staging">Staging</option>
                    <option value="production">Production</option>
                    <option value="testing">Testing</option>
                  </select>
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <label
                    htmlFor="key-description"
                    className="text-sm font-medium"
                  >
                    Description
                  </label>
                  <Input
                    id="key-description"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Describe where this key will be used"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending
                    ? "Creating..."
                    : "Generate API Key"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Organization API Keys</CardTitle>
          <CardDescription>
            {apiKeys.length} API keys registered.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {apiKeys.length === 0 ? (
            <div className="flex min-h-40 flex-col items-center justify-center gap-2 text-center">
              <KeyRound size={28} className="text-muted-foreground" />
              <p className="text-sm font-medium">No API keys found.</p>
              <p className="text-xs text-muted-foreground">
                Create an API key to connect an application.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="px-3 py-3 font-medium">Name</th>
                    <th className="px-3 py-3 font-medium">Environment</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 font-medium">Created</th>
                    <th className="px-3 py-3 font-medium">Expires</th>
                  </tr>
                </thead>

                <tbody>
                  {apiKeys.map((key) => (
                    <tr
                      key={key._id || key.keyId}
                      className="border-b border-border last:border-0"
                    >
                      <td className="px-3 py-4">
                        <p className="font-medium">{key.name}</p>

                        {key.keyId && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            ID: {key.keyId.slice(0, 8)}
                          </p>
                        )}

                        {key.description && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {key.description}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-4">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize">
                          {key.environment || "production"}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={
                            key.isActive
                              ? "rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600"
                              : "rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                          }
                        >
                          {key.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 text-muted-foreground">
                        {key.createdAt
                          ? new Date(key.createdAt).toLocaleDateString()
                          : "—"}
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 text-muted-foreground">
                        {key.expiresAt
                          ? new Date(key.expiresAt).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
