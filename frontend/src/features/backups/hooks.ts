import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { backupsApi } from './api'

/** Polls every 5 s while a backup is still running. */
export const useBackups = (params: Record<string, unknown>) =>
  useQuery({
    queryKey: ['backups', params],
    queryFn: () => backupsApi.list(params),
    refetchInterval: (q) => (q.state.data?.data.some((b) => b.status === 'running') ? 5000 : false),
  })

export function useBackupMutations() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: ['backups'] })
  return {
    create: useMutation({ mutationFn: backupsApi.create, onSuccess: refresh }),
    remove: useMutation({ mutationFn: ({ id, password }: { id: number; password: string }) => backupsApi.remove(id, password), onSuccess: refresh }),
    download: useMutation({ mutationFn: ({ id, password }: { id: number; password: string }) => backupsApi.download(id, password) }),
  }
}
