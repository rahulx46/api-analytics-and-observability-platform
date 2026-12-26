import { clsx } from "clsx";

export function cn(...inputs) {
  return clsx(inputs);
}

export function getMethodColor(method) {
  const palette = {
    GET: {
      background: "rgba(59, 130, 246, 0.10)",
      color: "#3B82F6",
      borderColor: "rgba(59, 130, 246, 0.25)",
    },
    POST: {
      background: "rgba(34, 197, 94, 0.10)",
      color: "#16A34A",
      borderColor: "rgba(34, 197, 94, 0.25)",
    },
    PUT: {
      background: "rgba(234, 179, 8, 0.10)",
      color: "#CA8A04",
      borderColor: "rgba(234, 179, 8, 0.25)",
    },
    DELETE: {
      background: "rgba(239, 68, 68, 0.10)",
      color: "#DC2626",
      borderColor: "rgba(239, 68, 68, 0.25)",
    },
    PATCH: {
      background: "rgba(249, 115, 22, 0.10)",
      color: "#EA580C",
      borderColor: "rgba(249, 115, 22, 0.25)",
    },
  };

  return (
    palette[method?.toUpperCase()] ?? {
      background: "rgba(115, 115, 115, 0.10)",
      color: "#737373",
      borderColor: "rgba(115, 115, 115, 0.25)",
    }
  );
}

export function getStatusVariant(status) {
  if (status >= 200 && status < 300) return "success";
  if (status >= 400 && status < 500) return "warning";

  return "destructive";
}
