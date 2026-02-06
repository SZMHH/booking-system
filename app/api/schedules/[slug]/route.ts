import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { SlotWithBooking } from '@/lib/types'

// GET: 空き枠一覧取得（参加者向け）
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    // 環境変数チェック
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json(
        { error: 'Supabase環境変数が設定されていません' },
        { status: 500 }
      )
    }

    const { slug } = await params

    // スケジュール取得
    const { data: schedule, error: scheduleError } = await supabase
      .from('schedules')
      .select('id, title, description, admin_name, admin_organization')
      .eq('public_slug', slug)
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
        { error: '枠の取得に失敗しました' },
        { status: 500 }
      )
    }

    // 有効な予約（キャンセルされていない）があるslot_idを取得
    const slotIds = (slots || []).map((slot: any) => slot.id)
    let bookedSlotIds: string[] = []

    if (slotIds.length > 0) {
      const { data: activeBookings, error: bookingsError } = await supabase
        .from('bookings')
        .select('slot_id')
        .in('slot_id', slotIds)
        .is('cancelled_at', null)

      if (bookingsError) {
        console.error('予約確認エラー:', bookingsError)
        // エラーが発生しても空き枠は返す
      } else {
        bookedSlotIds = (activeBookings || []).map((b: any) => b.slot_id)
      }
    }

    // 予約がない枠のみをフィルタリング
    const availableSlots = (slots || [])
      .filter((slot: any) => !bookedSlotIds.includes(slot.id))
      .map((slot: any) => ({
        id: slot.id,
        start_at: slot.start_at,
        end_at: slot.end_at,
      }))

    return NextResponse.json(
      {
        schedule: {
          id: schedule.id,
          title: schedule.title,
          description: schedule.description,
          admin_name: schedule.admin_name,
          admin_organization: schedule.admin_organization,
        },
        slots: availableSlots,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
      }
    )
  } catch (error) {
    console.error('予期しないエラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    )
  }
}
