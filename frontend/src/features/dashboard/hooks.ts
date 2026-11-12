import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from './api'

export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: ['dashboard', 'summary'] as const,
  charts: ['dashboard', 'charts'] as const,
  activity: ['dashboard', 'activity'] as const,
}

/** Summary refreshes every minute so the "today" numbers stay current. */
export const useDashboardSummary = () =>
  useQuery({ queryKey: dashboardKeys.summary, queryFn: dashboardApi.summary, refetchInterval: 60_000 })

export const useDashboardCharts = () => useQuery({ queryKey: dashboardKeys.charts, queryFn: dashboardApi.charts, staleTime: 5 * 60_000 })

export const useRecentActivity = () =>
  useQuery({ queryKey: dashboardKeys.activity, queryFn: dashboardApi.recentActivity, refetchInterval: 60_000 })
