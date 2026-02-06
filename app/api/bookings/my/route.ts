import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// GET: 自分の予約取得（participant_tokenで識別）
export async function GET(request: NextRequest) {
  try {
    // 環境変数チェック
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json(
        { error: 'Supabase環境変数が設定されていません' },
        { status: 500 }
      )
    }

    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.json(
        { error: 'トークンが必要です' },
        { status: 400 }
      )
    }

    // トークンで予約を取得（キャンセルされていないもの）
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select(`
        id,
        schedule_id,
        slot_id,
        participant_name,
        participant_organization,
        alternative_dates,
        created_at
      `)
      .eq('participant_token', token)
      .is('cancelled_at', null)
      .maybeSingle()

    if (bookingError) {
      console.error('予約取得エラー:', bookingError)
      return NextResponse.json(
        { error: '予約の取得に失敗しました' },
        { status: 500 }
      )
    }

    if (!booking) {
      return NextResponse.json({
        booking: null,
      })
    }

    // スケジュール情報を取得
    const { data: scheduleData, error: scheduleError } = await supabase
      .from('schedules')
      .select('title')
      .eq('id', booking.schedule_id)
      .single()

    if (scheduleError || !scheduleData) {
      console.error('スケジュール取得エラー:', scheduleError)
      return NextResponse.json(
        { error: 'スケジュールの取得に失敗しました' },
        { status: 500 }
      )
    }

    // slot_idがある場合のみ枠情報を取得
    let slotData = null
    if (booking.slot_id) {
      const { data: slot, error: slotError } = await supabase
        .from('slots')
        .select('start_at, end_at')
        .eq('id', booking.slot_id)
        .single()

      if (slotError) {
        console.error('枠取得エラー:', slotError)
      } else {
        slotData = slot
      }
    }

    return NextResponse.json({
      booking: {
        id: booking.id,
        slot_id: booking.slot_id,
        participant_name: booking.participant_name,
        participant_organization: booking.participant_organization,
        alternative_dates: booking.alternative_dates,
        start_at: slotData?.start_at || null,
        end_at: slotData?.end_at || null,
        schedule_title: scheduleData.title,
      },
    })
  } catch (error) {
    console.error('予期しないエラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    )
  }
}
