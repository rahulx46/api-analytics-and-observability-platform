import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Building2, Plus, RefreshCw, Globe, Mail } from "lucide-react";

import { clientApi } from "@/api/api.js";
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

const CLIENTS_QUERY_KEY = ["clients"];

const initialForm = {
  name: "",
  email: "",
  description: "",
  website: "",
};

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

export function ClientsPage() {
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: CLIENTS_QUERY_KEY,
    queryFn: () => clientApi.getClients({ page: 1, limit: 50 }),
  });

  const clients = data?.data?.clients ?? [];

  const createMutation = useMutation({
    mutationFn: clientApi.createClient,

    onSuccess: async () => {
      toast("Client onboarded successfully.", "success");

      setForm(initialForm);
      setShowForm(false);

      await queryClient.invalidateQueries({
        queryKey: CLIENTS_QUERY_KEY,
      });
    },

    onError: (error) => {
      toast(getErrorMessage(error), "error");
    },
  });

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    createMutation.mutate({
      name: form.name.trim(),
      email: form.email.trim(),
      description: form.description.trim(),
      website: form.website.trim(),
    });
  };

  const handleOrganizationNavigation = (clientId) => {
    navigate(`/clients/${clientId}`);
  };

  if (isPending || (isError && !data)) {
    return (
      <PageStatus
        isLoading={isPending}
        error={error}
        onRetry={refetch}
        loadingText="Loading clients..."
        errorText="Failed to load clients"
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>

          <p className="text-sm text-muted-foreground">
            Manage organizations registered on the platform.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Refresh clients"
          >
            <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
          </Button>

          <Button onClick={() => setShowForm((prev) => !prev)}>
            <Plus size={16} />
            Onboard Client
          </Button>
        </div>
      </div>

      {/* Onboarding form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Onboard a new client</CardTitle>
            <CardDescription>
              Register a new organization on the platform.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="client-name" className="text-sm font-medium">
                    Organization name *
                  </label>

                  <Input
                    id="client-name"
                    name="name"
                    placeholder="e.g. Lenovo"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="client-email" className="text-sm font-medium">
                    Contact email *
                  </label>

                  <Input
                    id="client-email"
                    name="email"
                    type="email"
                    placeholder="admin@company.com"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="client-website"
                    className="text-sm font-medium"
                  >
                    Website
                  </label>

                  <Input
                    id="client-website"
                    name="website"
                    type="url"
                    placeholder="https://company.com"
                    value={form.website}
                    onChange={handleChange}
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="client-description"
                    className="text-sm font-medium"
                  >
                    Description
                  </label>

                  <Input
                    id="client-description"
                    name="description"
                    placeholder="Brief organization description"
                    value={form.description}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowForm(false);
                    setForm(initialForm);
                  }}
                  disabled={createMutation.isPending}
                >
                  Cancel
                </Button>

                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Creating..." : "Create Client"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Client list */}
      <Card>
        <CardHeader>
          <CardTitle>Registered Organizations</CardTitle>
          <CardDescription>
            {data?.data?.pagination?.total ?? clients.length} organizations
            registered on the platform.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {clients.length === 0 ? (
            <div className="flex min-h-40 flex-col items-center justify-center gap-2 text-center">
              <Building2 size={28} className="text-muted-foreground" />

              <p className="text-sm font-medium">No clients registered yet.</p>

              <p className="text-xs text-muted-foreground">
                Onboard your first organization to get started.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="px-3 py-3 font-medium">Organization</th>
                    <th className="px-3 py-3 font-medium">Contact</th>
                    <th className="px-3 py-3 font-medium">Website</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 font-medium">Created</th>
                  </tr>
                </thead>

                <tbody>
                  {clients.map((client) => (
                    <tr
                      key={client._id}
                      onClick={() => handleOrganizationNavigation(client._id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          handleOrganizationNavigation(client._id);
                        }
                      }}
                      tabIndex={0}
                      role="link"
                      aria-label={`View ${client.name} organization details`}
                      className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                            <Building2
                              size={17}
                              className="text-muted-foreground"
                            />
                          </div>

                          <div className="min-w-0">
                            <p className="font-medium">{client.name}</p>

                            <p className="text-xs text-muted-foreground">
                              {client.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-4">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Mail size={14} />
                          <span>{client.email}</span>
                        </div>
                      </td>

                      <td className="px-3 py-4">
                        {client.website ? (
                          <a
                            href={client.website}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(event) => event.stopPropagation()}
                            onKeyDown={(event) => event.stopPropagation()}
                            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
                          >
                            <Globe size={14} />
                            Visit
                          </a>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={
                            client.isActive
                              ? "rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600"
                              : "rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                          }
                        >
                          {client.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 text-muted-foreground">
                        {client.createdAt
                          ? new Date(client.createdAt).toLocaleDateString()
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
