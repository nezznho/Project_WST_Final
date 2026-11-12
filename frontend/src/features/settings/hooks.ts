import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { settingsApi } from './api'

export const settingsKey = ['settings'] as const

export const useSettings = () => useQuery({ queryKey: settingsKey, queryFn: settingsApi.get })

export function useSettingsMutations() {
  const qc = useQueryClient()
  const store = (data: Awaited<ReturnType<typeof settingsApi.get>>) => {
    qc.setQueryData(settingsKey, data)
    qc.invalidateQueries({ queryKey: ['branding'] })
  }
  return {
    update: useMutation({ mutationFn: ({ group, values }: { group: string; values: Record<string, unknown> }) => settingsApi.update(group, values), onSuccess: store }),
    uploadLogo: useMutation({ mutationFn: settingsApi.uploadLogo, onSuccess: store }),
  }
}
