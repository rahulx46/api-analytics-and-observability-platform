import { Loader2, AlertCircle } from "lucide-react";
import { Button } from "./Button";

export function PageStatus({
  isLoading,
  error,
  onRetry,
  loadingText = "Loading...",
  errorText = "Failed to load data",
}) {
  if (isLoading) {
    return (
      <div className="flex min-h-60 flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
        <p className="text-sm">{loadingText}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex min-h-60 flex-col items-center justify-center gap-3 text-center"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle size={22} aria-hidden="true" />
        </div>

        <p className="text-base font-semibold">{errorText}</p>

        <p className="text-sm text-muted-foreground">
          Please check your connection and try again.
        </p>

        {onRetry && (
          <Button variant="outline" onClick={onRetry}>
            Retry
          </Button>
        )}
      </div>
    );
  }

  return null;
}
