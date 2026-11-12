import { Mail, MessageSquare, Monitor } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Field } from '@/components/common/Field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/form-controls'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { getErrorMessage } from '@/lib/http'
import { cn, humanize } from '@/lib/utils'
import { useTemplates, useUpdateTemplate } from '../hooks'
import type { Channel, NotificationTemplate } from '../types'

const CHANNEL_ICON: Record<Channel, typeof Mail> = { email: Mail, sms: MessageSquare, in_app: Monitor }

export function TemplatesPanel() {
  const templates = useTemplates()
  const update = useUpdateTemplate()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [draft, setDraft] = useState({ subject: '', body: '', is_active: true })
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const items = templates.data?.data ?? []
  const selected: NotificationTemplate | undefined = items.find((t) => t.id === selectedId) ?? items[0]

  useEffect(() => {
    if (selected) setDraft({ subject: selected.subject ?? '', body: selected.body, is_active: selected.is_active })
  }, [selected])

  /** Insert a placeholder at the cursor position. */
  const insert = (placeholder: string) => {
    const el = bodyRef.current
    const start = el?.selectionStart ?? draft.body.length
    const end = el?.selectionEnd ?? draft.body.length
    setDraft((d) => ({ ...d, body: d.body.slice(0, start) + placeholder + d.body.slice(end) }))
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(start + placeholder.length, start + placeholder.length) })
  }

  const save = () =>
    selected && update.mutate({ id: selected.id, subject: draft.subject || null, body: draft.body, is_active: draft.is_active }, {
      onSuccess: () => toast.success('Template saved.'), onError: (e) => toast.error(getErrorMessage(e)),
    })

  if (templates.isLoading) return <Skeleton className="h-96" />

  return (
    <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
      <Card className="h-fit p-2">
        <ul>
          {items.map((t) => {
            const Icon = CHANNEL_ICON[t.channel]
            return (
              <li key={t.id}>
                <button type="button" onClick={() => setSelectedId(t.id)} className={cn('flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-accent', selected?.id === t.id && 'bg-accent')}>
                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{humanize(t.key)}</span>
                  <Badge variant="outline">{t.channel === 'in_app' ? 'In-app' : t.channel.toUpperCase()}</Badge>
                </button>
              </li>
            )
          })}
        </ul>
      </Card>

      {selected && (
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">{humanize(selected.key)}</h3>
              <p className="text-xs text-muted-foreground">Channel: {selected.channel === 'in_app' ? 'In-app' : selected.channel.toUpperCase()}</p>
            </div>
            <label className="flex items-center gap-2 text-sm">Active <Switch checked={draft.is_active} onCheckedChange={(v) => setDraft({ ...draft, is_active: v })} /></label>
          </div>
          <div className="space-y-4">
            {selected.channel !== 'sms' && (
              <Field id="t-subject" label="Subject" required={selected.channel === 'email'}><Input id="t-subject" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} /></Field>
            )}
            <Field id="t-body" label="Message" hint={selected.channel === 'sms' ? `${draft.body.length}/320 characters (2 SMS max)` : undefined}>
              <Textarea id="t-body" ref={bodyRef} rows={8} value={draft.body} maxLength={selected.channel === 'sms' ? 320 : 5000} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
            </Field>
            <div>
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">Insert placeholder</p>
              <div className="flex flex-wrap gap-1.5">
                {templates.data?.meta.placeholders.map((p) => (
                  <button key={p} type="button" onClick={() => insert(p)} className="cursor-pointer rounded-md border bg-muted px-2 py-0.5 font-mono text-xs hover:border-primary hover:bg-accent">{p}</button>
                ))}
              </div>
            </div>
            <div className="rounded-lg border bg-muted/50 p-3">
              <p className="mb-1 text-xs font-medium text-muted-foreground">Preview with sample data (last saved version)</p>
              {selected.preview.subject && <p className="text-sm font-medium">{selected.preview.subject}</p>}
              <p className="whitespace-pre-line text-sm">{selected.preview.body}</p>
            </div>
            <div className="flex justify-end"><Button onClick={save} disabled={update.isPending}>Save template</Button></div>
          </div>
        </Card>
      )}
    </div>
  )
}
