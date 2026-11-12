export type FeedbackType = 'rating' | 'complaint' | 'suggestion'
export type FeedbackStatus = 'new' | 'in_review' | 'resolved' | 'dismissed'

export interface Feedback {
  id: number
  type: FeedbackType
  rating: number | null
  subject: string
  message: string
  service: string | null
  patient: { patient_code: string; masked_name: string } | null
  status: FeedbackStatus
  response: string | null
  handled_by: string | null
  responded_at: string | null
  created_at: string
}

export interface FeedbackStats {
  total: number
  average_rating: number | null
  by_type: Partial<Record<FeedbackType, number>>
  by_status: Partial<Record<FeedbackStatus, number>>
  rating_distribution: { rating: number; total: number }[]
  average_rating_per_service: { service: string; average: number; count: number }[]
  complaints_per_month: { month: string; complaints: number; suggestions: number; ratings: number }[]
}
