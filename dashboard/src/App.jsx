import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";

import Login from "./components/Login.jsx";
import { authApi } from "./api/api.js";
import { DashboardLayout } from "./components/layout";
import { ThemeProvider } from "./contexts/ThemeContext.jsx";
import { ToastProvider } from "./contexts/ToastContext.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";

const SuperAdminOverviewPage = lazy(() =>
  import("./pages/SuperAdminOverviewPage.jsx").then((m) => ({
    default: m.SuperAdminOverviewPage,
  })),
);

const SettingsPage = lazy(() =>
  import("./pages/SettingsPage.jsx").then((m) => ({ default: m.SettingsPage })),
);

const OrganizationDetailsPage = lazy(
  () => import("./pages/OrganizationDetailsPage.jsx"),
);

const OrganizationWorkspacePage = lazy(
  () => import("./pages/OrganizationWorkspacePage.jsx"),
);

const UsersPage = lazy(() =>
  import("./pages/UsersPage.jsx").then((m) => ({ default: m.UsersPage })),
);

const ApiKeysPage = lazy(() =>
  import("./pages/ApiKeysPage.jsx").then((m) => ({ default: m.ApiKeysPage })),
);

const pageFallback = (
  <div className="grid min-h-[60vh] place-items-center text-sm text-muted-foreground">
    Loading…
  </div>
);

function AuthGate() {
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const [user, setUser] = useState(null);

  const queryClient = useQueryClient();

  useEffect(() => {
    const controller = new AbortController();

    authApi
      .getProfile({ signal: controller.signal })
      .then((response) => {
        if (response.success && response.data) {
          setUser(response.data);
          setIsAuthenticated(true);
        } else {
          setUser(null);
          setIsAuthenticated(false);
        }
      })
      .catch((err) => {
        if (err.name !== "CanceledError" && err.name !== "AbortError") {
          setUser(null);
          setIsAuthenticated(false);
        }
      });

    return () => controller.abort();
  }, []);

  const handleLoginSuccess = async () => {
    try {
      const response = await authApi.getProfile();

      if (!response.success || !response.data) {
        throw new Error("Unable to fetch user profile");
      }

      setUser(response.data);
      setIsAuthenticated(true);
    } catch {
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  const handleLogout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Continue clearing local session state.
    }

    queryClient.clear();
    setUser(null);
    setIsAuthenticated(false);
  }, [queryClient]);

  useEffect(() => {
    if (isAuthenticated !== true) return;

    const handle401 = () => {
      queryClient.clear();
      setUser(null);
      setIsAuthenticated(false);
    };

    window.addEventListener("auth:unauthorized", handle401);

    return () => window.removeEventListener("auth:unauthorized", handle401);
  }, [isAuthenticated, queryClient]);

  if (isAuthenticated === null) {
    return (
      <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">
        Checking authentication…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const role = user?.role;
  const isSuperAdmin = role === "super_admin";
  const isClientAdmin = role === "client_admin";
  const isClientViewer = role === "client_viewer";
  const isClientUser = isClientAdmin || isClientViewer;

  return (
    <DashboardLayout onLogout={handleLogout} user={user}>
      <Suspense fallback={pageFallback}>
        <Routes>
          <Route
            path="/"
            element={
              isSuperAdmin ? (
                <SuperAdminOverviewPage />
              ) : isClientUser ? (
                <OrganizationWorkspacePage user={user} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route path="/settings" element={<SettingsPage />} />

          {/* Super Admin selected organization */}
          <Route
            path="/clients/:clientId"
            element={
              isSuperAdmin ? (
                <OrganizationDetailsPage />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />

          <Route
            path="/clients/:clientId/users"
            element={isSuperAdmin ? <UsersPage /> : <Navigate to="/" replace />}
          />

          <Route
            path="/clients/:clientId/api-keys"
            element={
              isSuperAdmin ? <ApiKeysPage /> : <Navigate to="/" replace />
            }
          />

          {/* Client Admin management pages */}
          <Route
            path="/users"
            element={
              isClientAdmin ? <UsersPage /> : <Navigate to="/" replace />
            }
          />

          <Route
            path="/api-keys"
            element={
              isClientAdmin ? <ApiKeysPage /> : <Navigate to="/" replace />
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </DashboardLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <BrowserRouter>
            <AuthGate />
          </BrowserRouter>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
