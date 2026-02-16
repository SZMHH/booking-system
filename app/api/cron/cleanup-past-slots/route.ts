import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// Vercel Cronからのリクエストのみ許可
export async function GET(request: NextRequest) {
  // Vercel Cronの認証チェック
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const now = new Date().toISOString()

    // 過去の枠を取得（終了時刻が現在時刻より前）
    const { data: pastSlots, error: fetchError } = await supabase
      .from('slots')
      .select('id, end_at')
      .lt('end_at', now)

    if (fetchError) {
      console.error('過去の枠取得エラー:', fetchError)
      return NextResponse.json(
        { error: '枠の取得に失敗しました', details: fetchError.message },
        { status: 500 }
      )
    }

    if (!pastSlots || pastSlots.length === 0) {
      return NextResponse.json({
        message: '削除対象の過去の枠はありません',
        deleted: 0,
      })
    }

    const slotIds = pastSlots.map(slot => slot.id)

    // これらの枠に予約があるかチェック
    const { data: bookings, error: bookingsError } = await supabase
      .from('bookings')
      .select('slot_id')
      .in('slot_id', slotIds)
      .is('cancelled_at', null)

    if (bookingsError) {
      console.error('予約取得エラー:', bookingsError)
      return NextResponse.json(
        { error: '予約の取得に失敗しました', details: bookingsError.message },
        { status: 500 }
      )
    }

    // 予約がある枠のIDを抽出
    const bookedSlotIds = new Set((bookings || []).map(b => b.slot_id))

    // 予約がない過去の枠のみを削除対象とする
    const slotsToDelete = pastSlots
      .filter(slot => !bookedSlotIds.has(slot.id))
      .map(slot => slot.id)

    if (slotsToDelete.length === 0) {
      return NextResponse.json({
        message: '削除対象の空き枠はありません（全て予約済み）',
        deleted: 0,
        total_past_slots: pastSlots.length,
      })
    }

    // 空き枠を削除
    const { error: deleteError } = await supabase
      .from('slots')
      .delete()
      .in('id', slotsToDelete)

    if (deleteError) {
      console.error('枠削除エラー:', deleteError)
      return NextResponse.json(
        { error: '枠の削除に失敗しました', details: deleteError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      message: '過去の空き枠を削除しました',
      deleted: slotsToDelete.length,
      total_past_slots: pastSlots.length,
      kept_booked_slots: pastSlots.length - slotsToDelete.length,
    })
  } catch (error: any) {
    console.error('予期しないエラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラー', details: error.message },
      { status: 500 }
    )
  }
}
