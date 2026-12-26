import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Settings, Zap, Users, KeyRound } from "lucide-react";

const bottomNavItems = [
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
  },
];

export function Sidebar({ isOpen, onClose, user }) {
  const role = user?.role;
  const location = useLocation();

  const clientId = location.pathname.match(/^\/clients\/([^/]+)/)?.[1];

  const isSuperAdmin = role === "super_admin";
  const isClientAdmin = role === "client_admin";
  const isInOrganization = isSuperAdmin && Boolean(clientId);

  const overviewHref = isInOrganization ? `/clients/${clientId}` : "/";

  const navItems = [
    {
      title: "Overview",
      href: overviewHref,
      icon: LayoutDashboard,
    },

    ...(isClientAdmin || isInOrganization
      ? [
          {
            title: "Users",
            href: isInOrganization ? `/clients/${clientId}/users` : "/users",
            icon: Users,
          },
          {
            title: "API Keys",
            href: isInOrganization
              ? `/clients/${clientId}/api-keys`
              : "/api-keys",
            icon: KeyRound,
          },
        ]
      : []),
  ];

  return (
    <>
      {isOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={onClose}
          aria-label="Close navigation menu"
        />
      )}

      <aside
        aria-label="Sidebar"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-200 ease-in-out",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Zap size={20} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold tracking-tight">
              API Observability
            </h2>
            <p className="text-xs text-muted-foreground">Analytics Platform</p>
          </div>
        </div>

        <nav
          className="flex-1 space-y-6 overflow-y-auto px-3 py-5"
          aria-label="Main navigation"
        >
          <div className="space-y-1">
            <p className="px-3 pb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Workspace
            </p>

            {navItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.href}
                  to={item.href}
                  end
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )
                  }
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.title}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-sidebar-border p-3">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.href}
                to={item.href}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )
                }
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.title}</span>
              </NavLink>
            );
          })}
        </div>
      </aside>
    </>
  );
}
