// データベース型定義

export interface Schedule {
  id: string
  title: string
  description: string | null
  admin_name: string | null
  admin_organization: string | null
  notification_email: string | null
  public_slug: string
  admin_secret: string
  created_at: string
  updated_at: string
}

export interface Slot {
  id: string
  schedule_id: string
  start_at: string
  end_at: string
  created_at: string
}

export interface Booking {
  id: string
  schedule_id: string
  slot_id: string | null
  participant_name: string
  participant_organization: string | null
  participant_comment: string | null
  alternative_dates: Array<{ start_at: string; end_at: string }> | null
  participant_token: string
  created_at: string
  cancelled_at: string | null
}

// APIレスポンス型
export interface SlotWithBooking extends Slot {
  booking: Booking | null
}

export interface CreateScheduleRequest {
  title: string
  description?: string
  admin_name?: string
  admin_organization?: string
  notification_email?: string
  slots: Array<{
    start_at: string
    end_at: string
  }>
}

export interface CreateBookingRequest {
  schedule_id: string
  slot_id: string | null
  participant_name: string
  participant_organization: string
  participant_comment?: string
  alternative_dates?: Array<{ start_at: string; end_at: string }>
}
