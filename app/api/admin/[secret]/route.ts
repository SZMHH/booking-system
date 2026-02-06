import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// GET: ホスト管理画面用データ取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ secret: string }> }
) {
  try {
    // 環境変数チェック
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json(
        { error: 'Supabase環境変数が設定されていません' },
        { status: 500 }
      )
    }

    const { secret } = await params

    // スケジュール取得
    const { data: schedule, error: scheduleError } = await supabase
      .from('schedules')
      .select('id, title, description, public_slug, created_at')
      .eq('admin_secret', secret)
      .single()

    if (scheduleError || !schedule) {
      return NextResponse.json(
        { error: 'スケジュールが見つかりません' },
        { status: 404 }
      )
    }

    // 全枠を取得
    const { data: slots, error: slotsError } = await supabase
      .from('slots')
      .select('id, start_at, end_at')
      .eq('schedule_id', schedule.id)
      .order('start_at', { ascending: true })

    if (slotsError) {
      console.error('枠取得エラー:', slotsError)
      return NextResponse.json(
        { 
          error: '枠の取得に失敗しました',
          details: slotsError.message,
          code: slotsError.code,
          hint: slotsError.hint
        },
        { status: 500 }
      )
    }

    // 各枠の予約情報を取得
    const slotIds = (slots || []).map((slot: any) => slot.id)
    let bookings: any[] = []
    
    if (slotIds.length > 0) {
      const { data: bookingsData, error: bookingsError } = await supabase
        .from('bookings')
        .select('id, slot_id, participant_name, participant_organization, created_at, cancelled_at')
        .in('slot_id', slotIds)
        .is('cancelled_at', null)

      if (bookingsError) {
        console.error('予約取得エラー:', bookingsError)
        // 予約情報の取得に失敗しても、枠情報は返す
      } else {
        bookings = bookingsData || []
      }
    }

    // 予約情報をslot_idでマップ
    const bookingsMap = new Map()
    bookings.forEach((booking: any) => {
      bookingsMap.set(booking.slot_id, {
        id: booking.id,
        participant_name: booking.participant_name,
        participant_organization: booking.participant_organization,
        created_at: booking.created_at,
      })
    })

    // 予約情報を整形
    const slotsWithBookings = (slots || []).map((slot: any) => {
      const booking = bookingsMap.get(slot.id) || null
      return {
        id: slot.id,
        start_at: slot.start_at,
        end_at: slot.end_at,
        booking: booking,
      }
    })

    // 「どの日程も不可」の予約を取得（このスケジュールに属するもののみ）
    const { data: alternativeBookings, error: alternativeError } = await supabase
      .from('bookings')
      .select('id, participant_name, participant_organization, participant_comment, alternative_dates, created_at')
      .eq('schedule_id', schedule.id)
      .is('slot_id', null)
      .is('cancelled_at', null)

    if (alternativeError) {
      console.error('代替日程予約取得エラー:', alternativeError)
    }

    return NextResponse.json({
      schedule: {
        id: schedule.id,
        title: schedule.title,
        description: schedule.description,
        public_slug: schedule.public_slug,
        created_at: schedule.created_at,
      },
      slots: slotsWithBookings,
      alternative_bookings: alternativeBookings || [],
    })
  } catch (error: any) {
    console.error('予期しないエラー:', error)
    return NextResponse.json(
      { 
        error: 'サーバーエラーが発生しました',
        details: error?.message || String(error),
        stack: process.env.NODE_ENV === 'development' ? error?.stack : undefined
      },
      { status: 500 }
    )
  }
}
