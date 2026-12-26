import { useState } from "react";
import { RefreshCw } from "lucide-react";

export default function RefreshButton({ onRefresh, disabled = false }) {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (isRefreshing || disabled) return;

    setIsRefreshing(true);
    const startTime = Date.now();

    try {
      await onRefresh();
    } finally {
      const elapsed = Date.now() - startTime;
      const remainingTime = Math.max(0, 400 - elapsed);

      await new Promise((resolve) => setTimeout(resolve, remainingTime));

      setIsRefreshing(false);
    }
  };

  const isLoading = isRefreshing || disabled;

  return (
    <button
      type="button"
      className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
      onClick={handleRefresh}
      disabled={isLoading}
      aria-label={
        isLoading ? "Refreshing dashboard data" : "Refresh dashboard data"
      }
    >
      <RefreshCw
        size={16}
        className={isLoading ? "animate-spin" : ""}
        aria-hidden="true"
      />

      <span className="hidden sm:inline">
        {isLoading ? "Refreshing..." : "Refresh"}
      </span>
    </button>
  );
}
