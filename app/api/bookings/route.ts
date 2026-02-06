import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateParticipantToken } from '@/lib/utils'
import { CreateBookingRequest } from '@/lib/types'
import { Resend } from 'resend'
import { generateBookingNotificationEmail } from '@/lib/email-templates'

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

// POST: 予約確定（重複予約防止の実装）
export async function POST(request: NextRequest) {
  try {
    // 環境変数チェック
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json(
        { error: 'Supabase環境変数が設定されていません' },
        { status: 500 }
      )
    }

    const body: CreateBookingRequest = await request.json()
    const { schedule_id, slot_id, participant_name, participant_organization, participant_comment, alternative_dates } = body

    if (!participant_name) {
      return NextResponse.json(
        { error: '参加者名が必要です' },
        { status: 400 }
      )
    }

    if (!participant_organization) {
      return NextResponse.json(
        { error: '所属が必要です' },
        { status: 400 }
      )
    }

    if (!schedule_id) {
      return NextResponse.json(
        { error: 'スケジュールIDが必要です' },
        { status: 400 }
      )
    }

    // slot_idがnullの場合は「どの日程も不可」として扱う
    const isNoDateWorks = !slot_id

    const participantToken = generateParticipantToken()

    let slot = null

    if (!isNoDateWorks) {
      // 重複予約防止の実装
      // 1. まず枠が存在し、まだ予約されていないか確認
      const { data: slotData, error: slotError } = await supabase
        .from('slots')
        .select('id, schedule_id, start_at, end_at')
        .eq('id', slot_id)
        .single()

      if (slotError || !slotData) {
        return NextResponse.json(
          { error: '指定された枠が見つかりません' },
          { status: 404 }
        )
      }

      // スケジュールIDが一致するか確認
      if (slotData.schedule_id !== schedule_id) {
        return NextResponse.json(
          { error: '指定された枠はこのスケジュールに属していません' },
          { status: 400 }
        )
      }

      slot = slotData

      // 2. 既に予約されていないか確認（キャンセルされていない有効な予約）
      const { data: existingBooking, error: bookingCheckError } = await supabase
        .from('bookings')
        .select('id, cancelled_at')
        .eq('slot_id', slot_id)
        .is('cancelled_at', null)
        .maybeSingle()

      console.log('予約チェック:', { slot_id, existingBooking, bookingCheckError })

      if (bookingCheckError) {
        console.error('予約確認エラー:', bookingCheckError)
        return NextResponse.json(
          { error: '予約確認に失敗しました' },
          { status: 500 }
        )
      }

      if (existingBooking) {
        console.log('重複予約検出:', existingBooking)
        return NextResponse.json(
          { error: 'この枠は既に予約されています' },
          { status: 409 }
        )
      }
    }

    // 3. 予約を挿入（UNIQUE制約で二重予約を防ぐ）
    // PostgreSQLのUNIQUE制約により、同時アクセスでも1つだけ成功する
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .insert({
        schedule_id,
        slot_id: slot_id || null,
        participant_name,
        participant_organization,
        participant_comment: participant_comment || null,
        alternative_dates: alternative_dates && alternative_dates.length > 0 ? alternative_dates : null,
        participant_token: participantToken,
      })
      .select()
      .single()

    if (bookingError) {
      // UNIQUE制約違反（同時予約の競合）
      if (bookingError.code === '23505') {
        return NextResponse.json(
          { error: 'この枠は既に予約されています' },
          { status: 409 }
        )
      }
      console.error('予約作成エラー:', bookingError)
      return NextResponse.json(
        {
          error: '予約の作成に失敗しました',
          details: bookingError.message,
          code: bookingError.code,
          hint: bookingError.hint
        },
        { status: 500 }
      )
    }

    // メール通知を送信（非同期、エラーでも予約は成功とする）
    try {
      // スケジュール情報を取得
      const { data: scheduleData, error: scheduleError } = await supabase
        .from('schedules')
        .select('title, notification_email, admin_secret')
        .eq('id', schedule_id)
        .single()

      if (!scheduleError && scheduleData?.notification_email && resend) {
        const adminUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/admin/${scheduleData.admin_secret}`

        const emailData = generateBookingNotificationEmail({
          scheduleTitle: scheduleData.title,
          participantName: participant_name,
          participantOrganization: participant_organization,
          participantComment: participant_comment || null,
          slotStartAt: slot?.start_at || null,
          slotEndAt: slot?.end_at || null,
          alternativeDates: alternative_dates || null,
          adminUrl,
        })

        await resend.emails.send({
          from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
          to: scheduleData.notification_email,
          subject: emailData.subject,
          html: emailData.html,
        })

        console.log('通知メール送信成功:', scheduleData.notification_email)
      }
    } catch (emailError) {
      // メール送信エラーはログに記録するが、予約は成功として扱う
      console.error('メール送信エラー:', emailError)
    }

    return NextResponse.json({
      booking: {
        id: booking.id,
        slot_id: booking.slot_id,
        participant_name: booking.participant_name,
        participant_organization: booking.participant_organization,
        participant_token: booking.participant_token,
        start_at: slot?.start_at || null,
        end_at: slot?.end_at || null,
        alternative_dates: booking.alternative_dates,
      },
    })
  } catch (error: any) {
    console.error('予期しないエラー:', error)
    return NextResponse.json(
      {
        error: 'サーバーエラーが発生しました',
        details: error?.message || String(error)
      },
      { status: 500 }
    )
  }
}
