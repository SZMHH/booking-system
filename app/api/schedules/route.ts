import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateSlug, generateSecret } from '@/lib/utils'
import { CreateScheduleRequest } from '@/lib/types'
import { Resend } from 'resend'

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

// POST: スケジュール作成
export async function POST(request: NextRequest) {
  try {
    // 環境変数チェック
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json(
        { error: 'Supabase環境変数が設定されていません' },
        { status: 500 }
      )
    }

    const body: CreateScheduleRequest = await request.json()
    const { title, description, admin_name, admin_organization, notification_email, slots } = body

    if (!title || !slots || slots.length === 0) {
      return NextResponse.json(
        { error: 'タイトルと枠情報が必要です' },
        { status: 400 }
      )
    }

    const publicSlug = generateSlug()
    const adminSecret = generateSecret()

    // トランザクション開始（Supabaseは自動的にトランザクションをサポート）
    // 1. スケジュール作成
    const { data: schedule, error: scheduleError } = await supabase
      .from('schedules')
      .insert({
        title,
        description: description || null,
        admin_name: admin_name || null,
        admin_organization: admin_organization || null,
        notification_email: notification_email || null,
        public_slug: publicSlug,
        admin_secret: adminSecret,
      })
      .select()
      .single()

    if (scheduleError) {
      console.error('スケジュール作成エラー:', scheduleError)
      return NextResponse.json(
        { 
          error: 'スケジュールの作成に失敗しました',
          details: scheduleError.message,
          code: scheduleError.code,
          hint: scheduleError.hint
        },
        { status: 500 }
      )
    }

    // 2. 枠を一括作成
    const slotsToInsert = slots.map((slot) => ({
      schedule_id: schedule.id,
      start_at: slot.start_at,
      end_at: slot.end_at,
    }))

    const { error: slotsError } = await supabase
      .from('slots')
      .insert(slotsToInsert)

    if (slotsError) {
      console.error('枠作成エラー:', slotsError)
      // スケジュールを削除（ロールバック）
      await supabase.from('schedules').delete().eq('id', schedule.id)
      return NextResponse.json(
        {
          error: '枠の作成に失敗しました',
          details: slotsError.message,
          code: slotsError.code,
          hint: slotsError.hint
        },
        { status: 500 }
      )
    }

    // 管理者用URLをメール送信（非同期、エラーでもスケジュール作成は成功とする）
    if (notification_email && resend) {
      try {
        const adminUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/admin/${adminSecret}`
        const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/s/${publicSlug}`

        await resend.emails.send({
          from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
          to: notification_email,
          subject: `スケジュール作成完了 - ${title}`,
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <style>
                body { font-family: sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #3b82f6; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
                .content { background-color: #f9fafb; padding: 20px; border-radius: 0 0 8px 8px; }
                .url-box { background-color: white; padding: 15px; border-radius: 6px; margin: 15px 0; border: 1px solid #e5e7eb; }
                .url-label { font-weight: bold; color: #374151; margin-bottom: 8px; }
                .url-link { color: #3b82f6; word-break: break-all; }
                .warning { background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; margin: 15px 0; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1 style="margin: 0;">スケジュール作成完了</h1>
                </div>
                <div class="content">
                  <p>スケジュール「${title}」が作成されました。</p>

                  <div class="url-box">
                    <div class="url-label">📋 管理者用URL</div>
                    <a href="${adminUrl}" class="url-link">${adminUrl}</a>
                    <p style="margin-top: 8px; font-size: 14px; color: #6b7280;">
                      このURLで予約状況を確認・管理できます。
                    </p>
                  </div>

                  <div class="url-box">
                    <div class="url-label">👥 参加者用URL</div>
                    <a href="${publicUrl}" class="url-link">${publicUrl}</a>
                    <p style="margin-top: 8px; font-size: 14px; color: #6b7280;">
                      このURLを参加者に共有してください。
                    </p>
                  </div>

                  <div class="warning">
                    <strong>⚠️ 重要</strong><br>
                    管理者用URLは他の人に共有しないでください。このURLがあれば誰でも予約状況を確認・変更できます。
                  </div>

                  <p style="margin-top: 20px; font-size: 14px; color: #6b7280;">
                    参加者が予約した際には、このメールアドレスに通知が送信されます。
                  </p>
                </div>
              </div>
            </body>
            </html>
          `,
        })

        console.log('管理者URLメール送信成功:', notification_email)
      } catch (emailError) {
        // メール送信エラーはログに記録するが、スケジュール作成は成功として扱う
        console.error('管理者URLメール送信エラー:', emailError)
      }
    }

    return NextResponse.json({
      schedule: {
        id: schedule.id,
        title: schedule.title,
        public_slug: schedule.public_slug,
        admin_secret: schedule.admin_secret,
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
