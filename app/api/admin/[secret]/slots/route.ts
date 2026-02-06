import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// POST: 枠の追加
export async function POST(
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
    const body = await request.json()
    const { start_at, end_at } = body

    if (!start_at || !end_at) {
      return NextResponse.json(
        { error: '開始時刻と終了時刻が必要です' },
        { status: 400 }
      )
    }

    // スケジュール取得（認証確認）
    const { data: schedule, error: scheduleError } = await supabase
      .from('schedules')
      .select('id')
      .eq('admin_secret', secret)
      .single()

    if (scheduleError || !schedule) {
      return NextResponse.json(
        { error: 'スケジュールが見つかりません' },
        { status: 404 }
      )
    }

    // 枠を追加
    const { data: slot, error: slotError } = await supabase
      .from('slots')
      .insert({
        schedule_id: schedule.id,
        start_at,
        end_at,
      })
      .select()
      .single()

    if (slotError) {
      console.error('枠追加エラー:', slotError)
      return NextResponse.json(
        { error: '枠の追加に失敗しました' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      slot: {
        id: slot.id,
        start_at: slot.start_at,
        end_at: slot.end_at,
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

// DELETE: 枠の削除
export async function DELETE(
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
    const { searchParams } = new URL(request.url)
    const slotId = searchParams.get('slot_id')

    if (!slotId) {
      return NextResponse.json(
        { error: '枠IDが必要です' },
        { status: 400 }
      )
    }

    // スケジュール取得（認証確認）
    const { data: schedule, error: scheduleError } = await supabase
      .from('schedules')
      .select('id')
      .eq('admin_secret', secret)
      .single()

    if (scheduleError || !schedule) {
      return NextResponse.json(
        { error: 'スケジュールが見つかりません' },
        { status: 404 }
      )
    }

    // 枠がこのスケジュールに属しているか確認
    const { data: slot, error: slotCheckError } = await supabase
      .from('slots')
      .select('id')
      .eq('id', slotId)
      .eq('schedule_id', schedule.id)
      .single()

    if (slotCheckError || !slot) {
      return NextResponse.json(
        { error: '枠が見つかりません' },
        { status: 404 }
      )
    }

    // 枠を削除（予約もCASCADEで削除される）
    const { error: deleteError } = await supabase
      .from('slots')
      .delete()
      .eq('id', slotId)

    if (deleteError) {
      console.error('枠削除エラー:', deleteError)
      return NextResponse.json(
        { error: '枠の削除に失敗しました' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
    })
  } catch (error) {
    console.error('予期しないエラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    )
  }
}
