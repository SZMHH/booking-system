import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { Resend } from 'resend'
import { generateCancellationNotificationEmail } from '@/lib/email-templates'

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

// POST: 予約キャンセル
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 環境変数チェック
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json(
        { error: 'Supabase環境変数が設定されていません' },
        { status: 500 }
      )
    }

    const { id } = await params
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.json(
        { error: 'トークンが必要です' },
        { status: 400 }
      )
    }

    // トークンで予約を確認（本人確認）
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, schedule_id, slot_id, participant_name, participant_organization, participant_token, cancelled_at')
      .eq('id', id)
      .single()

    if (bookingError || !booking) {
      return NextResponse.json(
        { error: '予約が見つかりません' },
        { status: 404 }
      )
    }

    if (booking.participant_token !== token) {
      return NextResponse.json(
        { error: 'この予約をキャンセルする権限がありません' },
        { status: 403 }
      )
    }

    if (booking.cancelled_at) {
      return NextResponse.json(
        { error: 'この予約は既にキャンセルされています' },
        { status: 400 }
      )
    }

    // キャンセル処理
    const { error: cancelError } = await supabase
      .from('bookings')
      .update({ cancelled_at: new Date().toISOString() })
      .eq('id', id)

    if (cancelError) {
      console.error('キャンセルエラー:', cancelError)
      return NextResponse.json(
        { error: 'キャンセルに失敗しました' },
        { status: 500 }
      )
    }

    // キャンセル通知メールを送信（非同期、エラーでもキャンセルは成功とする）
    try {
      // スケジュール情報を取得
      const { data: scheduleData, error: scheduleError } = await supabase
        .from('schedules')
        .select('title, notification_email, admin_secret')
        .eq('id', booking.schedule_id)
        .single()

      if (!scheduleError && scheduleData?.notification_email && resend) {
        let slotStartAt = null
        let slotEndAt = null

        // 枠情報を取得（slot_idがある場合のみ）
        if (booking.slot_id) {
          const { data: slotData, error: slotError } = await supabase
            .from('slots')
            .select('start_at, end_at')
            .eq('id', booking.slot_id)
            .single()

          if (!slotError && slotData) {
            slotStartAt = slotData.start_at
            slotEndAt = slotData.end_at
          }
        }

        const adminUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/admin/${scheduleData.admin_secret}`

        const emailData = generateCancellationNotificationEmail({
          scheduleTitle: scheduleData.title,
          participantName: booking.participant_name,
          participantOrganization: booking.participant_organization,
          slotStartAt,
          slotEndAt,
          adminUrl,
        })

        await resend.emails.send({
          from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
          to: scheduleData.notification_email,
          subject: emailData.subject,
          html: emailData.html,
        })

        console.log('キャンセル通知メール送信成功:', scheduleData.notification_email)
      }
    } catch (emailError) {
      // メール送信エラーはログに記録するが、キャンセルは成功として扱う
      console.error('キャンセル通知メール送信エラー:', emailError)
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
