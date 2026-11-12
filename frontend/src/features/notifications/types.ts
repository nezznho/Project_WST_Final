export type Audience = 'all' | 'staff' | 'citizens'
export type Priority = 'low' | 'normal' | 'high'
export type Channel = 'in_app' | 'email' | 'sms'

export interface Announcement {
  id: number
  title: string
  body: string
  audience: Audience
  priority: Priority
  publish_at: string | null
  expires_at: string | null
  is_published: boolean
  state: 'draft' | 'scheduled' | 'live' | 'expired'
  author: string | null
  created_at: string
  updated_at: string
}

export interface AnnouncementPayload {
  title: string
  body: string
  audience: Audience
  priority: Priority
  publish_at?: string | null
  expires_at?: string | null
  is_published?: boolean
}

export interface NotificationTemplate {
  id: number
  key: string
  channel: Channel
  subject: string | null
  body: string
  is_active: boolean
  preview: { subject: string | null; body: string }
  updated_at: string
}

export interface NotificationLog {
  id: number
  template_key: string | null
  channel: Channel
  recipient: string
  subject: string | null
  status: 'queued' | 'sent' | 'failed'
  error: string | null
  sent_at: string | null
}
