import { QueryClient } from '@tanstack/react-query'
import axios from 'axios'

/**
 * TanStack Query defaults:
 * - don't retry 4xx errors (they won't fix themselves)
 * - retry network / 5xx errors once
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (axios.isAxiosError(error) && error.response && error.response.status < 500) return false
        return failureCount < 1
      },
    },
    mutations: {
      retry: false,
    },
  },
})
