import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, RefreshCw, Users } from "lucide-react";

import { clientApi } from "@/api/api.js";
import {
  useCurrentClientQuery,
  useClientUsersQuery,
} from "@/hooks/userDashboardQueries.js";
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
  username: "",
  email: "",
  password: "",
  role: "client_viewer",
};

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

export function UsersPage() {
  const { clientId: routeClientId } = useParams();
  const navigate = useNavigate();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);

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

  const { data, isPending, isError, error, refetch, isFetching } =
    useClientUsersQuery(clientId, {
      enabled: Boolean(clientId),
    });

  const users = data?.data ?? [];

  const createMutation = useMutation({
    mutationFn: (userData) => clientApi.createClientUser(clientId, userData),

    onSuccess: async () => {
      setForm(initialForm);
      setShowForm(false);

      toast("User created successfully.", "success");

      await queryClient.invalidateQueries({
        queryKey: ["clientUsers", clientId],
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
      username: form.username.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    });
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
        loadingText="Loading users..."
        errorText="Failed to load users"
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
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground">
            Manage users in your organization.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Refresh users"
          >
            <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
          </Button>

          <Button
            onClick={handleFormToggle}
            disabled={createMutation.isPending}
            variant={showForm ? "outline" : "default"}
          >
            {showForm ? <ArrowLeft size={16} /> : <Plus size={16} />}
            {showForm ? "Back" : "Create User"}
          </Button>
        </div>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Create a user</CardTitle>
            <CardDescription>
              Add a new user to your organization.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label
                    htmlFor="user-username"
                    className="text-sm font-medium"
                  >
                    Username *
                  </label>
                  <Input
                    id="user-username"
                    name="username"
                    value={form.username}
                    onChange={handleChange}
                    placeholder="Enter username"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="user-email" className="text-sm font-medium">
                    Email *
                  </label>
                  <Input
                    id="user-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Enter email"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="user-password"
                    className="text-sm font-medium"
                  >
                    Password *
                  </label>
                  <Input
                    id="user-password"
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Enter password"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="user-role" className="text-sm font-medium">
                    Role *
                  </label>
                  <select
                    id="user-role"
                    name="role"
                    value={form.role}
                    onChange={handleChange}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="client_viewer">Client Viewer</option>
                    <option value="client_admin">Client Admin</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Creating..." : "Create User"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Organization Users</CardTitle>
          <CardDescription>{users.length} users registered.</CardDescription>
        </CardHeader>

        <CardContent>
          {users.length === 0 ? (
            <div className="flex min-h-40 flex-col items-center justify-center gap-2 text-center">
              <Users size={28} className="text-muted-foreground" />
              <p className="text-sm font-medium">No users found.</p>
              <p className="text-xs text-muted-foreground">
                Create a user to get started.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="px-3 py-3 font-medium">Username</th>
                    <th className="px-3 py-3 font-medium">Email</th>
                    <th className="px-3 py-3 font-medium">Role</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((user) => (
                    <tr
                      key={user._id}
                      className="border-b border-border last:border-0"
                    >
                      <td className="px-3 py-4 font-medium">{user.username}</td>

                      <td className="px-3 py-4 text-muted-foreground">
                        {user.email}
                      </td>

                      <td className="px-3 py-4">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                          {user.role === "client_admin"
                            ? "Client Admin"
                            : "Client Viewer"}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={
                            user.isActive
                              ? "rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600"
                              : "rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                          }
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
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
