import { useState } from "react";
import { useQueryClient, useIsFetching } from "@tanstack/react-query";
import { Menu, X, LogOut, Clock } from "lucide-react";

import { Sidebar } from "./Sidebar";
import RefreshButton from "@/components/RefreshButton.jsx";
import { useDashboardQuery } from "@/hooks/userDashboardQueries.js";
import { QUERY_KEYS } from "@/constants";

const ROLE_LABELS = {
  super_admin: "Super Admin",
  client_admin: "Client Admin",
  client_viewer: "Client Viewer",
};

export function DashboardLayout({ children, onLogout, user }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  const queryClient = useQueryClient();

  const isFetching =
    useIsFetching({
      queryKey: QUERY_KEYS.DASHBOARD,
    }) > 0;

  const { dataUpdatedAt } = useDashboardQuery({
    notifyOnChangeProps: ["dataUpdatedAt"],
  });

  const lastUpdated = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "--";

  const displayName = user?.name || user?.username || "User";
  const displayRole = ROLE_LABELS[user?.role] || user?.role || "";
  const avatarInitial = displayName.charAt(0).toUpperCase();

  const handleRefresh = async () => {
    await queryClient.invalidateQueries({
      queryKey: QUERY_KEYS.DASHBOARD,
    });
  };

  const handleLogout = () => {
    setShowLogoutDialog(false);
    onLogout();
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={user}
      />

      <div className="min-h-screen min-w-0 lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center border-b border-border bg-background/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex w-full min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border hover:bg-accent lg:hidden"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-label={sidebarOpen ? "Close menu" : "Open menu"}
                aria-expanded={sidebarOpen}
              >
                {sidebarOpen ? (
                  <X size={18} aria-hidden="true" />
                ) : (
                  <Menu size={18} aria-hidden="true" />
                )}
              </button>

              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-sm font-semibold text-foreground"
                  aria-hidden="true"
                >
                  {avatarInitial}
                </div>

                <div className="flex min-w-0 flex-col justify-center">
                  <span className="truncate text-sm font-semibold leading-5">
                    {displayName}
                  </span>
                  <span className="truncate text-xs leading-4 text-muted-foreground">
                    {displayRole}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div className="hidden items-center gap-2 text-xs text-muted-foreground md:flex">
                <Clock size={15} aria-hidden="true" />
                <span>Updated: {lastUpdated}</span>
              </div>

              <RefreshButton onRefresh={handleRefresh} disabled={isFetching} />

              <button
                type="button"
                className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-accent"
                onClick={() => setShowLogoutDialog(true)}
                aria-label="Log out"
              >
                <LogOut size={16} aria-hidden="true" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        <main className="min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {showLogoutDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowLogoutDialog(false);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            aria-describedby="logout-description"
            className="w-full max-w-sm rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xl"
          >
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-muted text-foreground">
              <LogOut size={17} aria-hidden="true" />
            </div>

            <h2 id="logout-title" className="text-lg font-semibold">
              Confirm Logout
            </h2>

            <p
              id="logout-description"
              className="mt-2 text-sm text-muted-foreground"
            >
              Are you sure you want to log out of your account?
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-accent"
                onClick={() => setShowLogoutDialog(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90"
                onClick={handleLogout}
              >
                <LogOut size={15} aria-hidden="true" />
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
