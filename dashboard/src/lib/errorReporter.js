const isDev = import.meta.env.DEV;
const endpoint = import.meta.env.VITE_ERROR_REPORT_URL;

export function reportError(error, context = {}) {
  if (isDev) {
    console.error("[ErrorReporter]", error, context);
    return;
  }

  if (!endpoint || typeof navigator.sendBeacon !== "function") {
    return;
  }

  const payload = {
    message: error?.message ?? String(error),
    stack: error?.stack ?? null,
    context,
    timestamp: new Date().toISOString(),
  };

  try {
    const blob = new Blob([JSON.stringify(payload)], {
      type: "application/json",
    });

    const queued = navigator.sendBeacon(endpoint, blob);

    if (!queued) {
      console.warn("[ErrorReporter] Unable to queue error report");
    }
  } catch (reportingError) {
    console.warn("[ErrorReporter] Error reporting failed", reportingError);
  }
}
