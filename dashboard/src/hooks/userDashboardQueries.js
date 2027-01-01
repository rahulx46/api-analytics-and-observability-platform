import { useQuery } from "@tanstack/react-query";

import { analyticsApi, clientApi } from "@/api/api";
import { QUERY_KEYS, REFETCH_INTERVAL } from "@/constants";

/**
 * Fetches dashboard analytics data.
 * @param {Object} options - Query options, including an optional clientId.
 * @returns {Object} React Query result.
 */
export function useDashboardQuery(options = {}) {
  const { clientId, ...queryOptions } = options;

  return useQuery({
    queryKey: clientId
      ? [...QUERY_KEYS.DASHBOARD, clientId]
      : QUERY_KEYS.DASHBOARD,

    queryFn: () =>
      analyticsApi.getDashboard(clientId ? { clientId } : undefined),

    refetchInterval: REFETCH_INTERVAL,
    ...queryOptions,
  });
}

/**
 * Fetches the organization associated with the authenticated user.
 * @param {Object} options - Additional React Query options.
 * @returns {Object} React Query result.
 */
export function useCurrentClientQuery(options = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.CURRENT_CLIENT,
    queryFn: clientApi.getCurrentClient,
    ...options,
  });
}

/**
 * Fetches all users belonging to a specific client.
 * @param {string} clientId - The organization ID.
 * @param {Object} options - Additional React Query options.
 * @returns {Object} React Query result.
 */
export function useClientUsersQuery(clientId, options = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.CLIENT_USERS, clientId],
    queryFn: () => clientApi.getClientUsers(clientId),
    enabled: Boolean(clientId),
    ...options,
  });
}
